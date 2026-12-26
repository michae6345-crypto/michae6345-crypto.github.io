# michael tarekegn · personal site

Static site, no build step for the top-level pages. Deployed to GitHub Pages
from `main` at https://michaeltarekegn.com.

| File | Purpose |
|---|---|
| `film/` | Work-in-progress cinematic version at /film/: CRT boot terminal (`boot.js`), WebGL particle stage (`engine.js`), scroll chapters (`story.js`, `film.css`) |
| `index.html`, `home.css`, `home.js` | Home: a one-screen intro that never scrolls (`fit()` shrinks the type in small windows). Clicking the name copies the email. Links with `data-card` show a preview card on hover, links with `data-tray` open a tile menu (the matching `#tray-*` block). `data-w` is the number under each link; keep them adding up to 1 |
| `intro.js` | The load-in on the home page: rulers and guides measure the headline, colour sweeps it in, the copy comes into focus, a box is dragged over the name. `theme-init.js` hides the page first and shows it anyway if a script fails or hangs for 4 s |
| `scene.js` | The skating beaver along the bottom of the home page: palm trees at the LA end, the dome at the MIT end. Space or a tap does a kickflip, cones can be cleared or hit |
| `sketch.js` | Shared pen: every drawing in the scene and the preview cards |
| `projects.html` | Full list of research, experience, projects and honors. Canonical copy of the shared head, header and footer |
| `paper-*.html`, `project-*.html` | Detail pages |
| `resume.pdf` | Resume, linked from the nav and the home page |
| `style.css` | Styles for the inner pages (light only) |
| `site.js` | Inner pages: header hairline on scroll, resume picker |
| `theme-init.js` | Tiny synchronous script in `<head>` that applies the saved/preferred theme before first paint |
| `fonts/` | Self-hosted woff2: Trocchi (text) and JetBrains Mono (small labels). Google Sans Flex is only used by `film/` |
| `icons/` | Local copies of the org logos shown inline (UCLA, Cal State LA, Algoverse, Y Combinator) |
| `robots.txt`, `sitemap.xml` | Crawler hints. **Update `sitemap.xml` by hand** when you add or remove a top-level page |
| `home.html`, `awards.html`, `connect.html`, `essays/` (to Substack) | Redirect stubs so old shared links still resolve |

After editing CSS or JS, bump the `?v=` query on the stylesheet and script
references (and `<meta name="build">`) so browsers fetch the new copy.

## Shared head, header and footer

`projects.html` holds the canonical copies of:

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
