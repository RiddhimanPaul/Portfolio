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
