# Riddhiman Paul — Portfolio

Hand-coded port of the Framer "Portfoliov2" home screen, extended to three pages.
Plain HTML + CSS + a small vanilla JS file. No build step, no dependencies.

```
index.html              Home        — intro (left) + case studies (right)
about/index.html        About       — CV, education, toolkit, artworks, albums
experiments/index.html  Experiments — UI work, past projects, vibe-coded builds (filterable)
assets/css/style.css    All styles. Colours/type live in :root at the top.
assets/js/main.js       Text reveal, cursor label, scroll-spy, filters
assets/img/             Images (webp)
```

## Preview locally

```bash
python3 -m http.server 8000
```
Then open http://localhost:8000

## Placeholders to replace (search for these)

- `REPLACE-ME` — your LinkedIn URL (in all three pages)
- `YYYY` — dates in the CV, artwork captions and experiment cards
- `href="#"` — case-study links on Home and experiment card links
- Education rows in `about/index.html`
- Album IDs in `about/index.html` (Spotify → Share → Copy link → the ID after `/album/`)
- Artwork / experiment images: put an `<img>` inside the `.ph` tile; it fills it automatically
- CV PDF: drop it at `assets/Riddhiman-Paul-CV.pdf` and uncomment the link in `about/index.html`

## Deploy

Any static host works: drag the folder onto Netlify Drop, import the repo on Vercel,
or enable GitHub Pages (root of `main`).

## Cache busting
`/assets` is cached by browsers, so pages link `style.css?v=…` and `main.js?v=…`.
After editing either file, refresh the stamps:

    c=$(sha1sum assets/css/style.css | cut -c1-8); j=$(sha1sum assets/js/main.js | cut -c1-8)
    for f in index.html */index.html work/*/index.html; do sed -i -E "s#(style\.css)(\?v=[0-9a-f]+)?\"#\1?v=$c\"#; s#(main\.js)(\?v=[0-9a-f]+)?\"#\1?v=$j\"#" "$f"; done
