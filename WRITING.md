# Writing on this site

The site has two kinds of writing, both written in Markdown and turned into HTML by one script:

| Section   | Source files          | Published at          | Feel                                   |
|-----------|-----------------------|-----------------------|----------------------------------------|
| Blog      | `blog/posts/*.md`     | `/blog/<name>.html`   | Short posts, tags, covers              |
| Essays    | `essays/src/*.md`     | `/essays/<name>.html` | Long single column, notes at the end   |

Never edit the generated `blog/*.html`, `essays/*.html` or `feed.xml` files by hand. They are rewritten on every build.

The build needs Python 3 and nothing else:

```bash
python3 build_blog.py
```

It builds both sections. The header, footer and shared `<head>` tags (fonts, stylesheet, CSP, theme script) are copied from the root `index.html` on every build, so after changing the site header, run the build again and commit the regenerated pages.

## Add a blog post

1. Create `blog/posts/my-post.md`. The file name becomes the URL (`blog/my-post.html`), so use lowercase letters, digits and dashes.

   ```
   ---
   title: My post
   date: 2026-12-05
   description: One sentence for the post list and link previews.
   tags: research, pinns
   cover: images/my-cover.jpg
   ---

   Write Markdown here.
   ```

   `title` and `date` are required. Without `cover`, the post gets a generative cover drawn from its file name. Put images in `blog/images/`.

2. Run `python3 build_blog.py`.
3. Commit and push (see [Publish](#publish)).

## Add an essay

Essays follow Paul Graham's format: month and year at the top, one long column of text, numbered notes at the end, and an optional thanks line.

1. Copy the template: `cp drafts/essays/how-to-write-an-essay-here.md essays/src/my-essay.md`. If `drafts/` is missing (it is not in git), start from the example below.
2. Edit the front matter:

   ```
   ---
   title: The title of the essay
   date: 2026-12-05
   description: Optional. Used in link previews and the RSS feed.
   thanks: Alice, Bob and Carol
   ---
   ```

   | Field         | Required | What it does                                                        |
   |---------------|:--------:|---------------------------------------------------------------------|
   | `title`       | yes      | Page heading                                                        |
   | `date`        | yes      | `YYYY-MM-DD`; the page shows only the month and year ("December 2026") |
   | `description` | no       | Link previews and RSS                                               |
   | `thanks`      | no       | Adds "Thanks to {thanks} for reading drafts of this." at the end    |
   | `draft`       | no       | `true` keeps it from publishing even inside `essays/src/`           |

3. Write the essay. Use footnotes for asides (see below). Headings are optional.
4. Run `python3 build_blog.py`, check `essays/my-essay.html`, then publish.

The essays index groups titles by year, newest first, and shows the month and reading time on hover. Until the first essay is published, it shows a "First essay in progress" note with an RSS link.

Essay images go in `essays/images/` and are referenced as `images/name.png`.

## Footnotes

Put a marker in the text and the note text anywhere in the file (usually at the bottom):

```markdown
Most startups fail for one of a few reasons.[^1] The rest is detail.[^detail]

[^1]: The note text. It can hold *formatting* and [links](https://example.com).

[^detail]: A note can have several paragraphs.

    Indent the extra paragraphs by four spaces.
```

Notes are numbered 1, 2, 3 in the order they are first cited, whatever their labels are. Each note links back to where it was cited. In essays the section is titled "Notes"; in blog posts, "Footnotes". The build prints a warning for a marker with no note, or a note that is never cited.

## Drafts (kept private)

Anything in `drafts/` is gitignored, so it never reaches GitHub or the live site.

- `drafts/blog/*.md` are blog post drafts.
- `drafts/essays/*.md` are essay drafts.

They are built only when you ask for a preview:

```bash
python3 build_blog.py --drafts     # builds drafts too, marked with a "Draft" badge
python3 -m http.server 8000        # then open http://localhost:8000/essays/
python3 build_blog.py              # IMPORTANT: run again before committing, removes the draft pages
```

A file under `blog/posts/` or `essays/src/` with `draft: true` is also skipped by a normal build. But those folders are public on GitHub, so the Markdown itself can still be read there. Keep anything private in `drafts/`.

Images referenced by a draft must be in the public `blog/images/` or `essays/images/` folder to show up in the preview. Don't commit them until the piece is published.

## Publish

```bash
python3 build_blog.py        # no --drafts
git status                   # check that no draft pages are listed
git add blog essays essays.css blog.css
git commit -m "Publish: <title>"
git push
```

GitHub Pages deploys `main` within a minute or two.

## Markdown cheatsheet

Everything the build supports, for both blogs and essays.

### Headings

`##` makes a section heading with a `#` link on hover. `###` and `####` are smaller. A single `#` is treated like `##`, since the title is already the page's top heading.

### Inline formatting

```markdown
**bold**, *italic*, ***both***, ~~struck through~~, `inline code`
__bold__ and _italic_ also work. Snake_case_words stay as they are.

[a link](https://example.com), [a relative link](../index.html), <https://example.com>

\*literal asterisks\* with a backslash. HTML is shown as text, so <b>this</b> is not bold.

End a line with two spaces  
to force a line break.
```

### Lists

```markdown
- First item
- Second item, with **formatting**
  - Nested item
- Third item

1. Collect data
2. Train the model
3. Check whether it worked

3. Ordered lists can start anywhere
4. Like this
```

### Blockquotes

```markdown
> A blockquote can span several paragraphs.
>
> It can hold *formatting* or `code`.
```

A blockquote is set off with a plain bar on the left, in both sections.

### Code blocks

Fence code with three backticks and name the language. The label (and, on the blog, a copy button) appear automatically. A fence with no language is labelled "text".

````markdown
```python
def f(x):
    return x * x
```
````

### Images

```markdown
![Alt text describing the image](images/loss-curve.png "Caption shown under the image.")
```

An image on its own line becomes a figure, and the quoted text becomes its caption.

### Tables

```markdown
| Model | Params | Score |
|:------|:------:|------:|
| Small |  10M   |  71.2 |
| Large |  1B    |  84.9 |
```

The colons in the second row set the alignment: `:--` left, `:-:` centre, `--:` right. Write `\|` for a literal pipe inside a cell.

### Footnotes

`text[^1]` and `[^1]: note`. See [Footnotes](#footnotes).

### Horizontal rule

Three dashes on their own line make a section break (a `· · ·` on the blog, a `⁂` in essays):

```markdown
---
```

### Not supported

Raw HTML (it is escaped and shown as text), setext headings (`===` underlines), reference-style links, and task lists. Pages must also work under the site's Content Security Policy, so the build never emits inline scripts or `style` attributes.
