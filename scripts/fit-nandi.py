"""Single-view Nandi reconstruction, prem-nandi in data/dating-sources.json.

Run with .venv/bin/python scripts/fit-nandi.py from the project root.
The EXIF lens, image dimensions and sparse hand-read controls suffice.
Photographs are neither processed by this script nor redistributed.
"""
import json
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

root = Path(__file__).resolve().parents[1]
records = json.loads((root / 'data/dating-sources.json').read_text())
source = next(item for item in records if item['id'] == 'prem-nandi')
controls = json.loads((root / 'research/devicourt-controls.json').read_text())['archive']
width, height = controls['imageSize']
mm = source['exif']['equivalent35Mm']
assert mm == controls['camera35mm'] and source['captureDate'] == controls['capture']
f = np.hypot(width, height) * mm / np.hypot(36, 24)
vfov = np.degrees(2 * np.arctan(height / (2 * f)))


def frame(parameters):
    eye = np.array(parameters[:3])
    forward = np.array([*parameters[3:], 0.]) - eye
    forward /= np.linalg.norm(forward)
    right = np.cross(forward, [0., 1., 0.])
    right /= np.linalg.norm(right)
    up = np.cross(right, forward)
    return eye, forward, right, up


def project(points, parameters):
    eye, forward, right, up = frame(parameters)
    delta = points - eye
    depth = delta @ forward
    return np.array([width/2 + f * (delta @ right) / depth,
                     height/2 - f * (delta @ up) / depth]).T


def unproject(x, y, parameters, axis=1, coordinate=0.):
    eye, forward, right, up = frame(parameters)
    ray = forward + right*(x-width/2)/f - up*(y-height/2)/f
    return eye + ray * (coordinate-eye[axis]) / ray[axis]


# Each row gives an approximate 3D starting anchor in local metres and an
# observed pixel pair. The earlier model supplied approximate proportions,
# lowering its points to the paving. The eye height has a 1.60 m prior.
# The raised hoof was absent and therefore starts at a hand-estimated depth.
labels = list(controls['initialControls'])
anchors = np.array([controls['initialControls'][label] for label in labels])
assert abs(vfov - controls['vfov']) < 1e-8


def residual(p):
    uv = project(anchors[:, :3], p)
    return np.r_[(uv - anchors[:, 3:]).ravel(), (p[1]-1.6)*100]


solution = least_squares(residual, [-11., 1.6, 12., .3, 2.3],
                         loss='soft_l1', f_scale=24.)
assert solution.success
# Keep the original rounded registration frozen through the second pass.
pose = np.array([*controls['eye'], *controls['aim'][:2]])
assert np.max(np.abs(solution.x - pose)) < .0005
print('EXIF 35 mm equivalent, focal pixels, vertical FOV', mm, f, vfov)
print('Eye and aim, local metres', pose[:3], [*pose[3:].tolist(), 0.])
print('Unrounded fitted parameters', np.round(solution.x, 7))
print('Sparse initial control errors in px')
errors = np.linalg.norm(project(anchors[:, :3], pose)-anchors[:, 3:], axis=1)
for label, error in zip(labels, errors):
    print(f'{label:<16s} {error:5.1f}')
print('Initial approximate anchors mean / median / max', np.round(
    [np.mean(errors), np.median(errors), np.max(errors)], 1))
print('Back-projected post bases on y=0, local metres')
for x, y in controls['groundPostPixels']:
    print(x, y, unproject(x, y, pose).round(2))
print('Estimated detail at assumed lateral position, local metres')
for x, y, lateral in [(922, 397, -.55), (735, 371, -1.395),
                      (1070, 724, .95), (1175, 998, .97)]:
    print(x, y, unproject(x, y, pose, 0, lateral).round(2))
# Given symmetry, solve for the two horn tips' common depth and height.
paired = least_squares(lambda q: (project(np.array([[-q[0], *q[1:]], q]), pose)
                                  - anchors[:2, 3:]).ravel(), [.8, 4., 2.])
print('Symmetric tip half span, height, depth', np.round(paired.x, 3))
