# michael tarekegn · personal site

Static site, no build step for the top-level pages. Deployed to GitHub Pages
from `main` at https://michaeltarekegn.com.

| File | Purpose |
|---|---|
| `film/` | Work-in-progress cinematic version at /film/: CRT boot terminal (`boot.js`), WebGL particle stage (`engine.js`), scroll chapters (`story.js`, `film.css`) |
| `index.html`, `home.css`, `home.js` | Home: a one-screen intro that never scrolls (`fit()` shrinks the type in small windows). Clicking the name copies the email. Links with `data-card` show a preview card on hover, links with `data-tray` open a tile menu (the matching `#tray-*` block). |
| `intro.js` | The load-in on the home page: rulers and guides measure the headline, colour sweeps it in, the copy comes into focus, a box is dragged over the name. `theme-init.js` hides the page first and shows it anyway if a script fails or hangs for 4 s |
| `scene.js` | The crew crossing a grassy valley along the bottom of every page (`CAST` says who is riding; on phones the hills are still pictures the GPU slides, and only the riders are redrawn): beaver (skateboard), fox (on foot), bear (Segway), elephant (chopper). Each animal, the hills (`ground`) and the far valley live in `crew/` as a painted `.webp` and a `.js` that moves it. Tap one for its trick, space for all four. The elephant's is a turbo with a random fire: red, blue or, rarely, purple (`TURBO`). `crew` holds spacing and jump sizes |
| `sketch.js` | Shared pen: every drawing in the scene and the preview cards |
| `projects.html` | Everything: papers, work, projects, awards. Canonical copy of the shared head and header |
| `paper-*.html`, `project-*.html` | Detail pages. `data-art` names the drawing in `sketch.js` that draws itself under the title |
| `resume.pdf` | Resume, linked from the nav and the home page |
| `style.css`, `page.js` | Every page except home: the short load-in, inky lettering, self-drawing sketches, headings ruled on scroll, box around the hovered row |
| `theme-init.js` | Tiny synchronous script in `<head>` that hides the page for the load-in, with a fallback that shows it |
| `fonts/` | Self-hosted woff2: Besley Ink (text; Besley under the OFL with its edges roughened) and JetBrains Mono (small labels). Google Sans Flex is only used by `film/` |
| `icons/` | Local copies of the org logos shown inline (UCLA, Cal State LA, Algoverse, Y Combinator) |
| `robots.txt`, `sitemap.xml` | Crawler hints. **Update `sitemap.xml` by hand** when you add or remove a top-level page |
| `home.html`, `awards.html`, `connect.html`, `essays/` (to Substack) | Redirect stubs so old shared links still resolve |

After editing CSS or JS, bump the `?v=` query on the stylesheet and script
references (and `<meta name="build">`) so browsers fetch the new copy.

## Shared head and header

`projects.html` holds the canonical copies of:

- everything between `<!-- shared-head:start -->` and `<!-- shared-head:end -->`
- `<header class="top wrap">…</header>` (detail pages also link to `projects.html`)
- the `#ink` and `#rough` filters at the top of `<body>`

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
