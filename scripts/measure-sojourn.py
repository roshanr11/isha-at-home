"""Fit January 2024 cameras, then compare the two sculptures at the same poses.

Read manual landmark coordinates from the previous study. No image data.
Provide a revised set of vertices from test-adiyogi.mjs --registration.
"""
import json
from pathlib import Path
import sys

import numpy as np
from scipy.optimize import least_squares

study = Path('renders/steel')
reference = json.loads((study / 'registration.json').read_text())['views']
before = json.loads((study / 'after-control-points.json').read_text())
after = json.loads(Path(sys.argv[1]).read_text())
source = reference['sojourn']
roof = ('finial', 'leftLip', 'rightLip')
keys = ['forehead', 'leftRing', 'rightRing', 'upperMoon', 'rightMoon', 'nose', 'hood', *roof]

# Eye XYZ and aim XY in m, vertical field in degrees, principal point shift in
# pixels relative to the frame center, uniform scale of roof plan, change of
# center in m toward the camera. The last four vary only for sensitivity tests.
default = np.array([0., 1.65, 65.336, -.665, 19.472, 38.88, 0, 0, 1, 0])
lower = np.array([-4., .45, 35, -12, 8, 28, -330, -330, .85, -6.])
upper = np.array([4., 4, 92, 12, 29, 80, 330, 330, 1.6, 6.])


def project(pose, model, view):
    x, y, z, tx, ty, fov, cx, cy, width, offset = pose
    center = np.array(reference[view]['size']) / 2
    forward = np.array([tx-x, ty-y, -z])
    forward /= np.linalg.norm(forward)
    right = np.cross(forward, [0, 1, 0])
    right /= np.linalg.norm(right)
    rotation = np.stack([right, np.cross(forward, right), forward]).T

    def lens(p):
        q = (np.asarray(p) - [x, y, z]) @ rotation
        return center + [cx, cy] + q[:, :2] / q[:, 2:] * (center[1] / np.tan(np.radians(fov / 2)))

    points = np.array([model[k] for k in keys])
    points[-3:, 2] += offset
    points[-2:, 0] *= width
    points[-2:, 2] += 3.01 * (width - 1)
    # The oblique outer corners are taken to be the rear corners, as in
    # the prior study. The exact dimensions of the roof remain uncertain.
    if view != 'sojourn':
        points[-2:, 2] -= 6 * width
    out = dict(zip(keys, lens(points)))
    base = lens(model['base'])
    out['foot'] = base[base[:, 0].argmin() if view == 'west' else base[:, 0].argmax()]
    top = lens(model['crown'])
    out['crest'] = top[top[:, 1].argmin()]
    return out


def residual(pose, model=before, view='sojourn', exclude=()):
    out = project(pose, model, view)
    manual = reference[view]['manual']
    return np.array([out[k][j]-u for k, v in manual.items() if k not in exclude
                     for j, u in enumerate(v) if u is not None])


def solve(active, exclude=()):
    active = np.asarray(active)

    def full(p):
        params = default.copy()
        params[active] = p
        return params

    solution = least_squares(lambda p: residual(full(p), exclude=exclude), default[active],
                             bounds=(lower[active], upper[active]), ftol=1e-10)
    return full(solution.x)


def stats(pose, model=before, view='sojourn'):
    points = project(pose, model, view)

    def rms(exclude):
        return round(float(np.mean(residual(pose, model, view, exclude)**2)**.5), 2)
    return {
        'bustRmsPx': rms(roof),
        'frameRmsPx': rms(()),
        'roofFrontSpanPx': round(float(points['rightLip'][0] - points['leftLip'][0]), 2)
        if view == 'sojourn' else None,
        'projected': {k: np.round(v, 2).tolist() for k, v in points.items()
                      if k in reference[view]['manual']},
    }


def describe(p):
    return {
        'pose': np.round(p, 5).tolist(),
        'equivalentMm': round(float(12 / np.tan(np.radians(p[5] / 2))), 2),
        'spanM': round(float((before['rightLip'][0] - before['leftLip'][0]) * p[8]), 2),
        'centerZM': round(float(25 + p[9]), 2),
        **{k: v for k, v in stats(p).items() if k != 'projected'},
    }


poses = {
    'earlierNominal': default,
    'nominalBustOnly': solve([0, 1, 2, 3, 4], roof),
    'nominalAll': solve([0, 1, 2, 3, 4]),
    'nominalShifted': solve([0, 1, 2, 3, 4, 6, 7]),
    'nominalScaledPavilion': solve([0, 1, 2, 3, 4, 8, 9]),
    'freeFieldAt165': solve([0, 2, 3, 4, 5]),
    'freeField': solve(range(6)),
    'freeFieldShifted': solve(range(8)),
}
comparison = {}
for view in ['sojourn', 'east', 'eastWide', 'west']:
    if view == 'sojourn':
        pose = np.round(poses['freeField'], 4)
    else:
        pose = default.copy()
        pose[[0, 2, 3, 4, 5]] = reference[view]['eyeX_Z_aimX_Y_vFov']
    comparison[view] = {
        'pose': pose.tolist(),
        'before': stats(pose, before, view),
        'after': stats(pose, after, view),
    }

# Apply the physical change required by the constrained-lens hypothesis
# to the earlier frontal cameras while keeping their lenses and poses fixed.
earlier = json.loads(Path('research/adiyogi-registration.json').read_text())
sensitivity = {}
for name, view in earlier['views'].items():
    if name == 'kovai-square':
        continue
    _, z, u, v, fov = view['eyeX_Z_aimX_Y_vFov']
    x, y = 0, 1.65
    forward = np.array([u, v-y, -z])
    forward /= np.linalg.norm(forward)
    right = np.cross(forward, [0, 1, 0])
    right /= np.linalg.norm(right)
    focal = view['size'][1] / (2 * np.tan(np.radians(fov / 2)))
    spans = {'observedPx': view['manual'][1] - view['manual'][0]}
    for label, camera in [('currentPx', default), ('scaledPx', poses['nominalScaledPavilion'])]:
        eave = np.array([before['leftLip'], before['rightLip']]) - [x, y, z]
        eave[:, 0] *= camera[8]
        eave[:, 2] += camera[9] + (camera[8] - 1) * 3.01
        px = focal * (eave @ right) / (eave @ forward)
        spans[label] = round(float(px[1] - px[0]), 2)
    sensitivity[name] = spans

print(json.dumps({
    'revision': 'a152562',
    'poseOrder': ['eyeXM', 'eyeYM', 'eyeZM', 'aimXM', 'aimYM', 'verticalDegrees',
                  'principalShiftXPx', 'principalShiftYPx', 'pavilionPlanScale', 'pavilionShiftZM'],
    'bounds': [lower.tolist(), upper.tolist()],
    'fitsBeforeOnly': {name: describe(p) for name, p in poses.items()},
    'scaledPavilionAtEarlierCameras': sensitivity,
    'comparison': comparison,
}, indent=2))
