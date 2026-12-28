# Madrid photo gallery

The gallery uses `ThiingsGrid.tsx` from [nietoarranz/photo](https://github.com/nietoarranz/photo/blob/68915a9eb13f3494d2f00256dee02aea945e5244/lib/ThiingsGrid.tsx), at commit `68915a9eb13f3494d2f00256dee02aea945e5244`. The grid renders an extra cell around the viewport to request thumbnails ahead of a pan. `gallery.jsx` connects it to the public Madrid catalog, with shuffled and hue-sorted orders and sprite previews while thumbnails load.

The static page loads the production bundle at `../vendor/thiings-gallery.js`. To rebuild it from this directory:

```sh
npm install
npm run build
```

The generated bundle can be served with the rest of `web/` without a Node server.

## Map image levels

The unfiltered map keeps two full Madrid overview levels in memory and loads
sharper tiles around the viewport. The basemap renders beyond the visible
edges so it can request tiles ahead of a pan. The photo layer uses individual
WebP thumbnails from zoom 14.25 and loads HD images for visible courts from
zoom 17. The filtered map draws
individual thumbnails at every zoom. The loader allows eight concurrent
requests and drops viewport-specific requests as they leave the buffered view.

All tiers use the same crop footprints. The smallest overview tiles enlarge
subpixel crops around their centers so the photos are still visible. Records
without orientation data use a north-up footprint.

Run `python3 generate-map-tiles.py` from this directory to regenerate the
overview tiles and their index after crop or published catalog changes. This
requires Node.js and Python with Pillow. Then rebuild the gallery bundle and
serve `web/map-tiles/` with the rest of `web/`.
