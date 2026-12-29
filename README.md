# Aizen Client website

The website is the `site` folder: plain HTML, CSS and JavaScript, with no build step. To see it, run `python3 -m http.server` in `site` and open the address it shows. The live figures do not work from a double-clicked file.

- `site/data.js`: cosmetics, player styles, songs, the menu with all its settings, HUD boxes and downloads. Edit this first when the mod changes.
- `site/index.html`: the text on the page.
- `site/script.js`: the page. `site/menu.js`: the playable menu, its HUD and the drawn world.
- `site/figure.js`, `site/shapes.js`: draw the 3D figures live. `site/models.js` holds the shapes, made from the mod's Java code with TeaVM; their textures are in `site/img/tex`. Browsers that cannot draw 3D show pictures.
- `site/img`: pictures. A cosmetic's picture has the same name as its key in `data.js`. `site/img/icons.webp` holds the mod's menu icons, ten in a row. `site/img/sky` holds six skies from the playable menu.
- `site/music`: the six songs from the mod.
- `site/_headers`: security rules for Cloudflare Pages. Only files from this site may load, so new outside scripts, fonts or pictures need a change here.
- `helper/worker.js`: the AI helper, a Cloudflare Worker named `aizen-helper`. Update its facts when the mod changes, then deploy it again.

For a new version, put the `.jar` files in `site/download` as `aizen-client-<version>-mc<minecraft>.jar`, then update `RELEASE` and `FILES` in `data.js` and the version in `index.html`.
