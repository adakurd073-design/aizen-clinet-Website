# Aizen Client website

The website is the `site` folder: plain HTML, CSS and JavaScript, with no build step.
Open `site/index.html` in a browser to see it. A push to `main` publishes it to GitHub Pages.

- `site/data.js`: cosmetics, outfits, menu tabs and HUD boxes. Edit this first when the mod changes.
- `site/index.html`: the text on the page.
- `site/_headers`: security rules for Cloudflare Pages. Only files from this site may load, so new outside scripts, fonts or pictures need a change here.
- `helper/worker.js`: the AI helper, a Cloudflare Worker named `aizen-helper`. Update its facts when the mod changes, then deploy it again.
- `site/figure.js`, `site/shapes.js`: draw the turning outfit live. `site/models.js` holds the shapes, made from the mod's Java code with TeaVM; their textures are in `site/img/tex`. `site/img/set-*.webp` is for browsers without a graphics card.
- `site/img`: pictures. A cosmetic's picture has the same name as its key in `data.js`.

For a new version, put the `.jar` files in `site/download` as `aizen-client-<version>-mc<minecraft>.jar`, then update `RELEASE` and `FILES` in `data.js` and the version in `index.html`.
