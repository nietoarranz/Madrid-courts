# Madrid photo gallery

The gallery uses `ThiingsGrid.tsx` from [nietoarranz/photo](https://github.com/nietoarranz/photo/blob/68915a9eb13f3494d2f00256dee02aea945e5244/lib/ThiingsGrid.tsx), at commit `68915a9eb13f3494d2f00256dee02aea945e5244`. The component is copied unchanged. `gallery.jsx` connects it to the public Madrid catalog, with shuffled and hue-sorted orders.

The static page loads the production bundle at `../vendor/thiings-gallery.js`. To rebuild it from this directory:

```sh
npm install
npm run build
```

The generated bundle can be served with the rest of `web/` without a Node server.

## Map image levels

Below zoom 14.25, the map requests only the overview tiles near the viewport.
It uses the individual WebP thumbnails from zoom 14.25 and loads HD images for
visible courts from zoom 17. Thumbnails can display while HD images load. The
loader allows eight concurrent requests and drops requests as they leave the
relevant viewport.

All tiers use the same crop footprints. The smallest overview tiles enlarge
subpixel crops around their centers so the photos are still visible. Records
without orientation data use a north-up footprint.

Run `python3 generate-map-tiles.py` from this directory to regenerate the
overview tiles and their index after crop or published catalog changes. This
requires Node.js and Python with Pillow. Then rebuild the gallery bundle and
serve `web/map-tiles/` with the rest of `web/`.
