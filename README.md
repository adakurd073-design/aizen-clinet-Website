# Aizen Client website

The website is the `site` folder: plain HTML, CSS and JavaScript, with no build step.
Open `site/index.html` in a browser to see it. A push to `main` publishes it to GitHub Pages.

- `site/data.js`: cosmetics, outfits, menu tabs and HUD boxes. Edit this first when the mod changes.
- `site/index.html`: the text on the page.
- `site/img`: pictures. A cosmetic's picture has the same name as its key in `data.js`.

For a new version, replace the `.jar` in `site`, then update its name, size, version and SHA-256 in `index.html`.
