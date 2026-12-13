"""Compare the Adiyogi study at eight frozen cameras. No reference pixels.

Run node scripts/test-adiyogi.mjs .cache/bust-study --registration, then
python3 scripts/measure-bust.py .cache/bust-study/control-points.json
The same observations informed model tuning. These are in-sample errors.
"""
import json
from pathlib import Path
import sys

import numpy as np

# High-detail vertices extracted on revision 11a554d, in metres. The cobra
# control is the highest vertex on its hood, not on the adjacent hair lock.
before = {
    "forehead": [0, 28.21782017, 6.33084059],
    "leftRing": [-5.76600003, 17.59910202, 3.41103041],
    "rightRing": [5.76600003, 17.59910202, 3.41103041],
    "upperMoon": [5.0940094, 32.77596664, 3.68099999],
    "rightMoon": [10.13222313, 28.61184502, 3.82399988],
    "nose": [0.0559456, 21.42866325, 8.90812874],
    "hood": [-8.28400898, 15.20954132, 6.90672684],
}
after = json.loads(Path(sys.argv[1]).read_text())
keys = list(before)

# Front measurements originally read in scripts/measure-adiyogi.py.
readings = {
    "kovai-front": [431, 52, 361, 188, 499, 188, 489, 22, 547, 58, 430, 116, 325, 204],
    "ridge-holdout": [971, 264, 832, 533, 1114, 533, 1099, 177, 1215, 275, 971, 408, 760, 570],
    "kovai-walk": [512, 120, 455, 227, 568, 227, 560, 86, 607, 124, 511, 181, 428, 244],
    "kovai-square": [273, 147, 231, 227, 312, 227, 303, 127, 336, 155, 274, 188, 213, 237],
}
obliques = json.loads(Path("renders/steel/registration.json").read_text())["views"]
front = json.loads(Path("research/adiyogi-registration.json").read_text())["views"]
cameras = {}
for name in ["west", "east", "sojourn", *readings]:
    data = front[name] if name in readings else obliques[name]
    x, z, tx, ty, fov = data["eyeX_Z_aimX_Y_vFov"]
    eye = [x, 1.65, z]
    if name == "sojourn":
        # Use the later registration at 18:27, 5 January 2024.
        eye, tx, ty, fov = [.4127, 2.1678, 46.0506], -.6752, 19.3822, 54.2407
    if name in readings:
        observed = np.array(readings[name]).reshape(-1, 2)
    else:
        observed = np.array([data["manual"][key] for key in keys])
    cameras[name] = data["size"], eye, [tx, ty, 0], fov, observed

# Independent photograph in data/early-sources.json. The registered camera
# is frozen here. These readings played no role in the earlier skyline fit.
cameras["adi-yellow-path"] = (
    [1280, 1707], [0, 1.65, 400.56884816547], [2.22169197397, 32.31589633199, 0],
    17.93392768305,
    np.array([[611, 899], [531, 1034], [687, 1036], [686, 821], [751, 883],
              [609, 985], [496, 1060]]),
)


def errors(points, size, eye, target, fov, observed):
    direction = np.subtract(target, eye)
    direction /= np.linalg.norm(direction)
    right = np.cross(direction, [0, 1, 0])
    right /= np.linalg.norm(right)
    frame = np.stack([right, np.cross(direction, right), direction]).T
    half = np.array(size) / 2
    q = (np.asarray([points[k] for k in keys]) - eye) @ frame
    prediction = half + q[:, :2] / q[:, 2:] * (half[1] / np.tan(np.deg2rad(fov / 2)))
    residual = prediction - observed
    return {
        "rmsPerCoordinatePx": round(float(np.sqrt(np.mean(residual ** 2))), 3),
        "residualPx": dict(zip(keys, np.round(residual, 2).tolist())),
    }


report = {}
for name, view in cameras.items():
    report[name] = {"before": errors(before, *view), "after": errors(after, *view)}
print(json.dumps(report, indent=2, allow_nan=False))
