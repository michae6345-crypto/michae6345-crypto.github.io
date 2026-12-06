# Blog

Posts are Markdown files in `blog/posts/`. The HTML is generated; don't edit
`blog/*.html` or `blog/feed.xml` by hand.

## Add a post

1. Create `blog/posts/my-post.md` (the file name becomes the URL: `blog/my-post.html`):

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

   `title` and `date` are required. Without `cover`, the post gets a generative cover.
   Put images in `blog/images/` and use paths like `images/plot.png`.
   Add `draft: true` to keep a post unpublished.

2. Run `python3 build_blog.py` from the repo root (Python 3, no installs).
3. Commit `blog/` and push.

`blog/posts/markdown-cheatsheet.md` (a draft) shows every supported feature.
To preview drafts locally, run `python3 build_blog.py --drafts`, then run
`python3 build_blog.py` again before committing so draft pages are removed.
