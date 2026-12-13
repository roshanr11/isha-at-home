"""Fit two auxiliary cameras from the sculpture, then triangulate roof scale.

Run 'node scripts/test-adiyogi.mjs .cache/adiyogi-registered --registration' first.
All reference points are manual readings in pixels. No source image is loaded.
"""
import json
import sys
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

path = Path(sys.argv[1] if len(sys.argv) > 1 else '.cache/adiyogi-registered/control-points.json')
model = json.loads(path.read_text())

# Survey of the earlier visible metal lip corners and finial on revision 8aa6e37.
earlier = dict(model, leftLip=[-3.153, 2.432, 34.98], rightLip=[3.153, 2.432, 34.98],
               finial=[0, 3.218, 33])

# Each view is [eye x, eye z, aim x, aim y, vertical field of view]. All eyes
# are 1.65 m above the datum and all aim points lie in the z=0 plane.
# Keep the two original comparison cameras locked, even when residuals are large.
fixed = {
    'kovai-front': [0, 49.1, .35, 13.99, 44.41],
    'kovai-square': [-8.15, 58.5, .9, 11.3, 65.],
}
# Reference order: crest y, forehead, earring centers, upper and outer crescent
# tips, nose, hood, silhouette base left/right and approximate base y.
# Roof data use [left x, right x, lip y, finial x, finial y].
readings = {
    'kovai-front': ((870, 489),
        [15, 431, 52, 361, 188, 499, 188, 489, 22, 547, 58, 430, 116, 325, 204, 130, 726, 412],
        [294, 575, 373, 434, 345]),
    'ridge-holdout': ((1920, 1080),
        [181, 971, 264, 832, 533, 1114, 533, 1099, 177, 1215, 275, 971, 408, 760, 570, 371, 1568, 985],
        [750, 1191, 917, 971, 870]),
    'kovai-walk': ((1000, 600),
        [84, 512, 120, 455, 227, 568, 227, 560, 86, 607, 124, 511, 181, 428, 244, 284, 735, 404],
        [432, 594, 391, 511, 373]),
    'kovai-square': ((554, 554),
        [125, 273, 147, 231, 227, 312, 227, 303, 127, 336, 155, 274, 188, 213, 237, 111, 434, 351],
        [247, 393, 328.5, 310, 316]),
}
training = ('kovai-front', 'ridge-holdout', 'kovai-walk')


def project(source, view, points):
    x, z, tx, ty, fov = view
    half = np.array(readings[source][0]) / 2
    f = half[1] / np.tan(np.radians(fov / 2))
    eye = np.array([x, 1.65, z])
    forward = np.array([tx, ty, 0]) - eye
    forward /= np.linalg.norm(forward)
    right = np.cross(forward, [0, 1, 0])
    right /= np.linalg.norm(right)
    down = np.cross(forward, right)
    p = (np.array(points) - eye) @ np.stack((right, down, forward)).T
    return half + f * p[:, :2] / p[:, 2:]


def residual(source, view, crest):
    keys = ('forehead', 'leftRing', 'rightRing', 'upperMoon', 'rightMoon', 'nose', 'hood')
    center = project(source, view, [model[k] for k in keys]).ravel()
    base = project(source, view, model['base'])
    foot = [base[:, 0].min(), base[:, 0].max(), base[:, 1].mean()]
    top = project(source, view, crest)[:, 1].min()
    return np.r_[top, center, foot] - readings[source][1]


def roof(source, view, values):
    left, right, finial = project(source, view, [values[k] for k in ('leftLip', 'rightLip', 'finial')])
    return np.array([left[0], right[0], (left[1] + right[1]) / 2, *finial])


def solve(crest):
    cameras = dict(fixed)
    for key in ('ridge-holdout', 'kovai-walk'):
        def error(params):
            return residual(key, [0, *params], crest)

        result = least_squares(error, [61, -1, 14, 47], bounds=([36, -10, 0, 20], [95, 10, 28, 104]))
        cameras[key] = [0, *result.x]

    def widths(params):
        width, front_z = params
        ends = [[-width / 2, 2.432, front_z], [width / 2, 2.432, front_z]]
        errors = []
        for source in training:
            left, right = project(source, cameras[source], ends)
            (w, _), _, guide = readings[source]
            errors.append((right[0] - left[0] - (guide[1] - guide[0])) / w)
        return errors

    span, z = least_squares(widths, [9, 26], bounds=([3, 15], [16, 40])).x
    # Only the front lip is constrained. Retain the drafting depth / width.
    return cameras, dict(width=round(span, 3), lipZ=round(z, 3), centerZ=round(z - .31 * span, 3))


views, solution = solve(model['crown'])
_, sensitivity = solve([max(model['crown'], key=lambda p: p[1])])
report = {
    'units': 'Metres in the Adiyogi frame, image pixels from upper left, vertical angle in degrees',
    'fittedSources': training,
    'fixedComparison': 'kovai-square',
    'fitUsingVisibleCrest': solution,
    'variantUsingHighestVertex': sensitivity,
    'modelLipWidth': round(model['rightLip'][0] - model['leftLip'][0], 3),
    'modelCenterZ': model['finial'][2],
    'order': ['left x', 'right x', 'mean lip y', 'finial x', 'finial y'],
    'views': {},
}
for key, (size, _, guide) in readings.items():
    view = views[key]
    report['views'][key] = {
        'size': size,
        'eyeX_Z_aimX_Y_vFov': np.round(view, 4).tolist(),
        'bustComponentRms': round(np.mean(residual(key, view, model['crown']) ** 2) ** .5, 2),
        'manual': guide,
        'earlier': roof(key, view, earlier).round(1).tolist(),
        'current': roof(key, view, model).round(1).tolist(),
    }
print(json.dumps(report, indent=2))
