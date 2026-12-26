"""Generate aligned court composites from local HD crops and OSM polygons.
Requires Python 3, Pillow, NumPy and Node.js. Run from any directory.
"""
from pathlib import Path
from collections import defaultdict
import json
import subprocess
import numpy as np
from PIL import Image

HERE = Path(__file__).resolve().parent
WEB = HERE.parent
plan = json.loads(subprocess.check_output(["node", str(HERE / "plan-composites.cjs")]))
groups = defaultdict(list)
for item in plan:
    groups[item["sport"]].append(item)
out = HERE / "composites"
out.mkdir(exist_ok=True)
values = np.arange(256, dtype=np.float64) / 255
linear = np.where(values <= .04045, values / 12.92, ((values + .055) / 1.055) ** 2.4)
metadata = []
for index, (sport, items) in enumerate(sorted(groups.items())):
    aspect = float(np.median([item["ratio"] for item in items]))
    size = (max(48, min(320, round(240 * aspect))), 240)
    accumulator = np.zeros((size[1], size[0], 3), dtype=np.float64)
    count = 0
    for item in items:
        path = WEB / "hd" / (item["n"] + ".webp")
        try:
            with Image.open(path) as image:
                w, h = image.size
                x0, y0, x1, y1 = item["box"]
                box = (x0*w, y0*h, x1*w, y1*h)
                target = (size[1], size[0]) if item["rotate"] else size
                crop = image.convert("RGB").resize(target, Image.Resampling.LANCZOS, box=box)
                if item["rotate"]:
                    crop = crop.transpose(Image.Transpose.ROTATE_90)
                accumulator += linear[np.asarray(crop)]
                count += 1
        except (OSError, ValueError) as error:
            print(f"Skipped {path.name}: {error}")
    if not count:
        continue
    average = accumulator / count
    srgb = np.where(average <= .0031308, average * 12.92, 1.055 * average ** (1/2.4) - .055)
    pixels = np.clip(np.round(srgb * 255), 0, 255).astype(np.uint8)
    filename = f"{index:02}.webp"
    Image.fromarray(pixels).save(out / filename, quality=90)
    metadata.append({"sport": sport, "count": count, "file": filename, "aspect": round(aspect, 3)})
    print(sport, count, flush=True)
(HERE / "composites.json").write_text(json.dumps(metadata, ensure_ascii=False, indent=2))
