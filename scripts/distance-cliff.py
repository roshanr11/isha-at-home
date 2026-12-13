"""Check the undated long approach to Adiyogi. See research/landscape-distance.md.
Manual readings on adi-yellow-path at 1280 by 1707. The photo is external.
The upper-left corner is (0, 0). Angles use the YXZ camera convention.
No terrain edits, crop, roll or lens distortion are fitted.
"""

from base64 import b64decode
from pathlib import Path
import runpy
import struct

import numpy as np
from scipy.optimize import least_squares

source = Path(__file__).parents[1]
silhouette = runpy.run_path(str(source / "scripts/check-motion-terrain.py"))["silhouette"]
data = b64decode((source / "src/terrain.b64").read_bytes())
n, t = struct.unpack("<II", data[:8])
xyz = np.frombuffer(data, dtype="<i2", offset=8, count=5 * n).reshape(-1, 5)[:, :3] * [1, 0.1, 1]
tri = np.frombuffer(data, dtype="<u2", offset=8 + 10 * n).reshape(-1, 3)
# Exclude faces wholly outside the provisional viewing cone.
all_faces = tri
assert all_faces.size == t
tri = tri[((xyz[tri, 2] < -1200) & (np.abs(xyz[tri, 0] - 585.5) < 3500)).any(axis=1)]
# pixel x = left to right. elevation samples along apparent ridge
u = np.arange(0, 1280, 50)
v = np.array(
    [
        660,
        666,
        669,
        673,
        677,
        684,
        690,
        690,
        692,
        692,
        693,
        693,
        693,
        692,
        685,
        685,
        686,
        685,
        686,
        687,
        689,
        689,
        686,
        684,
        682,
        684,
    ]
)
assert len(u) == len(v)


def lens(f, dx=0, cx=640, cy=853.5):
    # Assume level road, y=1.65m, bust top 34.14m over foot.
    # Stair foot and crown read to approximate row 1290, 829 respectively.
    d = f * 34.14 / (1290 - 829)
    pitch = np.arctan2(1290 - cy, f) - np.arctan2(1.65, d)
    yaw = np.arctan2(610 - cx, f) + np.arctan2(dx, d)
    return dict(
        width=1280,
        height=1707,
        pose=[585.5 + dx, 1.65, 599.5 + d, pitch, yaw, np.degrees(2 * np.arctan(cy / f))],
    )


def score(p, idx=slice(None)):
    return silhouette(xyz, tri, lens(*p), 1)[u[idx]] - v[idx]


cameras = []
for paired in [False, True]:
    p = least_squares(
        lambda p: score(p, slice(None, None, 2)),
        [3200.0, 0.0] if paired else [3200.0],
        bounds=([1000.0, -12.0], [5800.0, 12.0]) if paired else (1000.0, 5800.0),
        max_nfev=12,
        diff_step=0.002,
    ).x
    cameras.append(("Free lateral position" if paired else "Axial fit", lens(*p), p[0]))

# The paving in the near field supplies an independent estimate of the eye.
# Hold focal length, distance south and horizontal aim fixed. Check both a
# fixed vertical aim and an exactly fixed pitch, which differ slightly.
_, axial, f = cameras[0]
x, y, z, pitch, yaw, vfov = axial["pose"]
dz0 = z - 599.5
aim_x = x - dz0 * np.tan(yaw)
aim_y = y + dz0 * np.tan(pitch) / np.cos(yaw)
for shift in [579.8, 581.3]:
    yaw = np.arctan2(shift - aim_x, dz0)
    for label, angle in [
        ("fixed pitch", pitch),
        ("fixed aim", np.arctan2(aim_y - y, np.hypot(shift - aim_x, dz0))),
    ]:
        test = {**axial, "pose": [shift, y, z, angle, yaw, vfov]}
        cameras.append((f"Promenade x={shift}, {label}", test, f))

for label, cam, f in cameras:
    # The fast fitting window must give the same skyline as the whole surface.
    full = silhouette(xyz, all_faces, cam, 1)
    residual = silhouette(xyz, tri, cam, 1)[u] - v
    np.testing.assert_allclose(residual, full[u] - v, atol=0.00001)
    print(label)
    print("Focal length, px", round(float(f), 5))
    print("World pose", np.array(cam["pose"]).round(11))
    print("Vertical residuals, px", residual.round(1))
    for name, errors in [
        ("All", residual),
        ("Fitted subset", residual[::2]),
        ("Withheld", residual[1::2]),
    ]:
        print(
            name,
            len(errors),
            "mean and max absolute error, px",
            np.round([abs(errors).mean(), abs(errors).max()], 3),
        )
    x, y, z, pitch, yaw, vfov = cam["pose"]
    dz0 = z - 599.5
    local = [x - 585.5, y, dz0]
    aim = [local[0] - dz0 * np.tan(yaw), y + dz0 * np.tan(pitch) / np.cos(yaw), 0]
    print("Adiyogi local eye", np.round(local, 10), "aim", np.round(aim, 10))
    if label.startswith("Promenade") and label != "Promenade x=579.8, fixed aim":
        continue
    dx, dy, dz = (xyz - [x, y, z]).T
    fr = -dx * np.sin(yaw) - dz * np.cos(yaw)
    d = fr * np.cos(pitch) + dy * np.sin(pitch)
    px = 640 + f * (dx * np.cos(yaw) - dz * np.sin(yaw)) / d
    py = 853.5 - f * (dy * np.cos(pitch) - fr * np.sin(pitch)) / d
    # Resolve visibility before testing inclination. A second, hidden ridge
    # projects into this patch and biases a direct count of terrain vertices.
    U, V = np.meshgrid(np.arange(2, 1279, 4), np.arange(723, 931, 4))
    rng = np.full(U.shape, np.inf)
    normal = np.zeros(U.shape + (2,))
    tilts = np.frombuffer(data, dtype="i1", count=10 * n, offset=8).reshape(-1, 10)[:, 6:8] / 64
    ok = (
        (d[tri].min(1) > 0)
        & (px[tri].min(1) < 1280)
        & (px[tri].max(1) > 0)
        & (py[tri].min(1) < 932)
        & (py[tri].max(1) > 722)
    )
    for face in tri[ok]:
        a, b, c = px[face]
        e, g, h = py[face]
        det = (a - c) * (g - h) + (b - c) * (h - e)
        if abs(det) < 1e-9:
            continue
        i = ((U - c) * (g - h) + (V - h) * (c - b)) / det
        j = ((U - c) * (h - e) + (V - h) * (a - c)) / det
        k = 1 - i - j
        hit = (i >= 0) & (j >= 0) & (k >= 0)
        if not hit.any():
            continue
        w = np.stack([i[hit], j[hit], k[hit]], 1) / d[face]
        dist = 1 / w.sum(1)
        closer = dist < rng[hit]
        selected = np.where(hit)
        target = tuple(q[closer] for q in selected)
        rng[target] = dist[closer]
        normal[target] = w[closer] @ tilts[face] * dist[closer, None]
    angles = np.degrees(np.arctan(np.linalg.norm(normal, axis=-1)))

    def sample(name, x0, x1, y0, y1):
        m = (U >= x0) & (U <= x1) & (V >= y0) & (V <= y1) & np.isfinite(rng)
        print(
            name,
            m.sum(),
            "samples, depth (m) and slope (degrees) p10/50/90",
            np.percentile(rng[m], [10, 50, 90]).round(1),
            np.percentile(angles[m], [10, 50, 90]).round(1),
        )

    sample("apparent pale patch", 425, 591, 724, 775)
    sample("same band left", 20, 400, 724, 775)
    sample("same band right", 620, 1260, 724, 775)
    sample("lower slope", 425, 591, 790, 920)
