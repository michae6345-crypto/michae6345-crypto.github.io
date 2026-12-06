#!/usr/bin/env python3
"""Build the blog: blog/posts/*.md -> blog/index.html, blog/<slug>.html, blog/feed.xml.

Usage:
    python3 build_blog.py            # publish build (drafts skipped)
    python3 build_blog.py --drafts   # local preview, drafts included (don't commit this build)

Pure standard library. No dependencies.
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
BLOG = ROOT / "blog"
POSTS = BLOG / "posts"

SITE = "https://michaeltarekegn.com"
AUTHOR = "Michael Tarekegn"
BLOG_TITLE = "Blog"
BLOG_INTRO = "Notes on ML research, things I&rsquo;m building, and hackathons."  # HTML allowed
GENERATOR_MARK = '<meta name="generator" content="build_blog.py">'
WORDS_PER_MINUTE = 230

FAVICON = ("data:image/svg+xml,%3Csvg xmlns='http://www.w3.org/2000/svg' viewBox='0 0 16 16'%3E"
           "%3Crect width='16' height='16' fill='%23171717'/%3E%3Crect x='5' y='5' width='6' height='6' "
           "fill='%23f7f3f0'/%3E%3C/svg%3E")
FONTS = ("https://fonts.googleapis.com/css2?family=Geist:wght@400;500;600;700"
         "&family=Geist+Mono:wght@400;500;600&family=JetBrains+Mono:wght@400;500;600;700&display=swap")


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


def asset_version(filename):
    """Reuse the ?v= the main site uses, so the blog busts caches in step with it."""
    try:
        src = (ROOT / "index.html").read_text(encoding="utf-8")
    except OSError:
        return None
    m = re.search(re.escape(filename) + r"\?v=([\w.-]+)", src)
    return m.group(1) if m else None


def versioned(filename, version):
    return f"{filename}?v={version}" if version else filename


# --------------------------------------------------------------------------- markdown

SAFE_URL = re.compile(r"^(https?:|mailto:|tel:|#|/|\.|[\w-])", re.I)


def clean_url(url):
    url = url.strip().replace('"', "%22")
    if re.match(r"^\s*(javascript|vbscript|data):", html.unescape(url), re.I):
        return "#"
    return url if SAFE_URL.match(url) else "#"


def inline(s):
    """Render inline Markdown: code, escapes, links, images, bold, italic, strike, breaks."""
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
    s = re.sub(r"\\([\\`*_{}\[\]()#+\-.!>~|])", lambda m: keep(esc(m.group(1))), s)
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
    ext = ' target="_blank" rel="noopener"' if re.match(r"https?://", href) else ""
    return f'<a href="{attr(href)}"{title}{ext}>'


RE_FENCE = re.compile(r"^(\s*)(`{3,}|~{3,})\s*([\w+#.-]*)\s*$")
RE_HEADING = re.compile(r"^(#{1,6})\s+(.*?)\s*#*\s*$")
RE_HR = re.compile(r"^\s{0,3}([-*_])(?:\s*\1){2,}\s*$")
RE_QUOTE = re.compile(r"^\s{0,3}>")
RE_ITEM = re.compile(r"^(\s*)([-*+]|\d{1,9}[.)])(\s+|$)(.*)$")
RE_IMAGE_ONLY = re.compile(r'^!\[([^\]]*)\]\(\s*<?([^\s)>]+)>?(?:\s+"([^"]*)")?\s*\)$')


class Markdown:
    """A small block-level Markdown renderer. Heading ids are unique per document."""

    def __init__(self):
        self.ids = set()
        self.headings = []

    def heading_id(self, text):
        base = slugify(text)
        hid, n = base, 2
        while hid in self.ids:
            hid, n = f"{base}-{n}", n + 1
        self.ids.add(hid)
        return hid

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
            while i < len(lines) and lines[i].strip() and not (para and self.starts_block(lines[i])):
                para.append(lines[i].strip() if not lines[i].endswith("  ") else lines[i].lstrip())
                i += 1
            out.append(self.paragraph("\n".join(para)))
        return "\n".join(out)

    @staticmethod
    def starts_block(line):
        return bool(RE_FENCE.match(line) or RE_HEADING.match(line) or RE_HR.match(line)
                    or RE_QUOTE.match(line) or RE_ITEM.match(line))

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


# --------------------------------------------------------------------------- posts

def parse_front_matter(text, path):
    meta = {}
    if text.startswith("﻿"):
        text = text[1:]
    m = re.match(r"^---\s*\n(.*?)\n---\s*(?:\n|$)", text, re.S)
    if not m:
        raise SystemExit(f"{path.name}: missing front matter (--- block at the top)")
    for raw in m.group(1).splitlines():
        if not raw.strip() or raw.lstrip().startswith("#"):
            continue
        if ":" not in raw:
            raise SystemExit(f"{path.name}: bad front matter line: {raw!r}")
        key, value = raw.split(":", 1)
        value = value.strip()
        if len(value) >= 2 and value[0] == value[-1] and value[0] in "'\"":
            value = value[1:-1]
        meta[key.strip().lower()] = value
    return meta, text[m.end():]


def load_posts(include_drafts):
    posts = []
    for path in sorted(POSTS.glob("*.md")):
        meta, body = parse_front_matter(path.read_text(encoding="utf-8"), path)
        draft = meta.get("draft", "").lower() in ("true", "yes", "1")
        if draft and not include_drafts:
            continue
        slug = path.stem
        if not re.fullmatch(r"[a-z0-9][a-z0-9-]*", slug):
            raise SystemExit(f"{path.name}: file name must be lowercase letters, digits and dashes")
        for key in ("title", "date"):
            if not meta.get(key):
                raise SystemExit(f"{path.name}: front matter needs '{key}'")
        try:
            day = date.fromisoformat(meta["date"])
        except ValueError:
            raise SystemExit(f"{path.name}: date must be YYYY-MM-DD, got {meta['date']!r}")
        tags = [t.strip() for t in meta.get("tags", "").strip("[]").split(",") if t.strip()]
        md = Markdown()
        content = md.render(body)
        words = len(re.findall(r"\w+", re.sub(r"<[^>]+>", " ", content)))
        posts.append({
            "slug": slug,
            "title": meta["title"],
            "date": day,
            "description": meta.get("description", ""),
            "tags": tags,
            "cover": meta.get("cover", ""),
            "draft": draft,
            "html": content,
            "minutes": max(1, math.ceil(words / WORDS_PER_MINUTE)),
        })
    posts.sort(key=lambda p: (p["date"], p["slug"]), reverse=True)
    return posts


# --------------------------------------------------------------------------- generative cover

def generative_cover(slug, label=True):
    """Deterministic topographic cover for a slug. Colors come from CSS (blog.css), so it themes."""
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

    paths, marks = [], []
    for idx in range(rings):
        r = 26 + idx * step
        d, pts = ring_path(r, min(1.0, .35 + idx / rings))
        cls = "gen-ring gen-ring--accent" if idx == accent_ring else "gen-ring"
        paths.append(f'<path class="{cls}" d="{d}" style="--r:{idx}"/>')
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
<g class="gen-rings" style="--ox:{cx / W * 100:.1f}%;--oy:{cy / H * 100:.1f}%">{"".join(paths)}</g>
<path class="gen-cross" d="M0 {cy:.1f}H{W}M{cx:.1f} 0V{H}"/>
<circle class="gen-mark" cx="{cx:.1f}" cy="{cy:.1f}" r="3"/>{"".join(marks)}
</svg>'''
    tag = f'<span class="cover-tag" aria-hidden="true">{seed[:4]} &middot; {esc(slug)}</span>' if label else ""
    return svg + tag


def cover_html(post, cls, style=""):
    if post["cover"]:
        src = clean_url(post["cover"])
        return (f'<div class="{cls} cover--image"{style}><img src="{attr(src)}" alt="" '
                f'loading="lazy" decoding="async"></div>')
    return f'<div class="{cls} cover--gen"{style}>{generative_cover(post["slug"])}</div>'


# --------------------------------------------------------------------------- page shell

def page(*, title, description, url, body, body_class, og_type="website", og_image=""):
    style_v = asset_version("style.css")
    site_v = asset_version("site.js")
    blog_css_v = short_hash((ROOT / "blog.css").read_bytes()) if (ROOT / "blog.css").exists() else None
    blog_js_v = short_hash((BLOG / "blog.js").read_bytes()) if (BLOG / "blog.js").exists() else None
    image = (f'\n  <meta property="og:image" content="{attr(og_image)}">' if og_image else "")
    return f'''<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8">
  <meta name="viewport" content="width=device-width, initial-scale=1">
  <meta name="description" content="{attr(description)}">
  <meta name="author" content="{AUTHOR}">
  {GENERATOR_MARK}
  <meta property="og:type" content="{og_type}">
  <meta property="og:title" content="{attr(title)}">
  <meta property="og:description" content="{attr(description)}">
  <meta property="og:url" content="{attr(url)}">{image}
  <link rel="canonical" href="{attr(url)}">
  <link rel="icon" href="{FAVICON}">
  <link rel="alternate" type="application/rss+xml" title="{AUTHOR} &middot; {BLOG_TITLE}" href="{SITE}/blog/feed.xml">
  <title>{esc(title)}</title>
  <link rel="preconnect" href="https://fonts.googleapis.com">
  <link rel="preconnect" href="https://fonts.gstatic.com" crossorigin>
  <link rel="stylesheet" href="{FONTS.replace("&", "&amp;")}">
  <link rel="stylesheet" href="../{versioned("style.css", style_v)}">
  <link rel="stylesheet" href="../{versioned("blog.css", blog_css_v)}">
  <script>
    (function () {{
      var stored = null;
      try {{ stored = localStorage.getItem('theme'); }} catch (e) {{}}
      var prefers = window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
      if ((stored || prefers) === 'dark') document.documentElement.classList.add('dark');
    }})();
  </script>
</head>
<body class="{body_class}">
  <header class="site-header wrap">
    <a class="site-wordmark" href="../index.html">{AUTHOR}</a>
    <nav class="main-nav" aria-label="Main navigation">
      <a href="../index.html#about">About Me</a>
      <a href="../projects.html">My Projects</a>
      <a href="index.html" aria-current="page">Blog</a>
      <a href="../index.html#awards">Awards</a>
      <a href="../resume.pdf" target="_blank" rel="noopener">Resume</a>
    </nav>
    <button type="button" id="theme-toggle" class="theme-toggle" aria-label="Switch color scheme"><span aria-hidden="true">&#9680;</span></button>
  </header>

{body}

  <footer class="site-footer wrap"><span>&copy; {date.today().year} {AUTHOR}</span></footer>
  <script src="../{versioned("site.js", site_v)}" defer></script>
  <script src="{versioned("blog.js", blog_js_v)}" defer></script>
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


# --------------------------------------------------------------------------- pages

def render_index(posts):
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
        chips = ('    <div class="tag-filter reveal" style="--i:2" role="group" aria-label="Filter posts by tag">\n      '
                 + "\n      ".join(buttons) + "\n    </div>\n")

    featured = ""
    rows = []
    if posts:
        f = posts[0]
        featured = f'''    <a class="featured reveal" style="--i:3" href="{f["slug"]}.html">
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
            delay = min(n + 3, 10)
            rows.append(f'''      <li class="post-row reveal" style="--i:{delay}" data-tags="{keys}"{feat}>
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
      <h2 class="archive-title reveal" style="--i:4" id="archive-heading">All posts</h2>
      <ol class="post-list">
{chr(10).join(rows)}
      </ol>
      <p class="filter-empty" hidden>No posts with that tag yet.</p>
    </section>
''')
    else:
        listing = '    <p class="empty-state reveal" style="--i:2">Nothing here yet. First post coming soon.</p>\n'

    n = len(posts)
    body = f'''  <main class="page blog-index wrap">
    <header class="blog-head">
      <p class="eyebrow reveal" style="--i:0">Writing &middot; {n} post{"s" if n != 1 else ""} &middot; <a href="feed.xml">RSS</a></p>
      <h1 class="blog-title reveal" style="--i:1">{BLOG_TITLE}</h1>
      <p class="page-intro reveal" style="--i:1">{BLOG_INTRO}</p>
    </header>
{chips}{featured}{listing}  </main>'''
    return page(title=f"{BLOG_TITLE} · {AUTHOR}",
                description=html.unescape(BLOG_INTRO), url=f"{SITE}/blog/", body=body, body_class="blog")


def render_post(post, newer, older):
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
    dek = f'\n      <p class="post-dek reveal" style="--i:2">{esc(post["description"])}</p>' if post["description"] else ""
    body = f'''  <div class="read-progress" aria-hidden="true"><span></span></div>
  <main class="page post wrap">
    <a class="back-link reveal" style="--i:0" href="index.html">&larr; All posts</a>
    <header class="post-head">
      <p class="eyebrow post-eyebrow reveal" style="--i:0">{eyebrow}{draft_badge(post)}</p>
      <h1 class="post-heading reveal" style="--i:1">{esc(post["title"])}</h1>{dek}
    </header>
    {cover_html(post, "post-cover reveal", ' style="--i:3"')}
    <article class="prose reveal" style="--i:4">
{post["html"]}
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
    return page(title=f"{post['title']} · {AUTHOR}", description=post["description"] or post["title"],
                url=f"{SITE}/blog/{post['slug']}.html", body=body, body_class="blog blog-post",
                og_type="article", og_image=og_image)


def absolutize(fragment, base):
    def fix(m):
        url = m.group(2)
        if re.match(r"^(https?:|mailto:|tel:|#|data:)", url):
            return m.group(0)
        full = SITE + url if url.startswith("/") else base + url
        return f'{m.group(1)}="{full}"'
    return re.sub(r'\b(href|src)="([^"]*)"', fix, fragment)


def render_feed(posts):
    published = [p for p in posts if not p["draft"]]
    def rfc822(d):
        return format_datetime(datetime(d.year, d.month, d.day, 12, tzinfo=timezone.utc))
    items = []
    for p in published[:30]:
        url = f"{SITE}/blog/{p['slug']}.html"
        content = absolutize(p["html"], f"{SITE}/blog/").replace("]]>", "]]]]><![CDATA[>")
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
    return f'''<?xml version="1.0" encoding="utf-8"?>
<rss version="2.0" xmlns:atom="http://www.w3.org/2005/Atom" xmlns:content="http://purl.org/rss/1.0/modules/content/">
  <channel>
    <title>{AUTHOR} &#183; {BLOG_TITLE}</title>
    <link>{SITE}/blog/</link>
    <description>{esc(html.unescape(BLOG_INTRO))}</description>
    <language>en</language>
    <lastBuildDate>{last}</lastBuildDate>
    <atom:link href="{SITE}/blog/feed.xml" rel="self" type="application/rss+xml"/>
{chr(10).join(items)}
  </channel>
</rss>
'''


# --------------------------------------------------------------------------- main

def write(path, text):
    old = path.read_text(encoding="utf-8") if path.exists() else None
    if old != text:
        path.write_text(text, encoding="utf-8")
        return True
    return False


def main():
    include_drafts = "--drafts" in sys.argv[1:]
    POSTS.mkdir(parents=True, exist_ok=True)
    posts = load_posts(include_drafts)

    outputs = {BLOG / "index.html": render_index(posts), BLOG / "feed.xml": render_feed(posts)}
    for i, post in enumerate(posts):
        newer = posts[i - 1] if i > 0 else None
        older = posts[i + 1] if i + 1 < len(posts) else None
        outputs[BLOG / f"{post['slug']}.html"] = render_post(post, newer, older)

    changed = [p.name for p, text in outputs.items() if write(p, text)]

    # remove pages this script generated earlier whose post is gone (deleted, renamed, or now a draft)
    removed = []
    for old in BLOG.glob("*.html"):
        if old not in outputs and GENERATOR_MARK in old.read_text(encoding="utf-8", errors="ignore"):
            old.unlink()
            removed.append(old.name)

    drafts = sum(p["draft"] for p in posts)
    print(f"built {len(posts)} post{'s' if len(posts) != 1 else ''}"
          + (f" ({drafts} draft{'s' if drafts != 1 else ''} included, preview only)" if include_drafts else ""))
    for name in changed:
        print(f"  wrote   blog/{name}")
    for name in removed:
        print(f"  removed blog/{name}")
    if not changed and not removed:
        print("  nothing changed")


if __name__ == "__main__":
    main()
