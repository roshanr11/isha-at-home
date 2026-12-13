"""Aggregate published labels in broad viewing sectors. No masks or pixels
are exported or used by the renderer. Verify via check-survey.py --fetch."""

from pathlib import Path
import sys

from PIL import Image
import numpy as np

root = Path(sys.argv[1]) if len(sys.argv) > 1 else Path(".cache/survey")
zones = {
    "Western margin": (-350, -330, -80, 330),
    "Western slope": (-1500, -500, -350, 500),
    "North margin": (200, -1600, 900, -800),
    "North valley": (0, -3400, 1000, -1800),
    "North slope": (0, -7000, 1000, -3400),
    "Western ridge": (-3800, -500, -1500, 500),
    "East approach": (800, 200, 1000, 650),
}
counts = {k: [] for k in zones}
for year in range(2019, 2027):
    with Image.open(root / f"survey-lulc-Coimbatore_LCO_LULC_50_{year}.tif") as im:
        assert im.size == (1878, 2646) and 4326 in im.tag_v2[34735]
        top = np.array(im.tag_v2[33922][3:5])
        step = np.array(im.tag_v2[33550][:2]) * [1, -1]
        xs = (top[0] + (np.arange(im.width) + 0.5) * step[0] - 76.7351) * 109295.73
        zs = (top[1] + (np.arange(im.height) + 0.5) * step[1] - 10.9778) * -110614.55
        for label, (x, z, u, v) in zones.items():
            x0, x1 = np.searchsorted(xs, [x, u])
            z0, z1 = np.searchsorted(zs, [z, v])
            cells = np.asarray(im.crop((x0, z0, x1, z1)))
            counts[label].append(
                np.bincount(np.where((cells >= 1) & (cells <= 6), cells, 0).ravel(), minlength=7)
            )
print("Pooled centers across 2019–26, no-data/water/tree/crop/built/barren/shrub-grass")
for label, tally in counts.items():
    n = np.sum(tally, 0)
    print(
        label,
        str(zones[label]),
        n,
        "valid",
        n[1:].sum(),
        "tree (valid cells) %",
        round(100 * n[2] / n[1:].sum(), 1),
    )
