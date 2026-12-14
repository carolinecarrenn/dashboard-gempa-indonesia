"""
Buat garis pantai (daratan) untuk latar peta sebaran gempa.

Sumber: Natural Earth 1:50m Land (public domain)
https://github.com/nvkelso/natural-earth-vector/blob/master/geojson/ne_50m_land.geojson
Cara pakai:
    pip install shapely
    python scripts/basemap.py path/ke/ne_50m_land.geojson
Output: data/peta_daratan.js
"""
import json
import sys
from pathlib import Path

from shapely.geometry import box, shape
from shapely.ops import unary_union

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else "ne_50m_land.geojson")
OUT = Path(__file__).resolve().parent.parent / "data" / "peta_daratan.js"
BBOX = box(94, -11, 142, 6)  # bujur 94–142, lintang -11–6 (sama dengan filter data gempa)

geo = json.loads(SRC.read_text(encoding="utf-8"))
parts = [shape(f["geometry"]).intersection(BBOX) for f in geo["features"]]
land = unary_union([p for p in parts if not p.is_empty]).simplify(0.04)

rings = []
for poly in getattr(land, "geoms", [land]):
    if poly.area < 0.01:  # buang pulau yang sangat kecil
        continue
    rings.append([[round(x, 2), round(y, 2)] for x, y in poly.exterior.coords])

js = "// Dibuat otomatis oleh scripts/basemap.py dari Natural Earth 1:50m Land (public domain).\n"
js += "const DARATAN = " + json.dumps(rings, separators=(",", ":")) + ";\n"
OUT.write_text(js, encoding="utf-8")
print(f"{len(rings)} pulau -> {OUT} ({OUT.stat().st_size/1024:.0f} KB)")
