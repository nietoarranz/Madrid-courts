# Pistas Madrid

A static atlas of Madrid sports courts, with a searchable archive, maps and statistics.

## Development

Install Node.js and run `npm install`. Serve the site locally with `python3 -m http.server 8000 --directory web`, then open http://localhost:8000. The archive, explorer, map, statistics and editor are separate HTML pages.

Run `npm test` for the data and localisation tests. Run `npm run build` to assemble the static site in `dist/`.

## GitHub Pages

Run `npm run deploy` to build and publish `dist/` to the `gh-pages` branch. In the repository's Pages settings, select that branch and its root directory. The site uses relative URLs and works under the repository name.

The map uses a public Mapbox token in `web/mapbox-config.js`. Restrict the token to the intended website origins in Mapbox settings. The editor stores changes in the browser's local storage.

## Assets and sources

The site includes the images and browser data required for deployment. Original JPEGs and large working datasets remain outside version control. The map's north-up image overlays use WebP conversions of the original JPEGs. Source credits and methodology are in `web/atlas-data/README.md` and on the site.

The gallery bundle is checked in under `web/vendor/`. Its source and rebuild instructions are in `web/grid-src/README.md`.
