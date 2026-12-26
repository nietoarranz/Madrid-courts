# Madrid Courts

A static atlas of Madrid sports courts, with a searchable archive, maps and statistics.

## Development

Install Node.js and run `npm install`. Set `MAPBOX_PUBLIC_TOKEN` in `.env.local` for the map, then run `npm run build` and serve with `python3 -m http.server 8000 --directory dist`, then open http://localhost:8000. The archive, explorer, map, statistics and editor are separate HTML pages.

Run `npm test` for the data and localisation tests. Run `npm run build` to assemble the static site in `dist/`.

The home page plays the silent launch film once per browser, using the
`madrid-courts:intro-seen:v1` local-storage key. Visitors can skip it or press
Escape. Reduced-motion preferences, direct court links and playback failures
open the atlas immediately. Remove the key in browser developer tools to
test a first visit again.

The web video is `web/intro/madrid-courts.mp4`. Replace it with a web-encoded
export of the motion project when updating the film. Increment the key version
in `web/intro.js` if returning visitors should see the new film once.

## GitHub Pages

Run `npm run deploy` to trigger the GitHub Actions deployment from the remote `main` branch. Push your changes first. Pages must be configured to use GitHub Actions. The workflow reads the `MAPBOX_PUBLIC_TOKEN` repository secret and embeds the public token in the generated site.

Restrict the public Mapbox token to the intended website origins in Mapbox settings. The editor stores changes in the browser's local storage.

## Custom domain

GitHub Pages is configured for `madridcourts.nietoarranz.com`. Create a DNS CNAME for `madridcourts` pointing to `nietoarranz.github.io`. Once DNS resolves, enable HTTPS enforcement in the repository’s Pages settings.

## Assets and sources

The site includes the images and browser data required for deployment. Original JPEGs and large working datasets remain outside version control. The map's north-up image overlays use WebP conversions of the original JPEGs. Source credits and methodology are in `web/atlas-data/README.md` and on the site.

The gallery bundle is checked in under `web/vendor/`. Its source and rebuild instructions are in `web/grid-src/README.md`.
