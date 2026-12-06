---
title: Markdown cheatsheet
date: 2026-12-01
description: Every Markdown feature the blog supports, in one place. Copy from here.
tags: meta, reference
draft: true
---

This post is a **draft**, so it never publishes. Preview it locally with `python3 build_blog.py --drafts`, then run `python3 build_blog.py` again before committing so the preview page is removed.

## Front matter

Every post starts with a front matter block. `title` and `date` are required; the rest is optional.

```yaml
---
title: My post title
date: 2026-12-05
description: One sentence shown under the title and in the post list.
tags: research, pinns, notes
cover: images/my-cover.jpg
draft: true
---
```

Leave out `cover` and the post gets a generative cover drawn from its file name.

## Headings

A `##` heading becomes a section with a `#` link on hover. Use `###` and `####` for smaller levels. (A single `#` is treated like `##`, since the post title is already the page's top heading.)

### A third-level heading

#### A fourth-level heading

## Inline formatting

You can write **bold**, *italic*, ***both***, ~~struck through~~, and `inline code`. Underscores work too: __bold__ and _italic_. Snake_case_words stay as they are.

Links look like [this one](https://example.com), relative links like [the home page](../index.html), and bare URLs in angle brackets become links too: <https://example.com>.

To show a literal \*asterisk\* or \_underscore\_, put a backslash before it. HTML is shown as text, so <b>this</b> is not bold.

End a line with two spaces  
to force a line break.

## Lists

Unordered:

- First item
- Second item, with **formatting**
  - Nested item
  - Another nested item
- Third item

Ordered:

1. Collect data
2. Train the model
3. Check whether it actually worked

Ordered lists can start anywhere:

3. Third
4. Fourth

## Blockquotes

> A blockquote is good for a quotation or an aside.
>
> It can span several paragraphs and hold *formatting* or `code`.

## Code blocks

Fence code with three backticks and name the language. The label and a copy button appear automatically.

```python
import torch

def pde_residual(model, x, t):
    u = model(x, t)
    u_t = torch.autograd.grad(u.sum(), t, create_graph=True)[0]
    return u_t + u * u
```

```bash
python3 build_blog.py
python3 -m http.server 8940
```

```
A fence with no language is labelled "text".
```

## Images

Put images in `blog/images/` and reference them relative to the post. Text in quotes after the path becomes a caption:

```markdown
![Alt text describing the image](images/loss-curve.png "Training loss over 10k steps.")
```

An image on its own line becomes a figure. Here's one using an image that already exists on the site:

![Headshot](../headshot.jpg "A caption goes under the image.")

## Horizontal rule

Three dashes on their own line:

---

That's everything. Tables, footnotes and raw HTML are not supported.
