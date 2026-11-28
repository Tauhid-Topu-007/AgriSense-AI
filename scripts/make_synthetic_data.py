"""Generate SYNTHETIC CSVs for smoke-testing the pipelines only.

The values are random with simple made-up relationships. NEVER report metrics from
these files, and never use the resulting models for real recommendations.

  python scripts/make_synthetic_data.py ml-service/data/interim/synthetic
"""
import sys
from pathlib import Path

import numpy as np
import pandas as pd

rng = np.random.default_rng(0)
out = Path(sys.argv[1] if len(sys.argv) > 1 else "synthetic")
out.mkdir(parents=True, exist_ok=True)

profiles = {  # crop: (N, P, K, ph, temp, humidity, rainfall)
    "rice": (80, 45, 40, 6.2, 25, 82, 220), "wheat": (50, 50, 30, 6.8, 18, 55, 80),
    "maize": (90, 45, 20, 6.5, 24, 65, 90), "jute": (78, 46, 40, 6.7, 25, 80, 175),
    "potato": (60, 60, 120, 5.8, 20, 70, 100),
}
rows = []
for crop, (n, p, k, ph, t, h, r) in profiles.items():
    for _ in range(120):
        rows.append(dict(N=rng.normal(n, 8), P=rng.normal(p, 6), K=rng.normal(k, 6), temperature=rng.normal(t, 2),
                         humidity=rng.normal(h, 5), ph=rng.normal(ph, 0.3), rainfall=rng.normal(r, 20), label=crop))
pd.DataFrame(rows).round(2).to_csv(out / "synthetic_crop.csv", index=False)

rows = []
districts = [f"District{i}" for i in range(1, 9)]
for crop, base in {"Aus": 2.0, "Aman": 2.6, "Boro": 3.8, "Jute": 1.9, "Potato": 17.0}.items():
    for d in districts:
        dbias = rng.normal(0, 0.2)
        for year in range(1990, 2024):
            rain = rng.normal(2000, 300)
            temp = rng.normal(26, 1)
            area = rng.uniform(1000, 90000)
            y = base * (1 + 0.012 * (year - 1990)) + dbias + 0.0002 * (rain - 2000) + rng.normal(0, 0.15)
            rows.append(dict(Crop=crop, District=d, Division="Div" + d[-1], Year=year, Area=round(area, 1),
                             Production=round(y * area, 1), Rainfall=round(rain, 1), Temperature=round(temp, 2),
                             Humidity=round(rng.normal(78, 4), 1)))
pd.DataFrame(rows).to_csv(out / "synthetic_yield.csv", index=False)
print("Wrote synthetic files to", out)
