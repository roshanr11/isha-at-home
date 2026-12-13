"""Compare two interpretations of spanda-bays-photo, with no source pixels.

Run in a Python environment with NumPy and SciPy. The same hand-picked points
are used for fitting and reporting. Nothing here determines ground scale,
absolute bearing, the garden's location or a date.
"""

from math import cos, radians, sin, tan

import numpy as np
from scipy.optimize import least_squares


# Ground contact, then underside of cap. Origin top left at 1000 × 600.
# Partially hidden tall posts 5 and 6 (zero based) carry less weight in the fit.
observations = np.array([
    [[131, 493], [138, 232]],
    [[311, 500], [316, 229]],
    [[245, 490], [249, 246]],
    [[436, 490], [435, 199]],
    [[509, 485], [510, 216]],
    [[719, 498], [719, 201]],
    [[756, 489], [751, 217]],
    [[688, 511], [687, 214]],
    [[921, 516], [921, 207]],
    [[952, 495], [950, 229]],
])


def landmarks(p):
    span, width, front, back, rise, outer_z = p[7:13]
    half = span / 2
    inner = half + (p[13] if len(p) == 14 else 0)
    outer = inner + width
    plan = [
        (-outer, front), (-inner, front), (-outer, outer_z),
        (-half, 0), (-half, -back), (half, 0), (half, -back),
        (inner, front), (outer, front), (outer, outer_z),
    ]
    # Fix the height gauge to the profile used in the earlier two-post study.
    return np.array([
        [[x, .268, z], [x, .268 + (3.323 if 3 <= j <= 6 else rise), z]]
        for j, (x, z) in enumerate(plan)
    ])


def project(p):
    x, y, z, tx, ty, fov, roll = p[:7]
    eye = np.array([x, y, z])
    look = np.array([tx, ty, 0]) - eye
    look /= np.linalg.norm(look)
    right = np.cross(look, [0, 1, 0])
    right /= np.linalg.norm(right)
    up = np.cross(right, look)
    frame = np.stack([
        cos(roll) * right + sin(roll) * up,
        sin(roll) * right - cos(roll) * up,
        look,
    ]).T
    q = (landmarks(p) - eye) @ frame
    return [500, 300] + q[..., :2] / q[..., 2:] * 300 / tan(radians(fov / 2))


def objective(p):
    delta = project(p) - observations
    delta[[5, 6]] *= .53
    # Weak priors for aim, eye height, rear post alignment and roll.
    return np.r_[delta.ravel(), p[3] / .5, (p[1] - 1.64) / .07, p[12] / .05, p[6] / .008]


def rms(p):
    return np.sqrt(np.mean((project(p) - observations) ** 2))


def solve(offset):
    seed = [4., 1.6, 16., .46, 1.87, 24., 0, 3.6, 2.4, 2.7, 2.7, 2.85, 0., .21]
    low = [-18., .8, 5., -2.3, .81, 9., -.1, 2., 1.6, 1., 1., 2.5, -1., .01]
    high = [18., 2.36, 48., 2.3, 3.1, 72., .1, 5., 4., 4., 4., 3.24, 1., 1.2]
    n = 14 if offset else 13
    fit = least_squares(objective, seed[:n], bounds=(low[:n], high[:n]))
    assert fit.success
    print('Offset' if offset else 'Aligned', np.round(fit.x, 5))
    print('RMS per scalar coordinate (px)', round(rms(fit.x), 3))
    return rms(fit.x)


if __name__ == '__main__':
    baseline = solve(False)
    revised = solve(True)
    live = [6.3283, 1.3811, 19.2606, -.8535, 2.4329, 18.8137, .00272,
            3.246, 2.16, 2.432, 2.352, 2.829, -.087, .356]
    delta = project(live) - observations
    print('Rounded pose and geometry (px)', round(rms(live), 3))
    print('Largest landmark deviation (px)', round(np.linalg.norm(delta, axis=2).max(), 3))
    assert revised < baseline and rms(live) < 4
