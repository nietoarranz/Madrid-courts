"""Build the distant map tiles from the same crop footprints used at close zooms."""
from pathlib import Path
import json
import math
import subprocess
from PIL import Image

web = Path(__file__).resolve().parent.parent
script = """
import fs from 'node:fs';
import vm from 'node:vm';
import { createRequire } from 'node:module';
import { pathToFileURL } from 'node:url';
const root = process.argv[1];
const require = createRequire(root + '/catalogo.js');
const { createPhotoFootprint } = await import(pathToFileURL(root + '/grid-src/map-footprint.js'));
const c = vm.createContext({window:{}, console, localStorage:{getItem:()=>null}});
for (const f of ['datos.js', 'atributos.js', 'ajustes-publicados.js', 'catalogo.js', 'crops.js', 'explorar.js'])
  vm.runInContext(fs.readFileSync(root + '/' + f, 'utf8'), c);
const footprint = createPhotoFootprint(require('./vendor/proj4.js'), c.window.pistasCropFrames);
process.stdout.write(JSON.stringify(c.window.pistasGalleryPhotos.map(photo => ({
  n: photo.n, corners: footprint(photo)
}))));
"""
photos = json.loads(subprocess.check_output(["node", "--input-type=module", "-e", script, str(web)]))
size = 512
output = web / "map-tiles"
previous = set(output.rglob("*.webp"))
generated = set()

def mercator(lng, lat):
    return (lng + 180) / 360, (1 - math.asinh(math.tan(math.radians(lat))) / math.pi) / 2

def thumbnail(image, corners, zoom):
    world = size * 2 ** zoom
    points = [(x * world, y * world) for x, y in corners]
    # Enlarge subpixel crops at city scale, around their geographic centers.
    # Near the individual-photo threshold, the crop is drawn at ground scale.
    min_size = {9: 5, 10: 5, 11: 5, 12: 5, 13: 4, 14: 0}[zoom]
    a, b, _, d = points
    long_edge = max(math.dist(a, b), math.dist(a, d))
    scale = max(1, min_size / long_edge)
    cx = sum(x for x, _ in points) / 4
    cy = sum(y for _, y in points) / 4
    a, b, _, d = [(cx + (x - cx) * scale, cy + (y - cy) * scale) for x, y in points]
    points = [a, b, d, (b[0] + d[0] - a[0], b[1] + d[1] - a[1])]
    left = math.floor(min(x for x, _ in points))
    top = math.floor(min(y for _, y in points))
    width = math.ceil(max(x for x, _ in points)) - left
    height = math.ceil(max(y for _, y in points)) - top

    # Pillow takes the inverse affine transform, from tile pixels to crop pixels.
    ux, uy = b[0] - a[0], b[1] - a[1]
    vx, vy = d[0] - a[0], d[1] - a[1]
    determinant = ux * vy - uy * vx
    p, q = image.width * vy / determinant, -image.width * vx / determinant
    r, s = -image.height * uy / determinant, image.height * ux / determinant
    dx, dy = left - a[0], top - a[1]
    sampling = 4
    thumb = image.transform((width * sampling, height * sampling), Image.Transform.AFFINE,
                            (p / sampling, q / sampling, p * dx + q * dy,
                             r / sampling, s / sampling, r * dx + s * dy),
                            Image.Resampling.BICUBIC)
    return thumb.resize((width, height), Image.Resampling.LANCZOS), left, top

levels = {zoom: {} for zoom in range(9, 15)}
for photo in photos:
    corners = [mercator(*point) for point in photo["corners"]]
    with Image.open(web / "mini" / (photo["n"] + ".webp")) as original:
        image = original.convert("RGBA")
    for zoom, tiles in levels.items():
        thumb, left, top = thumbnail(image, corners, zoom)
        for tx in range(left // size, (left + thumb.width - 1) // size + 1):
            for ty in range(top // size, (top + thumb.height - 1) // size + 1):
                key = (tx, ty)
                if key not in tiles:
                    tiles[key] = Image.new("RGBA", (size, size))
                tiles[key].alpha_composite(thumb, (left - tx * size, top - ty * size))

for zoom, tiles in levels.items():
    for (tx, ty), tile in tiles.items():
        folder = output / str(zoom) / str(tx)
        folder.mkdir(parents=True, exist_ok=True)
        path = folder / (str(ty) + ".webp")
        tile.save(path, "WEBP", quality=76, method=4)
        generated.add(path)
    print("Generated zoom", zoom, flush=True)

for path in previous - generated:
    path.unlink()

keys = sorted(path.relative_to(output).with_suffix("").as_posix() for path in generated)
(web / "grid-src" / "map-tile-data.js").write_text(
    "export default " + json.dumps(keys, separators=(",", ":")) + "\n"
)
