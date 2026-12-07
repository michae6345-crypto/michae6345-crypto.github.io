#!/usr/bin/env python3
"""Build the blog and the essays from Markdown.

    blog/posts/*.md   -> blog/index.html, blog/<slug>.html, blog/feed.xml
    essays/src/*.md   -> essays/index.html, essays/<slug>.html, essays/feed.xml

Usage:
    python3 build_blog.py            # publish build (drafts skipped)
    python3 build_blog.py --drafts   # local preview: also builds drafts/blog/*.md, drafts/essays/*.md
                                     # and anything marked `draft: true`. Don't commit this build.

The header, footer and shared <head> tags are copied from the root index.html on every
build, so a redesign of the site header reaches these pages on the next rebuild.
See WRITING.md for the authoring guide. Pure standard library. No dependencies.
"""

import hashlib
import html
import math
import random
import re
import sys
from datetime import date, datetime, timezone
from email.utils import format_datetime
from pathlib import Path

ROOT = Path(__file__).resolve().parent
DRAFTS = ROOT / "drafts"

SITE = "https://michaeltarekegn.com"
AUTHOR = "Michael Tarekegn"
GENERATOR_MARK = '<meta name="generator" content="build_blog.py">'
WORDS_PER_MINUTE = 230
MONTHS = ["January", "February", "March", "April", "May", "June", "July",
          "August", "September", "October", "November", "December"]

BLOG = {
    "key": "blog",
    "dir": ROOT / "blog",
    "src": ROOT / "blog" / "posts",
    "drafts": DRAFTS / "blog",
    "title": "Blog",
    "intro": "Notes on ML research, things I&rsquo;m building, and hackathons.",  # HTML allowed
    "css": "blog.css",
    "js": "blog/blog.js",
    "notes_heading": "Footnotes",
}
ESSAYS = {
    "key": "essays",
    "dir": ROOT / "essays",
    "src": ROOT / "essays" / "src",
    "drafts": DRAFTS / "essays",
    "title": "Essays",
    "intro": "Longer pieces, written slowly and revised often.",  # HTML allowed
    "css": "essays.css",
    "js": "essays/essays.js",
    "notes_heading": "Notes",
}

WARNINGS = []


def warn(msg):
    WARNINGS.append(msg)


# --------------------------------------------------------------------------- helpers

def esc(s):
    """Escape text for HTML element content."""
    return html.escape(s, quote=False)


def attr(s):
    """Escape text for a double-quoted HTML attribute."""
    return html.escape(s, quote=True)


def slugify(text):
    text = html.unescape(re.sub(r"<[^>]+>", "", text)).lower()
    text = re.sub(r"[^\w\s-]", "", text)
    return re.sub(r"[\s_-]+", "-", text).strip("-") or "section"


def short_hash(data, n=8):
    return hashlib.sha1(data).hexdigest()[:n]


def file_version(path):
    return short_hash(path.read_bytes()) if path.exists() else None


def versioned(url, version):
    return f"{url}?v={version}" if version else url


def month_year(d):
    return f"{MONTHS[d.month - 1]} {d.year}"


# --------------------------------------------------------------------------- shared shell (from index.html)

SHARED_HEAD = re.compile(r"<!--\s*shared-head:start\s*-->(.*?)<!--\s*shared-head:end\s*-->", re.S | re.I)
# tags the generator writes itself, so they are dropped from the copied head block
PAGE_SPECIFIC = [
    r"<title\b[^>]*>.*?</title>",
    r"<meta\s+charset[^>]*>",
    r'<meta\s+name="(?:viewport|description|author|generator)"[^>]*>',
    r'<meta\s+property="og:[^"]*"[^>]*>',
    r'<link\s+rel="(?:canonical|alternate)"[^>]*>',
]
LEAVE_URL = re.compile(r"^(?:[a-z][a-z0-9+.-]*:|#|//|/)", re.I)


def find_element(src, tag, cls):
    """Return the outer HTML of the first <tag class="... cls ..."> element (nesting-aware)."""
    m = re.search(rf'<{tag}\b[^>]*\bclass="[^"]*\b{cls}\b[^"]*"[^>]*>', src, re.I)
    if not m:
        return None
    depth, pos = 0, m.start()
    for t in re.finditer(rf"<(/?){tag}\b[^>]*>", src[m.start():], re.I):
        depth += -1 if t.group(1) else 1
        if depth == 0:
            return src[m.start():m.start() + t.end()]
    return None


def rebase_urls(fragment, prefix="../"):
    """Prefix relative href/src values; leave absolute URLs, #, mailto:, data: etc. alone."""
    def fix(m):
        url = m.group(3)
        if not url or LEAVE_URL.match(url):
            return m.group(0)
        return f"{m.group(1)}={m.group(2)}{prefix}{url}{m.group(2)}"
    return re.sub(r"""\b(href|src)=(["'])(.*?)\2""", fix, fragment)


def heuristic_head(head):
    """Fallback when index.html has no shared-head markers: keep CSP/icon/font/style/external-script tags."""
    keep = []
    for m in re.finditer(r"<meta\b[^>]*>|<link\b[^>]*>|<script\b[^>]*>.*?</script>", head, re.S | re.I):
        tag = m.group(0)
        low = tag.lower()
        if low.startswith("<meta"):
            if re.search(r'http-equiv="content-security-policy"|name="(referrer|color-scheme|theme-color)"', low):
                keep.append(tag)
        elif low.startswith("<link"):
            if re.search(r'rel="(icon|preconnect|preload|stylesheet|dns-prefetch)"', low):
                keep.append(tag)
        elif re.search(r"\bsrc=", low.split(">", 1)[0]):
            keep.append(tag)
        else:
            warn("index.html has an inline <script> in <head>; it was not copied (CSP).")
    if not any("theme-init" in t for t in keep) and (ROOT / "theme-init.js").exists():
        keep.append('<script src="theme-init.js"></script>')
    return "\n".join(keep)


def nav_target(href):
    """'../blog/index.html' -> 'blog'; returns None for links with a query or fragment."""
    if "#" in href or "?" in href:
        return None
    h = href.replace(SITE, "")
    h = re.sub(r"^(?:\.\./|\./|/)+", "", h)
    h = re.sub(r"(?:^|/)index\.html$", "", h)
    return h.strip("/")


def set_current(header, section):
    """Mark the nav link for `section` with aria-current; add a link if the nav lacks one."""
    header = re.sub(r'\s+aria-current="[^"]*"', "", header)
    nav = re.search(r'(<nav\b[^>]*class="[^"]*\bmain-nav\b[^"]*"[^>]*>)(.*?)(</nav>)', header, re.S)
    if not nav:
        warn("no <nav class=\"main-nav\"> in the index.html header; aria-current not set.")
        return header
    body = nav.group(2)
    found = {"blog": False, "essays": False}

    def mark(m):
        target = nav_target(m.group(2))
        if target in found:
            found[target] = True
        if target == section:
            return f'{m.group(1)} aria-current="page"'
        return m.group(1)
    body = re.sub(r'(<a\b[^>]*?\bhref="([^"]*)"[^>]*?)(?=\s*>)', mark, body)
    m_indent = re.search(r"\n([ \t]*)<a\b", body)
    indent = m_indent.group(1) if m_indent else " "
    for sec, label in (("blog", "Blog"), ("essays", "Essays")):
        if not found[sec]:
            current = ' aria-current="page"' if sec == section else ""
            trail = body[len(body.rstrip()):]
            body = body.rstrip() + f'\n{indent}<a href="../{sec}/"{current}>{label}</a>' + trail
            warn(f"index.html nav has no link to {sec}/; one was added to the generated pages only.")
    return header[:nav.start(2)] + body + header[nav.end(2):]


def load_shell():
    src = (ROOT / "index.html").read_text(encoding="utf-8")
    head_m = re.search(r"<head\b[^>]*>(.*?)</head>", src, re.S | re.I)
    head = head_m.group(1) if head_m else ""
    m = SHARED_HEAD.search(src)
    if m:
        shared, mode = m.group(1), "markers"
    else:
        shared, mode = heuristic_head(head), "heuristic"
        warn("index.html has no <!-- shared-head:start/end --> markers; head tags were picked heuristically.")
    for pattern in PAGE_SPECIFIC:
        shared = re.sub(pattern, "", shared, flags=re.S | re.I)
    shared = "\n".join("  " + ln.strip() for ln in shared.splitlines() if ln.strip())

    header = find_element(src, "header", "site-header")
    footer = find_element(src, "footer", "site-footer")
    if not header or not footer:
        raise SystemExit("index.html: could not find <header class=\"site-header\"> or <footer class=\"site-footer\">")

    # external scripts placed after the footer (e.g. site.js at the end of <body>)
    tail = src[src.find(footer) + len(footer):]
    shared_srcs = set(re.findall(r'<script\b[^>]*\bsrc="([^"]+)"', shared))
    scripts = []
    for s in re.finditer(r"<script\b([^>]*)>(.*?)</script>", tail, re.S | re.I):
        srcm = re.search(r'\bsrc="([^"]+)"', s.group(1))
        if not srcm:
            if s.group(2).strip():
                warn("index.html has an inline <script> after the footer; it was not copied (CSP).")
            continue
        if srcm.group(1) not in shared_srcs:
            scripts.append("  " + s.group(0))
    return {
        "mode": mode,
        "head": rebase_urls(shared),
        "header": rebase_urls(header),
        "footer": rebase_urls(footer),
        "scripts": rebase_urls("\n".join(scripts)),
    }


SHELL = None


# --------------------------------------------------------------------------- markdown

SAFE_URL = re.compile(r"^(https?:|mailto:|tel:|#|/|\.|[\w-])", re.I)


def clean_url(url):
    url = url.strip().replace('"', "%22")
    if re.match(r"^\s*(javascript|vbscript|data):", html.unescape(url), re.I):
        return "#"
    return url if SAFE_URL.match(url) else "#"


class Notes:
    """Footnote state for one document: definitions, numbering, reference counts."""

    def __init__(self, defs):
        self.defs = defs          # label -> raw markdown
        self.order = []           # labels in order of first reference
        self.refs = {}            # label -> number of references so far

    def ref(self, label):
        if label not in self.defs:
            warn(f"footnote [^{label}] is referenced but never defined")
            return None
        if label not in self.refs:
            self.order.append(label)
            self.refs[label] = 0
        self.refs[label] += 1
        n = self.order.index(label) + 1
        k = self.refs[label]
        rid = f"fnref-{label}" + (f"-{k}" if k > 1 else "")
        return (f'<sup class="fn-ref" id="{attr(rid)}"><a href="#fn-{attr(label)}" '
                f'aria-describedby="notes-heading">{n}</a></sup>')


CURRENT_NOTES = None  # set while a document renders, read by inline()


def inline(s):
    """Render inline Markdown: code, escapes, footnote refs, links, images, bold, italic, strike, breaks."""
    stash = []

    def keep(fragment):
        stash.append(fragment)
        return f"\x00{len(stash) - 1}\x00"

    def restore(text):
        for _ in range(4):  # stashes can nest (e.g. code inside link text)
            if "\x00" not in text:
                break
            text = re.sub(r"\x00(\d+)\x00", lambda m: stash[int(m.group(1))], text)
        return text

    # code spans first: nothing inside them is parsed
    def code(m):
        body = m.group(2)
        if len(body) > 2 and body.startswith(" ") and body.endswith(" "):
            body = body[1:-1]
        return keep(f"<code>{esc(body)}</code>")
    s = re.sub(r"(`+)(.+?)(?<!`)\1(?!`)", code, s)

    s = re.sub(r"(?: {2,}|\\)\n", lambda m: keep("<br>\n"), s)
    s = re.sub(r"\\([\\`*_{}\[\]()#+\-.!>~|^])", lambda m: keep(esc(m.group(1))), s)

    if CURRENT_NOTES is not None:
        def fn(m):
            ref = CURRENT_NOTES.ref(m.group(1))
            return keep(ref) if ref else m.group(0)
        s = re.sub(r"\[\^([^\]\s]+)\](?!:)", fn, s)

    s = re.sub(r"<((?:https?://|mailto:)[^\s>]+)>",
               lambda m: keep(link_open(m.group(1)) + esc(m.group(1)) + "</a>"), s)

    s = esc(s)

    def image(m):
        alt = re.sub(r"<[^>]+>", "", restore(m.group(1)))
        title = f' title="{attr(html.unescape(m.group(3)))}"' if m.group(3) else ""
        return keep(f'<img src="{clean_url(m.group(2))}" alt="{attr(html.unescape(alt))}"{title} '
                    f'loading="lazy" decoding="async">')
    s = re.sub(r'!\[([^\]]*)\]\(\s*<?([^\s)>]+)>?(?:\s+"([^"]*)")?\s*\)', image, s)

    def link(m):
        title = f' title="{attr(html.unescape(m.group(3)))}"' if m.group(3) else ""
        return keep(link_open(m.group(2), title)) + m.group(1) + keep("</a>")
    s = re.sub(r'\[((?:[^\[\]]|\x00\d+\x00)+)\]\(\s*<?([^\s)>]+)>?(?:\s+"([^"]*)")?\s*\)', link, s)

    s = re.sub(r"\*\*\*(?=\S)(.+?)(?<=\S)\*\*\*", r"<strong><em>\1</em></strong>", s)
    s = re.sub(r"\*\*(?=\S)(.+?)(?<=\S)\*\*", r"<strong>\1</strong>", s)
    s = re.sub(r"(?<!\w)__(?=\S)(.+?)(?<=\S)__(?!\w)", r"<strong>\1</strong>", s)
    s = re.sub(r"\*(?=[^\s*])(.+?)(?<=[^\s*])\*", r"<em>\1</em>", s)
    s = re.sub(r"(?<!\w)_(?=\S)(.+?)(?<=\S)_(?!\w)", r"<em>\1</em>", s)
    s = re.sub(r"~~(?=\S)(.+?)(?<=\S)~~", r"<del>\1</del>", s)
    return restore(s)


def link_open(url, title=""):
    href = clean_url(html.unescape(url))
    ext = ' target="_blank" rel="noopener noreferrer"' if re.match(r"https?://", href) else ""
    return f'<a href="{attr(href)}"{title}{ext}>'


RE_FENCE = re.compile(r"^(\s*)(`{3,}|~{3,})\s*([\w+#.-]*)\s*$")
RE_HEADING = re.compile(r"^(#{1,6})\s+(.*?)\s*#*\s*$")
RE_HR = re.compile(r"^\s{0,3}([-*_])(?:\s*\1){2,}\s*$")
RE_QUOTE = re.compile(r"^\s{0,3}>")
RE_ITEM = re.compile(r"^(\s*)([-*+]|\d{1,9}[.)])(\s+|$)(.*)$")
RE_IMAGE_ONLY = re.compile(r'^!\[([^\]]*)\]\(\s*<?([^\s)>]+)>?(?:\s+"([^"]*)")?\s*\)$')
RE_FN_DEF = re.compile(r"^\s{0,3}\[\^([^\]\s]+)\]:\s?(.*)$")
RE_TABLE_DELIM = re.compile(r"^\s*\|?\s*:?-+:?\s*(?:\|\s*:?-+:?\s*)*\|?\s*$")


def split_row(line):
    line = line.strip()
    if line.startswith("|"):
        line = line[1:]
    if line.endswith("|") and not line.endswith("\\|"):
        line = line[:-1]
    cells = line.replace("\\|", "\x01").split("|")
    return [c.strip().replace("\x01", "\\|") for c in cells]


class Markdown:
    """A small block-level Markdown renderer. Heading ids are unique per document."""

    def __init__(self, notes_heading="Notes"):
        self.ids = set()
        self.headings = []
        self.notes_heading = notes_heading

    def heading_id(self, text):
        base = slugify(text)
        hid, n = base, 2
        while hid in self.ids:
            hid, n = f"{base}-{n}", n + 1
        self.ids.add(hid)
        return hid

    # ---- whole document: pulls out footnote definitions, renders, returns (body, notes)

    def document(self, text):
        global CURRENT_NOTES
        body, defs = self.extract_notes(text.replace("\r\n", "\n"))
        self.ids.update({"notes-heading"} | {f"fn-{k}" for k in defs})
        CURRENT_NOTES = Notes(defs)
        try:
            content = self.render(body)
            notes = self.render_notes(CURRENT_NOTES)
        finally:
            used, CURRENT_NOTES = CURRENT_NOTES, None
        for label in defs:
            if label not in used.refs:
                warn(f"footnote [^{label}] is defined but never referenced")
        return content, notes

    @staticmethod
    def extract_notes(text):
        lines = text.split("\n")
        out, defs, i, fence = [], {}, 0, None
        while i < len(lines):
            line = lines[i]
            fm = RE_FENCE.match(line)
            if fm:
                fence = None if fence and line.strip().startswith(fence) else (fence or fm.group(2)[:3])
                out.append(line)
                i += 1
                continue
            m = None if fence else RE_FN_DEF.match(line)
            if not m:
                out.append(line)
                i += 1
                continue
            label, body = m.group(1), [m.group(2)]
            i += 1
            while i < len(lines):
                nxt = lines[i]
                if nxt.strip() and (nxt.startswith("  ") or nxt.startswith("\t")):
                    body.append(nxt.strip() if not nxt.endswith("  ") else nxt.lstrip())
                    i += 1
                elif not nxt.strip():
                    j = i
                    while j < len(lines) and not lines[j].strip():
                        j += 1
                    if j < len(lines) and (lines[j].startswith("    ") or lines[j].startswith("\t")):
                        body.extend([""] * (j - i))
                        i = j
                    else:
                        break
                else:
                    break
            defs[label] = "\n".join(body)
        return "\n".join(out), defs

    def render_notes(self, notes):
        if not notes.order:
            return ""
        items = []
        for n, label in enumerate(notes.order, 1):
            body = self.render(notes.defs[label]) or "<p></p>"
            backs = []
            for k in range(1, notes.refs[label] + 1):
                rid = f"fnref-{label}" + (f"-{k}" if k > 1 else "")
                sup = f"<sup>{k}</sup>" if notes.refs[label] > 1 else ""
                backs.append(f'<a class="fn-back" href="#{attr(rid)}" aria-label="Back to reference {n}'
                             f'{"." + str(k) if notes.refs[label] > 1 else ""}">&#8617;&#xFE0E;{sup}</a>')
            back = " " + " ".join(backs)
            if body.endswith("</p>"):
                body = body[:-4] + back + "</p>"
            else:
                body += f"<p>{back.strip()}</p>"
            items.append(f'<li id="fn-{attr(label)}">{body}</li>')
        return (f'<section class="footnotes" aria-labelledby="notes-heading">\n'
                f'<h2 id="notes-heading" class="footnotes-title">{esc(self.notes_heading)}</h2>\n'
                f'<ol>\n' + "\n".join(items) + "\n</ol>\n</section>")

    # ---- blocks

    def render(self, text):
        lines = text.replace("\r\n", "\n").replace("\t", "    ").split("\n")
        out, i = [], 0
        while i < len(lines):
            line = lines[i]
            if not line.strip():
                i += 1
                continue

            m = RE_FENCE.match(line)
            if m:
                indent, fence, lang = m.group(1), m.group(2), m.group(3)
                body, i = [], i + 1
                while i < len(lines) and not re.match(r"^\s*" + re.escape(fence[0]) + "{" + str(len(fence)) + r",}\s*$", lines[i]):
                    body.append(lines[i][len(indent):] if lines[i].startswith(indent) else lines[i].lstrip())
                    i += 1
                i += 1
                out.append(self.code_block("\n".join(body), lang))
                continue

            m = RE_HEADING.match(line)
            if m:
                level = min(max(len(m.group(1)), 2), 4)
                content = inline(m.group(2))
                hid = self.heading_id(content)
                self.headings.append((level, hid, content))
                out.append(f'<h{level} id="{hid}">{content}<a class="heading-anchor" href="#{hid}" '
                           f'aria-label="Link to this section">#</a></h{level}>')
                i += 1
                continue

            if RE_HR.match(line):
                out.append("<hr>")
                i += 1
                continue

            if self.is_table(lines, i):
                table, i = self.table_block(lines, i)
                out.append(table)
                continue

            if RE_QUOTE.match(line):
                body = []
                while i < len(lines) and lines[i].strip() and (RE_QUOTE.match(lines[i]) or body):
                    if not RE_QUOTE.match(lines[i]) and self.starts_block(lines[i]):
                        break
                    body.append(re.sub(r"^\s{0,3}> ?", "", lines[i]))
                    i += 1
                    # allow "> " blank continuation lines inside the quote
                    while i < len(lines) and re.match(r"^\s{0,3}>\s*$", lines[i]):
                        body.append("")
                        i += 1
                out.append(f"<blockquote>\n{self.render(chr(10).join(body))}\n</blockquote>")
                continue

            if RE_ITEM.match(line):
                html_list, i = self.list_block(lines, i)
                out.append(html_list)
                continue

            para = []
            while i < len(lines) and lines[i].strip() and not (para and (self.starts_block(lines[i])
                                                                          or self.is_table(lines, i))):
                para.append(lines[i].strip() if not lines[i].endswith("  ") else lines[i].lstrip())
                i += 1
            out.append(self.paragraph("\n".join(para)))
        return "\n".join(out)

    @staticmethod
    def starts_block(line):
        return bool(RE_FENCE.match(line) or RE_HEADING.match(line) or RE_HR.match(line)
                    or RE_QUOTE.match(line) or RE_ITEM.match(line))

    @staticmethod
    def is_table(lines, i):
        if i + 1 >= len(lines) or "|" not in lines[i] or "|" not in lines[i + 1]:
            return False
        if not RE_TABLE_DELIM.match(lines[i + 1]):
            return False
        return len(split_row(lines[i])) == len(split_row(lines[i + 1]))

    def table_block(self, lines, i):
        head = split_row(lines[i])
        aligns = []
        for cell in split_row(lines[i + 1]):
            left, right = cell.startswith(":"), cell.endswith(":")
            aligns.append(" class=\"al-c\"" if left and right else " class=\"al-r\"" if right
                          else " class=\"al-l\"" if left else "")
        i += 2
        rows = []
        while i < len(lines) and lines[i].strip() and "|" in lines[i] and not self.starts_block(lines[i]):
            cells = split_row(lines[i])
            cells = (cells + [""] * len(head))[:len(head)]
            rows.append(cells)
            i += 1
        th = "".join(f"<th{a}>{inline(c)}</th>" for c, a in zip(head, aligns))
        body = "\n".join("<tr>" + "".join(f"<td{a}>{inline(c)}</td>" for c, a in zip(r, aligns)) + "</tr>"
                         for r in rows)
        tbody = f"\n<tbody>\n{body}\n</tbody>" if rows else ""
        return (f'<div class="table-wrap"><table>\n<thead><tr>{th}</tr></thead>{tbody}\n</table></div>', i)

    def paragraph(self, text):
        m = RE_IMAGE_ONLY.match(text.strip())
        if m:
            img = inline(text.strip())
            cap = f"\n<figcaption>{inline(html.unescape(m.group(3)))}</figcaption>" if m.group(3) else ""
            img = re.sub(r' title="[^"]*"', "", img)
            return f"<figure>\n{img}{cap}\n</figure>"
        return f"<p>{inline(text)}</p>"

    def code_block(self, code, lang):
        label = lang or "text"
        cls = f' class="language-{attr(lang)}"' if lang else ""
        return (f'<figure class="code-block" data-lang="{attr(label)}">'
                f'<figcaption class="code-head"><span class="code-lang">{esc(label)}</span></figcaption>'
                f"<pre><code{cls}>{esc(code)}</code></pre></figure>")

    def list_block(self, lines, i):
        first = RE_ITEM.match(lines[i])
        base = len(first.group(1))
        ordered = first.group(2)[0].isdigit()
        start = int(re.sub(r"\D", "", first.group(2))) if ordered else 1
        items, loose, blank_pending = [], False, False

        while i < len(lines):
            line = lines[i]
            m = RE_ITEM.match(line)
            if m and len(m.group(1)) <= base + 1 and len(m.group(1)) >= base - 1:
                if m.group(2)[0].isdigit() != ordered:
                    break
                if blank_pending:
                    loose = True
                offset = len(m.group(1)) + len(m.group(2)) + max(1, min(len(m.group(3)), 4))
                items.append({"offset": offset, "lines": [m.group(4)]})
                blank_pending = False
                i += 1
                continue
            if not line.strip():
                # blank line: list continues only if the next non-blank line is indented or an item
                j = i + 1
                while j < len(lines) and not lines[j].strip():
                    j += 1
                if j >= len(lines):
                    break
                nxt = lines[j]
                nm = RE_ITEM.match(nxt)
                indent = len(nxt) - len(nxt.lstrip())
                if (nm and abs(len(nm.group(1)) - base) <= 1 and nm.group(2)[0].isdigit() == ordered) \
                        or indent >= items[-1]["offset"]:
                    items[-1]["lines"].append("")
                    blank_pending = True
                    i += 1
                    continue
                break
            indent = len(line) - len(line.lstrip())
            if indent > base:
                if blank_pending and indent >= items[-1]["offset"]:
                    loose = True if not RE_ITEM.match(line) else loose
                strip = min(indent, items[-1]["offset"])
                items[-1]["lines"].append(line[strip:])
                blank_pending = False
                i += 1
                continue
            if self.starts_block(line) or blank_pending:
                break
            items[-1]["lines"].append(line.strip())  # lazy continuation
            i += 1

        parts = []
        for item in items:
            while item["lines"] and not item["lines"][-1].strip():
                item["lines"].pop()
            body = self.render("\n".join(item["lines"]))
            if not loose:
                body = re.sub(r"^<p>(.*?)</p>", r"\1", body, count=1, flags=re.S)
            parts.append(f"<li>{body}</li>")
        tag = "ol" if ordered else "ul"
        start_attr = f' start="{start}"' if ordered and start != 1 else ""
        return f"<{tag}{start_attr}>\n" + "\n".join(parts) + f"\n</{tag}>", i


# --------------------------------------------------------------------------- sources

def parse_front_matter(text, path):
    meta = {}
    if text.startswith("﻿"):
        text = text[1:]
    m = re.match(r"^---\s*\n(.*?)\n---\s*(?:\n|$)", text, re.S)
    if not m:
        raise SystemExit(f"{path}: missing front matter (--- block at the top)")
    for raw in m.group(1).splitlines():
        if not raw.strip() or raw.lstrip().startswith("#"):
            continue
        if ":" not in raw:
            raise SystemExit(f"{path}: bad front matter line: {raw!r}")
        key, value = raw.split(":", 1)
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in "'\"":
            value = value[1:-1]
        meta[key.strip().lower()] = value
    return meta, text[m.end():]


def load_entries(coll, include_drafts):
    sources = [(p, False) for p in sorted(coll["src"].glob("*.md"))]
    if include_drafts:
        sources += [(p, True) for p in sorted(coll["drafts"].glob("*.md"))]
    entries, seen = [], {}
    for path, from_drafts in sources:
        rel = path.relative_to(ROOT)
        meta, body = parse_front_matter(path.read_text(encoding="utf-8"), rel)
        draft = from_drafts or meta.get("draft", "").lower() in ("true", "yes", "1")
        if draft and not include_drafts:
            continue
        slug = path.stem
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", slug):
            raise SystemExit(f"{rel}: file name must be lowercase letters, digits and dashes")
        if slug in ("index", "feed"):
            raise SystemExit(f"{rel}: '{slug}' is reserved, pick another file name")
        if slug in seen:
            raise SystemExit(f"{rel}: same slug as {seen[slug]}")
        seen[slug] = rel
        for key in ("title", "date"):
            if not meta.get(key):
                raise SystemExit(f"{rel}: front matter needs '{key}'")
        try:
            day = date.fromisoformat(meta["date"])
        except ValueError:
            raise SystemExit(f"{rel}: date must be YYYY-MM-DD, got {meta['date']!r}")
        tags = [t.strip() for t in meta.get("tags", "").strip("[]").split(",") if t.strip()]
        before = len(WARNINGS)
        content, notes = Markdown(coll["notes_heading"]).document(body)
        for k in range(before, len(WARNINGS)):
            WARNINGS[k] = f"{rel}: {WARNINGS[k]}"
        words = len(re.findall(r"\w+", re.sub(r"<[^>]+>", " ", content)))
        entries.append({
            "slug": slug,
            "title": meta["title"],
            "date": day,
            "description": meta.get("description", ""),
            "thanks": meta.get("thanks", ""),
            "tags": tags,
            "cover": meta.get("cover", ""),
            "draft": draft,
            "html": content,
            "notes": notes,
            "minutes": max(1, math.ceil(words / WORDS_PER_MINUTE)),
        })
    entries.sort(key=lambda p: (p["date"], p["slug"]), reverse=True)
    return entries


# --------------------------------------------------------------------------- generative cover

def generative_cover(slug, label=True):
    """Deterministic topographic cover for a slug. Colors come from CSS (blog.css), so it themes.
    No inline styles (CSP): ring delays come from :nth-child in blog.css, the ring origin from the
    SVG transform-origin presentation attribute."""
    seed = hashlib.sha256(slug.encode()).hexdigest()
    rnd = random.Random(int(seed, 16))
    uid = "g" + seed[:6]
    W, H = 1200, 630
    cx, cy = rnd.uniform(.55, .82) * W, rnd.uniform(.32, .68) * H
    k1, k2 = rnd.choice([2, 3, 4, 5]), rnd.choice([3, 5, 6, 7])
    p1, p2 = rnd.uniform(0, math.tau), rnd.uniform(0, math.tau)
    a1, a2 = rnd.uniform(.06, .14), rnd.uniform(.03, .07)
    rings = rnd.randint(11, 15)
    step = rnd.uniform(34, 46)
    accent_ring = rnd.randint(3, 6)
    spacing = rnd.choice([16, 18, 20, 22])
    fx, fy = rnd.uniform(.08, .4) * W, rnd.uniform(.2, .8) * H
    gx, gy = cx + rnd.uniform(-120, 120), cy + rnd.uniform(-90, 90)

    def ring_path(r, warp):
        n = 56
        pts = []
        for j in range(n):
            t = math.tau * j / n
            rr = r * (1 + warp * (a1 * math.sin(k1 * t + p1) + a2 * math.sin(k2 * t + p2 + r / 90)))
            pts.append((cx + rr * math.cos(t), cy + rr * math.sin(t) * .86))
        mid = lambda a, b: ((a[0] + b[0]) / 2, (a[1] + b[1]) / 2)
        start = mid(pts[-1], pts[0])
        d = [f"M{start[0]:.1f} {start[1]:.1f}"]
        for j in range(n):
            m2 = mid(pts[j], pts[(j + 1) % n])
            d.append(f"Q{pts[j][0]:.1f} {pts[j][1]:.1f} {m2[0]:.1f} {m2[1]:.1f}")
        return "".join(d) + "Z", pts

    origin = f'transform-origin="{cx:.1f} {cy:.1f}"'
    paths, marks = [], []
    for idx in range(rings):
        r = 26 + idx * step
        d, pts = ring_path(r, min(1.0, .35 + idx / rings))
        cls = "gen-ring gen-ring--accent" if idx == accent_ring else "gen-ring"
        paths.append(f'<path class="{cls}" d="{d}" {origin}/>')
        if idx == accent_ring:
            for j in rnd.sample(range(len(pts)), 3):
                x, y = pts[j]
                if 0 < x < W and 0 < y < H:
                    marks.append(f'<circle class="gen-mark" cx="{x:.1f}" cy="{y:.1f}" r="4.5"/>')

    svg = f'''<svg class="gen-cover" viewBox="0 0 {W} {H}" preserveAspectRatio="xMidYMid slice" role="img" aria-label="Generative cover" xmlns="http://www.w3.org/2000/svg">
<defs>
<radialGradient id="{uid}-glow" cx="{gx / W:.3f}" cy="{gy / H:.3f}" r=".55"><stop offset="0" class="gen-stop-accent" stop-opacity=".34"/><stop offset="1" class="gen-stop-accent" stop-opacity="0"/></radialGradient>
<radialGradient id="{uid}-fade" cx="{fx / W:.3f}" cy="{fy / H:.3f}" r=".42"><stop offset="0" stop-color="#fff" stop-opacity=".95"/><stop offset="1" stop-color="#fff" stop-opacity="0"/></radialGradient>
<pattern id="{uid}-dots" width="{spacing}" height="{spacing}" patternUnits="userSpaceOnUse"><circle class="gen-dot" cx="{spacing / 2}" cy="{spacing / 2}" r="1.15"/></pattern>
<mask id="{uid}-mask"><rect width="{W}" height="{H}" fill="url(#{uid}-fade)"/></mask>
</defs>
<rect class="gen-bg" width="{W}" height="{H}"/>
<rect width="{W}" height="{H}" fill="url(#{uid}-glow)"/>
<rect width="{W}" height="{H}" fill="url(#{uid}-dots)" mask="url(#{uid}-mask)"/>
<g class="gen-rings">{"".join(paths)}</g>
<path class="gen-cross" d="M0 {cy:.1f}H{W}M{cx:.1f} 0V{H}"/>
<circle class="gen-mark" cx="{cx:.1f}" cy="{cy:.1f}" r="3"/>{"".join(marks)}
</svg>'''
    tag = f'<span class="cover-tag" aria-hidden="true">{seed[:4]} &middot; {esc(slug)}</span>' if label else ""
    return svg + tag


def cover_html(post, cls):
    if post["cover"]:
        src = clean_url(post["cover"])
        return (f'<div class="{cls} cover--image"><img src="{attr(src)}" alt="" '
                f'loading="lazy" decoding="async"></div>')
    return f'<div class="{cls} cover--gen">{generative_cover(post["slug"])}</div>'


# --------------------------------------------------------------------------- page shell

def page(coll, *, title, description, url, body, body_class, og_type="website", og_image="", extra_head=""):
    shell = SHELL
    css_v = file_version(ROOT / coll["css"])
    js_v = file_version(ROOT / coll["js"])
    js_href = Path(coll["js"]).name if coll["js"].startswith(coll["key"] + "/") else "../" + coll["js"]
    image = f'\n  <meta property="og:image" content="{attr(og_image)}">' if og_image else ""
    header = set_current(shell["header"], coll["key"])
    scripts = f'\n{shell["scripts"]}' if shell["scripts"] else ""
    return f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
{shell["head"]}
  <meta name="description" content="{attr(description)}">
  <meta name="author" content="{AUTHOR}">
  {GENERATOR_MARK}
  <meta property="og:type" content="{og_type}">
  <meta property="og:title" content="{attr(title)}">
  <meta property="og:description" content="{attr(description)}">
  <meta property="og:url" content="{attr(url)}">{image}
  <link rel="canonical" href="{attr(url)}">
  <link rel="alternate" type="application/rss+xml" title="{AUTHOR} &middot; {coll["title"]}" href="{SITE}/{coll["key"]}/feed.xml">
  <title>{esc(title)}</title>{extra_head}
  <link rel="stylesheet" href="../{versioned(coll["css"], css_v)}">
  <script src="{versioned(js_href, js_v)}" defer></script>
</head>
<body class="{body_class}">
  {header}

{body}

  {shell["footer"]}{scripts}
</body>
</html>
'''


def fmt_date(d):
    return f"{d:%b} {d.day}, {d.year}"


def tag_key(tag):
    return slugify(tag)


def tag_pills(tags, link=False):
    if not tags:
        return ""
    if link:
        return "".join(f'<a class="tag" href="index.html?tag={tag_key(t)}">{esc(t)}</a>' for t in tags)
    return "".join(f'<span class="tag">{esc(t)}</span>' for t in tags)


def draft_badge(post):
    return '<span class="draft-badge">Draft</span>' if post["draft"] else ""


def d(i):
    """Reveal-delay class (replaces the old inline style="--i:N", which CSP forbids)."""
    return f"d-{min(i, 12)}"


# --------------------------------------------------------------------------- blog pages

def render_blog_index(posts):
    coll = BLOG
    counts = {}
    for p in posts:
        for t in p["tags"]:
            counts.setdefault(tag_key(t), [t, 0])[1] += 1
    chips = ""
    if counts:
        buttons = ['<button type="button" class="chip" data-tag="" aria-pressed="true">All<span class="chip-count">'
                   f'{len(posts)}</span></button>']
        for key, (name, n) in sorted(counts.items(), key=lambda kv: (-kv[1][1], kv[0])):
            buttons.append(f'<button type="button" class="chip" data-tag="{key}" aria-pressed="false">'
                           f'{esc(name)}<span class="chip-count">{n}</span></button>')
        chips = (f'    <div class="tag-filter reveal {d(2)}" role="group" aria-label="Filter posts by tag">\n      '
                 + "\n      ".join(buttons) + "\n    </div>\n")

    featured = ""
    rows = []
    if posts:
        f = posts[0]
        featured = f'''    <a class="featured reveal {d(3)}" href="{f["slug"]}.html">
      {cover_html(f, "featured-cover")}
      <span class="featured-label">Latest</span>
      <span class="featured-body">
        <span class="post-meta"><time datetime="{f["date"].isoformat()}">{fmt_date(f["date"])}</time><span>{f["minutes"]} min read</span>{draft_badge(f)}</span>
        <span class="featured-title">{esc(f["title"])}</span>
        <span class="featured-desc">{esc(f["description"])}</span>
        <span class="featured-foot"><span class="post-tags">{tag_pills(f["tags"])}</span><span class="read-more">Read post<span aria-hidden="true">&rarr;</span></span></span>
      </span>
    </a>
'''
        for n, p in enumerate(posts):
            keys = " ".join(tag_key(t) for t in p["tags"])
            feat = ' data-featured=""' if n == 0 else ""
            rows.append(f'''      <li class="post-row reveal {d(n + 3)}" data-tags="{keys}"{feat}>
        <a class="post-link" href="{p["slug"]}.html">
          <time class="post-date" datetime="{p["date"].isoformat()}">{p["date"].isoformat()}</time>
          <span class="post-main">
            <span class="post-title">{esc(p["title"])}{draft_badge(p)}</span>
            <span class="post-desc">{esc(p["description"])}</span>
            <span class="post-tags">{tag_pills(p["tags"])}</span>
          </span>
          <span class="post-side"><span class="post-time">{p["minutes"]} min</span><span class="card-arrow" aria-hidden="true">&#8599;&#xFE0E;</span></span>
        </a>
      </li>''')

    if posts:
        listing = (f'''    <section class="archive" aria-labelledby="archive-heading"{' data-solo=""' if len(posts) == 1 else ""}>
      <h2 class="archive-title reveal {d(4)}" id="archive-heading">All posts</h2>
      <ol class="post-list">
{chr(10).join(rows)}
      </ol>
      <p class="filter-empty" hidden>No posts with that tag yet.</p>
    </section>
''')
    else:
        listing = f'    <p class="empty-state reveal {d(2)}">Nothing here yet. First post coming soon.</p>\n'

    n = len(posts)
    body = f'''  <main class="page blog-index wrap">
    <header class="blog-head">
      <p class="eyebrow reveal {d(0)}">Writing &middot; {n} post{"s" if n != 1 else ""} &middot; <a href="feed.xml">RSS</a></p>
      <h1 class="blog-title reveal {d(1)}">{coll["title"]}</h1>
      <p class="page-intro reveal {d(1)}">{coll["intro"]}</p>
    </header>
{chips}{featured}{listing}  </main>'''
    return page(coll, title=f"{coll['title']} · {AUTHOR}", description=html.unescape(coll["intro"]),
                url=f"{SITE}/blog/", body=body, body_class="blog")


def render_blog_post(post, newer, older):
    tags = tag_pills(post["tags"], link=True)
    eyebrow = (f'<time datetime="{post["date"].isoformat()}">{fmt_date(post["date"])}</time>'
               f'<span class="dot" aria-hidden="true">&middot;</span><span>{post["minutes"]} min read</span>')
    if tags:
        eyebrow += f'<span class="dot" aria-hidden="true">&middot;</span><span class="eyebrow-tags">{tags}</span>'
    nav = []
    if newer:
        nav.append(f'<a class="post-nav-link post-nav-link--newer" href="{newer["slug"]}.html" rel="prev">'
                   f'<span class="post-nav-label"><span aria-hidden="true">&larr; </span>Newer</span>'
                   f'<span class="post-nav-title">{esc(newer["title"])}</span></a>')
    else:
        nav.append('<span class="post-nav-spacer"></span>')
    if older:
        nav.append(f'<a class="post-nav-link post-nav-link--older" href="{older["slug"]}.html" rel="next">'
                   f'<span class="post-nav-label">Older<span aria-hidden="true"> &rarr;</span></span>'
                   f'<span class="post-nav-title">{esc(older["title"])}</span></a>')
    post_nav = ""
    if newer or older:
        post_nav = f'    <nav class="post-nav" aria-label="More posts">\n      {"".join(nav)}\n    </nav>\n'
    dek = f'\n      <p class="post-dek reveal {d(2)}">{esc(post["description"])}</p>' if post["description"] else ""
    notes = f"\n{post['notes']}" if post["notes"] else ""
    body = f'''  <div class="read-progress" aria-hidden="true"><span></span></div>
  <main class="page post wrap">
    <a class="back-link reveal {d(0)}" href="index.html">&larr; All posts</a>
    <header class="post-head">
      <p class="eyebrow post-eyebrow reveal {d(0)}">{eyebrow}{draft_badge(post)}</p>
      <h1 class="post-heading reveal {d(1)}">{esc(post["title"])}</h1>{dek}
    </header>
    {cover_html(post, f"post-cover reveal {d(3)}")}
    <article class="prose reveal {d(4)}">
{post["html"]}{notes}
    </article>
    <footer class="post-foot">
{post_nav}      <a class="all-posts" href="index.html"><span aria-hidden="true">&larr; </span>All posts</a>
    </footer>
  </main>'''
    og_image = ""
    if post["cover"] and not re.match(r"https?://", post["cover"]):
        og_image = f"{SITE}/blog/{post['cover'].lstrip('./')}" if not post["cover"].startswith("/") \
            else f"{SITE}{post['cover']}"
    elif post["cover"]:
        og_image = post["cover"]
    return page(BLOG, title=f"{post['title']} · {AUTHOR}", description=post["description"] or post["title"],
                url=f"{SITE}/blog/{post['slug']}.html", body=body, body_class="blog blog-post",
                og_type="article", og_image=og_image)


# --------------------------------------------------------------------------- essay pages

def thanks_html(essay):
    if not essay["thanks"]:
        return ""
    return f'<p class="essay-thanks">Thanks to {inline(essay["thanks"])} for reading drafts of this.</p>'


def render_essays_index(essays):
    coll = ESSAYS
    published = [e for e in essays if not e["draft"]]
    count = len(published)
    if essays:
        years = {}
        for e in essays:
            years.setdefault(e["date"].year, []).append(e)
        groups, n = [], 0
        for year in sorted(years, reverse=True):
            rows = []
            for e in years[year]:
                rows.append(f'''        <li class="essay-row">
          <a class="essay-link" href="{e["slug"]}.html">
            <span class="essay-link-title">{esc(e["title"])}{draft_badge(e)}</span>
            <span class="essay-link-meta"><time datetime="{e["date"].isoformat()}">{e["date"]:%b}</time><span class="sep" aria-hidden="true">/</span><span>{e["minutes"]} min</span><span class="essay-arrow" aria-hidden="true">&rarr;</span></span>
          </a>
        </li>''')
                n += 1
            groups.append(f'''    <section class="essay-year reveal {d(len(groups) + 3)}" aria-labelledby="year-{year}">
      <h2 class="essay-year-label" id="year-{year}">{year}</h2>
      <ol class="essay-list">
{chr(10).join(rows)}
      </ol>
    </section>''')
        listing = "\n".join(groups) + "\n"
    else:
        listing = f'''    <div class="essays-empty reveal {d(3)}">
      <p class="essays-empty-mark" aria-hidden="true">&para;</p>
      <p class="essays-empty-title">First essay in progress<span class="caret" aria-hidden="true"></span></p>
      <p class="essays-empty-note">Subscribe via <a href="feed.xml">RSS</a> and it&rsquo;ll find you when it&rsquo;s done.</p>
    </div>
'''
    label = f'{count} essay{"s" if count != 1 else ""}' if count else "Nothing published yet"
    body = f'''  <main class="page essays-index wrap">
    <header class="essays-head">
      <p class="essays-kicker reveal {d(0)}"><span>{label}</span><span class="sep" aria-hidden="true">&middot;</span><a href="feed.xml">RSS</a></p>
      <h1 class="essays-title reveal {d(1)}">{coll["title"]}</h1>
      <p class="essays-intro reveal {d(2)}">{coll["intro"]}</p>
    </header>
{listing}  </main>'''
    return page(coll, title=f"{coll['title']} · {AUTHOR}", description=html.unescape(coll["intro"]),
                url=f"{SITE}/essays/", body=body, body_class="essays")


def render_essay(e, newer, older):
    end = "\n".join(x for x in (e["notes"], thanks_html(e)) if x)
    end = f'\n      <footer class="essay-end">\n{end}\n      </footer>' if end else ""
    links = []
    if older:
        links.append(f'<a class="essay-nav-link essay-nav-link--older" href="{older["slug"]}.html" rel="prev">'
                     f'<span class="essay-nav-label">Previous</span>'
                     f'<span class="essay-nav-title">{esc(older["title"])}</span></a>')
    if newer:
        links.append(f'<a class="essay-nav-link essay-nav-link--newer" href="{newer["slug"]}.html" rel="next">'
                     f'<span class="essay-nav-label">Next</span>'
                     f'<span class="essay-nav-title">{esc(newer["title"])}</span></a>')
    pager = f'\n      <div class="essay-pager">{"".join(links)}</div>' if links else ""
    body = f'''  <div class="read-progress" aria-hidden="true"><span></span></div>
  <main class="page essay wrap">
    <article class="essay-article">
      <header class="essay-head">
        <p class="essay-date reveal {d(0)}"><time datetime="{e["date"].isoformat()}">{month_year(e["date"])}</time>{draft_badge(e)}</p>
        <h1 class="essay-title reveal {d(1)}">{esc(e["title"])}</h1>
      </header>
      <div class="essay-body reveal {d(2)}">
{e["html"]}
      </div>{end}
    </article>
    <nav class="essay-nav" aria-label="More essays">
      <a class="essay-all" href="index.html"><span aria-hidden="true">&larr; </span>All essays</a>{pager}
    </nav>
  </main>'''
    font = ('\n  <link rel="preload" href="fonts/newsreader-latin.woff2" as="font" type="font/woff2" crossorigin>')
    return page(ESSAYS, title=f"{e['title']} · {AUTHOR}", description=e["description"] or e["title"],
                url=f"{SITE}/essays/{e['slug']}.html", body=body, body_class="essays essay-page",
                og_type="article", extra_head=font)


# --------------------------------------------------------------------------- feeds

def absolutize(fragment, base):
    def fix(m):
        url = m.group(2)
        if re.match(r"^(https?:|mailto:|tel:|#|data:)", url):
            return m.group(0)
        full = SITE + url if url.startswith("/") else base + url
        return f'{m.group(1)}="{full}"'
    return re.sub(r'\b(href|src)="([^"]*)"', fix, fragment)


def render_feed(coll, entries):
    published = [p for p in entries if not p["draft"]]
    base = f"{SITE}/{coll['key']}/"

    def rfc822(d):
        return format_datetime(datetime(d.year, d.month, d.day, 12, tzinfo=timezone.utc))
    items = []
    for p in published[:30]:
        url = f"{base}{p['slug']}.html"
        full = "\n".join(x for x in (p["html"], p["notes"], thanks_html(p) if coll is ESSAYS else "") if x)
        content = absolutize(full, base).replace("]]>", "]]]]><![CDATA[>")
        cats = "".join(f"\n      <category>{esc(t)}</category>" for t in p["tags"])
        items.append(f'''    <item>
      <title>{esc(p["title"])}</title>
      <link>{url}</link>
      <guid isPermaLink="true">{url}</guid>
      <pubDate>{rfc822(p["date"])}</pubDate>
      <description>{esc(p["description"])}</description>{cats}
      <content:encoded><![CDATA[{content}]]></content:encoded>
    </item>''')
    last = rfc822(published[0]["date"]) if published else rfc822(date.today())
    items_xml = ("\n" + "\n".join(items)) if items else ""
    return f'''<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>{AUTHOR} &#183; {coll["title"]}</title>
    <link>{base}</link>
    <description>{esc(html.unescape(coll["intro"]))}</description>
    <language>en</language>
    <lastBuildDate>{last}</lastBuildDate>
    <atom:link href="{base}feed.xml" rel="self" type="application/rss+xml"/>{items_xml}
  </channel>
</rss>
'''


# --------------------------------------------------------------------------- main

CSP_RISKS = [
    (re.compile(r"<script\b(?![^>]*\bsrc=)[^>]*>", re.I), "inline <script>"),
    (re.compile(r"<style\b", re.I), "<style> block"),
    (re.compile(r"\sstyle\s*=", re.I), "style attribute"),
    (re.compile(r"\son[a-z]+\s*=", re.I), "inline event handler"),
]


def write(path, text):
    old = path.read_text(encoding="utf-8") if path.exists() else None
    if old != text:
        path.write_text(text, encoding="utf-8")
        return True
    return False


def build(coll, include_drafts):
    coll["src"].mkdir(parents=True, exist_ok=True)
    entries = load_entries(coll, include_drafts)
    out_dir = coll["dir"]
    if coll is BLOG:
        outputs = {out_dir / "index.html": render_blog_index(entries)}
        render_one = render_blog_post
    else:
        outputs = {out_dir / "index.html": render_essays_index(entries)}
        render_one = render_essay
    outputs[out_dir / "feed.xml"] = render_feed(coll, entries)
    for i, entry in enumerate(entries):
        newer = entries[i - 1] if i > 0 else None
        older = entries[i + 1] if i + 1 < len(entries) else None
        outputs[out_dir / f"{entry['slug']}.html"] = render_one(entry, newer, older)

    for path, text in outputs.items():
        if path.suffix == ".html":
            for pattern, what in CSP_RISKS:
                if pattern.search(text):
                    warn(f"{path.relative_to(ROOT)}: contains an {what}; it will be blocked by the CSP.")

    changed = [p for p, text in outputs.items() if write(p, text)]
    # remove pages this script generated earlier whose source is gone (deleted, renamed, or a draft)
    removed = []
    for old in out_dir.glob("*.html"):
        if old not in outputs and GENERATOR_MARK in old.read_text(encoding="utf-8", errors="ignore"):
            old.unlink()
            removed.append(old)

    drafts = sum(p["draft"] for p in entries)
    noun = "post" if coll is BLOG else "essay"
    print(f"{coll['key']}: built {len(entries)} {noun}{'s' if len(entries) != 1 else ''}"
          + (f" ({drafts} draft{'s' if drafts != 1 else ''} included, preview only)" if include_drafts else ""))
    for p in changed:
        print(f"  wrote   {p.relative_to(ROOT)}")
    for p in removed:
        print(f"  removed {p.relative_to(ROOT)}")
    if not changed and not removed:
        print("  nothing changed")


def main():
    global SHELL
    include_drafts = "--drafts" in sys.argv[1:]
    SHELL = load_shell()
    print(f"shell: header/footer/head copied from index.html ({SHELL['mode']})")
    for coll in (BLOG, ESSAYS):
        build(coll, include_drafts)
    for msg in dict.fromkeys(WARNINGS):
        print(f"warning: {msg}")
    if include_drafts:
        print("drafts included: run `python3 build_blog.py` again before committing.")


if __name__ == "__main__":
    main()
