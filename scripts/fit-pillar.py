"""Estimate a centred viewer camera for the prem-pillar study.

The 690 × 524 photograph is external. Manual readings below use the top left
corner as zero. The solver's local z = 0 is the foot of the monolith.
"""
from math import atan, cos, degrees, radians, sin

import numpy as np
from scipy.optimize import least_squares

HEIGHT = 14 * 0.3048
CENTRE = np.array([345, 262])
OBS = np.array([
    [273, 451], [313, 491], [430, 469],   # base
    [280, 143], [318, 94], [426, 120],   # shoulders
    [372, 58],                            # crown
    [371, 148], [374, 260], [374, 386],  # reliefs
    [455, 398], [654, 429], [459, 197], [645, 145],  # outer casing
    [505, 401], [619, 409], [505, 231], [615, 214],  # aperture
])


def frame(p):
    """Eye, horizontal right, up and forward in local coordinates."""
    x, y, z, yaw, pitch, roll = p[:6]
    f = np.array([-sin(yaw) * cos(pitch), sin(pitch), -cos(yaw) * cos(pitch)])
    u = np.cross(f, [0, 1, 0])
    u /= np.linalg.norm(u)
    v = np.cross(u, f)
    axes = np.array([u * cos(roll) + v * sin(roll), v * cos(roll) - u * sin(roll), f])
    return np.array([x, y, z]), axes


def project(p, world):
    eye, axes = frame(p)
    ray = (np.asarray(world) - eye) @ axes.T
    return ray[:, :2] / ray[:, 2:3] * np.array([p[6], -p[6]]) + p[7:9]


def landmarks(p):
    a, b, r, d, i, o, h, g, shift, depth, angle = p[9:]

    def door(x, y, z):
        return [shift + x * cos(angle) + z * sin(angle),
                y, -d - x * sin(angle) + z * cos(angle)]

    return np.array([
        [-a, 0, b], [a, 0, b], [a, 0, -b],
        [-a, HEIGHT-r, b], [a, HEIGHT-r, b], [a, HEIGHT-r, -b],
        [a, HEIGHT, 0],
        [a+.07, 3.322, 0], [a+.06, 2.154, 0], [a+.056, .93, 0],
        door(-o, 0, 0), door(o, 0, 0), door(-o, g, 0), door(o, g, 0),
        door(-i, .035, -depth), door(i, .035, -depth),
        door(-i, h, -depth), door(i, h, -depth),
    ])


def residual(p):
    # The outer surfaces of the wall and post are presumed almost parallel,
    # the shaft roughly square, and the camera nearly level. The first
    # solution allows for possible post-capture vertical cropping.
    _, y, _, _, _, roll, f, ox, oy = p[:9]
    a, b, r, _, _, _, h, g, shift, depth, angle = p[9:]
    sigma = np.array([1.8, 2, 1.9, 5, 4, 3.4, 2, 5, 5, 5, 4.5, 4, 3, 3, 4, 4, 3, 3])
    errors = (project(p, landmarks(p)) - OBS) / sigma[:, None]
    vp = project(p, [[-100000, 0, 0]])[0]
    return np.r_[
        errors.ravel(), (y-1.56)/.18, (ox-345)/.35, (oy-262)/26, roll/.007,
        (a-b)/.02, (f-345)/27, (h-3.5)/.63, (g-4.35)/.68, (r-b*.79)/.077,
        shift/.036, (depth-.3)/.06, angle/.007, (vp-[168, 312])/[19, 14],
    ]


def centered(v):
    return np.r_[v[:5], 0, v[5], CENTRE]


def level_residual(v, fixed):
    sigma = np.array([2, 2, 2, 4, 3, 3, 2] + [4] * 11)
    errors = (project(centered(v), fixed) - OBS) / sigma[:, None]
    return np.r_[errors.ravel(), (v[1]-1.63)/.16]


def report(p, points):
    print("RMS (px)", np.sqrt(np.mean(np.sum((project(p, points) - OBS)**2, axis=1))))
    print("focal length (px)", p[6], "principal point", p[7:9])
    print("vertical field (degrees)", degrees(2*atan(262/p[6])))


def compare(reference, rendered):
    """Measure small, nominally corresponding patches. No output imagery."""
    from hashlib import sha256
    from pathlib import Path
    import json
    from PIL import Image

    sources = json.loads(Path("data/dating-sources.json").read_text(encoding="utf-8"))
    source = next(item for item in sources if item["id"] == "prem-pillar")
    if sha256(Path(reference).read_bytes()).hexdigest() != source["sha256"]:
        raise ValueError("Reference differs from prem-pillar")
    samples = {
        "upper relief": (338, 77, 398, 135),
        "shaft": (330, 190, 415, 226),
        "wheel": (344, 230, 404, 284),
        "lower relief": (350, 357, 400, 419),
        "foot": (324, 454, 410, 472),
        "casing": (469, 253, 490, 380),
        "timber": (571, 236, 599, 380),
        "paving": (182, 449, 246, 500),
        "post": (79, 238, 103, 292),
        "blue sky": (31, 39, 193, 119),
    }
    ref, render = [np.asarray(Image.open(p).convert("RGB"), dtype=float)
                   for p in [reference, rendered]]
    if ref.shape != (524, 690, 3) or render.shape != (1048, 1380, 3):
        raise ValueError("Expected 690 by 524 reference and double-sized render")
    print("Patch, reference luma, rendered luma, difference")
    weights = np.array([.2126, .7152, .0722])
    for label, (x, y, u, v) in samples.items():
        a = np.mean(ref[y:v, x:u] @ weights)
        b = np.mean(render[2*y:2*v, 2*x:2*u] @ weights)
        print(f"{label}, {a:.1f}, {b:.1f}, {b-a:+.1f}")


if __name__ == "__main__":
    start = [3.4, 1.6, 1.47, radians(66), radians(3), 0, 332., 345., 278.,
             .55, .58, .456, 3.37, 1.42, 2.1, 3.24, 4.31, 0, .32, 0]
    model = least_squares(residual, start).x
    fixed = landmarks(model)
    print("Initial geometry", model[9:].round(5))
    report(model, fixed)
    p = centered(least_squares(level_residual, np.r_[model[:5], model[6]], args=(fixed,)).x)
    eye, axes = frame(p)
    target = eye - eye[0] / axes[2, 0] * axes[2]
    print("Viewer camera before rounding")
    report(p, fixed)
    for name, point in [("eye", eye), ("target", target)]:
        print(name, "in the Dhyanalinga frame", point + [0, 0, 38])
    import sys
    if len(sys.argv) > 1:
        compare(sys.argv[1], sys.argv[2] if len(sys.argv) > 2 else "renders/outer-gate/pillar.jpg")
