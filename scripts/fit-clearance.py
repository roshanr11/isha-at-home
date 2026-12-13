"""Test a centered camera against the inner arch and separate rear-wall observations.

Run python scripts/fit-clearance.py. Requires NumPy and SciPy. Prints JSON only.
The historical mesh dimensions below are fixed for comparison with the first fit.
No photos or running preview required.
"""
import contextlib
import io
import json
from pathlib import Path
import runpy

import numpy as np
from scipy.optimize import brentq, least_squares

# Share the original observations, pinhole projection and unconstrained pose.
with contextlib.redirect_stdout(io.StringIO()):
    initial = runpy.run_path(str(Path(__file__).with_name('fit-interior.py')))
project, fit, test = (initial[name] for name in ('project', 'fit', 'test'))
before = initial['result'].x

# Chamber-side face of course zero in glimpse() at the time of the initial fit.
# Approximate the arch by its smooth lower envelope and the narrower jamb width.
face_z = 10.223 - 0.417 / 2
half_width = 1.787 - 0.058 * (face_z - 10.01)
spring, rise = 2.024, 1.003
setback = 0.050


def clearance(camera):
    h, d, pitch, f = camera
    s, c = np.sin(pitch), np.cos(pitch)
    # Slopes of the (500,-300) ray from the principal point. Upper corners are
    # the limiting rays with the imposed symmetry and an upward-facing camera.
    sx = 500 / (f*c - 300*s)
    sy = (f*s + 300*c) / (f*c - 300*s)

    def headroom(depth):
        roof = spring + rise*np.sqrt(max(0, 1 - (sx*depth/half_width)**2))
        return roof - h - depth*sy

    limit = half_width / sx
    if headroom(limit) < 0:
        limit = brentq(headroom, 0, limit)
    dz = d - face_z
    return {
        'furthestEyeZ': face_z + limit,
        'axialMargin': face_z + limit - d,
        'topCenterVerticalMargin': spring + rise - h - sy*dz,
        'topCornerHorizontalMargin': half_width - sx*dz,
    }


def camera_from_params(params):
    h, fraction, pitch, focal = params
    furthest = clearance((h, face_z, pitch, focal))['furthestEyeZ'] - setback
    # fraction 1 puts the camera exactly at the permitted depth.
    return np.array([h, 8 + fraction*(furthest - 8), pitch, focal])


def residual(params):
    return (project(camera_from_params(params), fit) - fit[:, 3:]).ravel()


solution = least_squares(
    residual, [before[0], 1, before[2], before[3]],
    bounds=([.5, 0, .02, 260], [3, 1, .6, 920]),
    loss='soft_l1', f_scale=6,
)
after = camera_from_params(solution.x)
if not solution.success or clearance(after)['axialMargin'] < setback - 1e-8:
    raise RuntimeError('No feasible camera found')


def errors(prediction, observed):
    difference = prediction - observed
    return {
        'observed': observed.tolist(),
        'projected': prediction.round(2).tolist(),
        'errors': difference.round(2).tolist(),
        'rmsePerCoordinate': round(float(np.mean(difference**2)**0.5), 3),
    }


def describe(camera):
    h, d, pitch, focal = camera
    yaw = np.radians(180 - 97.24)
    pose = [23.5 + d*np.sin(yaw), h, -29.5 + d*np.cos(yaw), pitch, yaw,
            np.degrees(2*np.arctan(300/focal))]
    return {
        'localEye': [0, h, d], 'focalPx': focal, 'camera': pose,
        'query': 'v=0&hour=20&mode=fly&cam=' + ','.join(f'{v:.8f}' for v in pose),
        'clearanceMetres': clearance(camera),
        'fit': errors(project(camera, fit), fit[:, 3:]),
        'checks': errors(project(camera, test), test[:, 3:]),
    }


# Independent readings, in native pixels. Approximate base centers of triangular
# openings, from image left to right. Do not use the last, clipped portal vent.
inner_marks = np.array([
    [34, 422], [116, 428], [187, 435], [251, 436], [310, 439], [367, 442], [422, 443],
    [581, 441], [635, 442], [691, 438], [753, 436], [815, 436], [885, 432], [963, 427],
])
portal_marks = np.array([[628, 456], [759, 457], [1146, 458], [1278, 456]])


def vents(pitch_count, pairs):
    # One pair behind the central shaft. This counts equal angular steps in a
    # full circle. The entrance itself interrupts the series.
    positive = np.arange(pairs) + 1.5
    angle = (2*np.pi/pitch_count) * np.r_[-positive[::-1], positive]
    return np.column_stack((11.02*np.sin(angle), np.full(len(angle), 2.065),
                            -11.02*np.cos(angle)))


def portal_projection(points):
    # Same pose as the threshold preset, scaled to the native 1920 × 1080 photo.
    eye = np.array([-.09458, 1.52, 16.10996])
    forward = np.array([.0573, .61, 0]) - eye
    forward /= np.linalg.norm(forward)
    right = np.cross(forward, [0, 1, 0])
    right /= np.linalg.norm(right)
    up = np.cross(right, forward)
    q = points - eye
    focal = 540 / np.tan(np.radians(38.1631 / 2))
    return [960, 540] + focal * np.column_stack((q @ right, -q @ up)) / (q @ forward)[:, None]


def vent_check(count):
    result = {}
    for name, predicted, observed in [
        ('initialInterior', project(before, vents(count, 7)), inner_marks),
        ('clearInterior', project(after, vents(count, 7)), inner_marks),
        ('threshold', portal_projection(vents(count, 2)), portal_marks),
    ]:
        result[name] = errors(predicted, observed)
        result[name]['horizontalRMSE'] = round(float(np.mean((predicted[:, 0]-observed[:, 0])**2)**.5), 2)
    return result


print(json.dumps({
    'references': ['dh-inner-wide', 'dh-portal-close'],
    'units': 'Actual image pixels from top left. Errors are predicted minus observed.',
    'nearFaceZ': face_z, 'setbackMetres': setback,
    'initial': describe(before), 'clear': describe(after),
    'ventChecksByFullCirclePitch': {n: vent_check(n) for n in [28, 30, 31, 32, 33, 34]},
}, indent=2))
