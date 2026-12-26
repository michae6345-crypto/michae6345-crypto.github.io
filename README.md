# michael tarekegn · personal site

Static site, no build step for the top-level pages. Deployed to GitHub Pages
from `main` at https://michaeltarekegn.com.

| File | Purpose |
|---|---|
| `film/` | Work-in-progress cinematic version at /film/: CRT boot terminal (`boot.js`), WebGL particle stage (`engine.js`), scroll chapters (`story.js`, `film.css`) |
| `index.html` | Home: hero, Now (updates), about, collapsible timeline and awards, selected research, projects. Also the canonical copy of the shared head, header and footer (see below) |
| `projects.html` | Full list of research, experience and projects |
| `paper-*.html`, `project-*.html` | Detail pages |
| `resume.pdf` | Resume, linked from the nav and the home page |
| `style.css` | All styles, light and dark themes, `@font-face` for the self-hosted fonts |
| `site.js` | Theme toggle, animated folds, "Now" list folding, header hairline on scroll |
| `theme-init.js` | Tiny synchronous script in `<head>` that applies the saved/preferred theme before first paint |
| `fonts/` | Self-hosted woff2 (latin subset): Google Sans Flex at 400/500/600 (the one sans, used everywhere) and JetBrains Mono (variable; only link chips and code) |
| `icons/` | Local copies of the org logos shown inline (UCLA, Cal State LA, Algoverse, Y Combinator) |
| `robots.txt`, `sitemap.xml` | Crawler hints. **Update `sitemap.xml` by hand** when you add or remove a top-level page |
| `home.html`, `awards.html`, `connect.html`, `essays/` (to Substack) | Redirect stubs so old shared links still resolve |

After editing CSS or JS, bump the `?v=` query on the `style.css`, `site.js` and
`theme-init.js` references (and `<meta name="build">`) so browsers fetch the new copy.

## Adding an update to "Now"

In `index.html`, copy an `<li>` in the `ol.updates` list and paste it at the top.
Only the newest five show; `site.js` folds the rest behind a "Show older" button.

## Shared head, header and footer

`index.html` holds the canonical copies of:

- everything between `<!-- shared-head:start -->` and `<!-- shared-head:end -->`
- `<header class="site-header wrap">…</header>`
- `<footer class="site-footer wrap">…</footer>`

Keep hrefs in those blocks relative (`projects.html`), never root-relative.
The other top-level pages carry the same blocks; update them together.

## Security and privacy

- **No third-party requests.** Fonts and logos are self-hosted; there are no
  analytics, embeds, or external images. Visitors' IPs only reach GitHub Pages.
- **Content-Security-Policy** lives in a `<meta http-equiv>` tag in each page's
  head (GitHub Pages can't set headers): `default-src 'self'`, no inline scripts
  or styles, `img-src 'self' data:`, `object-src 'none'`, `base-uri 'none'`,
  `form-action 'none'`. That means: no `<script>` blocks, no `onclick=`-style
  handlers, no `style=""` attributes or `<style>` blocks, no external images.
  Put styles in `style.css` and scripts in `.js` files.
- A meta CSP can't set `frame-ancestors`, so clickjacking protection would need
  real headers (e.g. a CDN in front of Pages).
- `Referrer-Policy: strict-origin-when-cross-origin` via `<meta name="referrer">`;
  every `target="_blank"` link has `rel="noopener noreferrer"`.

## Local preview

    python3 -m http.server 8940
