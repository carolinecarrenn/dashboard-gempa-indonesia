"""
Ringkas katalog gempa BMKG (katalog_gempa_v2.tsv) jadi file JSON kecil untuk dashboard.

Sumber: Kaggle "Earthquakes in Indonesia" (kekavigi), DOI 10.34740/kaggle/ds/1934565
Cara pakai:
    pip install pandas
    python scripts/preprocess.py path/ke/katalog_gempa_v2.tsv
Output: data/gempa_data.js (data disimpan sebagai objek JavaScript)
"""
import json
import sys
from pathlib import Path

import pandas as pd

SRC = Path(sys.argv[1] if len(sys.argv) > 1 else "katalog_gempa_v2.tsv")
OUT = Path(__file__).resolve().parent.parent / "data" / "gempa_data.js"

# Kotak koordinat wilayah Indonesia (rekomendasi pembuat dataset).
# Catatan: kotak ini juga mencakup sebagian Filipina, Malaysia, Timor Leste, dan PNG.
LAT_MIN, LAT_MAX = -11, 6
LON_MIN, LON_MAX = 94, 142

DEPTH_BINS = [-1, 70, 300, 10_000]
DEPTH_LABELS = ["Dangkal (<70 km)", "Menengah (70–300 km)", "Dalam (>300 km)"]

MAG_BINS = [-1, 3, 4, 5, 6, 10]
MAG_LABELS = ["< 3", "3 – 3,9", "4 – 4,9", "5 – 5,9", "≥ 6"]

MAP_MIN_MAG = 5.0  # titik di peta hanya gempa M ≥ 5 biar ringan


def main():
    df = pd.read_csv(SRC, sep="\t", usecols=range(11))
    n_raw = len(df)

    df = df[df.latitude.between(LAT_MIN, LAT_MAX) & df.longitude.between(LON_MIN, LON_MAX)].copy()
    n_box = len(df)

    df["dt"] = pd.to_datetime(df["datetime"], utc=True, format="mixed")
    df["year"] = df.dt.dt.year
    df["month"] = df.dt.dt.month
    df["depth_cls"] = pd.cut(df.depth, DEPTH_BINS, labels=DEPTH_LABELS, right=False)
    df["mag_cls"] = pd.cut(df.magnitude, MAG_BINS, labels=MAG_LABELS, right=False)
    df["location"] = df.location.fillna("Tidak diketahui")

    years = sorted(df.year.unique().tolist())
    per_year = {}
    for y in years:
        d = df[df.year == y]
        mag = d.magnitude.dropna()
        biggest = d.loc[d.magnitude.idxmax()] if len(mag) else None
        per_year[str(y)] = {
            "total": int(len(d)),
            "monthly": [int((d.month == m).sum()) for m in range(1, 13)],
            "depth": [int((d.depth_cls == c).sum()) for c in DEPTH_LABELS],
            "mag": [int((d.mag_cls == c).sum()) for c in MAG_LABELS],
            "mag_unknown": int(d.magnitude.isna().sum()),
            "regions": {k: int(v) for k, v in d.location.value_counts().items()},
            "mag_sum": float(mag.sum()),
            "mag_n": int(len(mag)),
            "depth_sum": float(d.depth.sum()),
            "max_mag": round(float(biggest.magnitude), 1) if biggest is not None else None,
            "max_mag_loc": biggest.location if biggest is not None else None,
            "max_mag_date": biggest["dt"].strftime("%Y-%m-%d") if biggest is not None else None,
        }

    big = df[df.magnitude >= MAP_MIN_MAG]
    points = [
        [round(r.longitude, 2), round(r.latitude, 2), round(r.magnitude, 1), int(r.depth), int(r.year)]
        for r in big.itertuples()
    ]

    out = {
        "meta": {
            "source": "BMKG via Kaggle 'Earthquakes in Indonesia' (kekavigi), katalog_gempa_v2.tsv",
            "first_event": df.dt.min().strftime("%Y-%m-%d"),
            "last_event": df.dt.max().strftime("%Y-%m-%d"),
            "rows_raw": n_raw,
            "rows_used": n_box,
            "bbox": [LAT_MIN, LAT_MAX, LON_MIN, LON_MAX],
            "partial_years": [years[0], years[-1]],
            "depth_labels": DEPTH_LABELS,
            "mag_labels": MAG_LABELS,
            "map_min_mag": MAP_MIN_MAG,
        },
        "years": per_year,
        "points": points,  # [lon, lat, mag, depth, year]
    }
    OUT.parent.mkdir(parents=True, exist_ok=True)
    js = "// Dibuat otomatis oleh scripts/preprocess.py. Jangan diedit manual.\n"
    js += "const GEMPA_DATA = " + json.dumps(out, ensure_ascii=False, separators=(",", ":")) + ";\n"
    OUT.write_text(js, encoding="utf-8")
    print(f"{n_raw} baris -> {n_box} di wilayah Indonesia -> {OUT} ({OUT.stat().st_size/1024:.0f} KB)")


if __name__ == "__main__":
    main()
