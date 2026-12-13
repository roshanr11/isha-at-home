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

# Independent daylight hypothesis. Minimise errors at the apparent ends of
# four post shadows on level paving, leaving the camera and post bases fixed.
# Follow the viewer's representative day and east-positive solar coordinates.
shadows = controls['postShadows']
tips = np.asarray(shadows['tips'])
ground = np.array([unproject(x, y, pose) for x, y in controls['groundPostPixels']])
nandi = next(site for site in json.loads((root / 'data/landmarks.json').read_text())
             if site['id'] == 'nandi')
yaw = np.radians(180. - nandi['bearing'])


def solar(hour, iso):
    if iso == shadows['representativeDate']:
        doy = 1 + int((np.datetime64(iso) - np.datetime64(iso[:4]+'-01-01'))/np.timedelta64(1, 'D'))
        b = 2*np.pi*(doy-81)/365.
        equation = 9.87*np.sin(2*b) - 7.53*np.cos(b) - 1.5*np.sin(b)
        solar_hour = hour + (4*(76.735-82.5) + equation)/60.
        lat = np.radians(10.978)
        dec = np.radians(23.44)*np.sin(b)
        a = np.radians((solar_hour-12)*15)
    else:
        # Dated solar branch, matching src/solar.ts. Time is still IST.
        lat = np.radians(10.9778)
        days = (np.datetime64(iso) - np.datetime64("2000-01-01T12:00"))/np.timedelta64(1, 'D')
        t = (days + (hour - 5.5)/24) / 36525
        L = np.radians(280.46646 + t*(36000.76983 + .0003032*t))
        M = np.radians(357.52911 + t*(35999.05029 - .0001537*t))
        node = np.radians(125.04 - 1934.136*t)
        eps = np.radians(23.4392911 - .0130042*t + .00256*np.cos(node))
        e = .016708634 - t*(.000042037 + .0000001267*t)
        centre = ((1.914602 - t*(.004817 + .000014*t))*np.sin(M)
                  + (.019993 - .000101*t)*np.sin(2*M) + .000289*np.sin(3*M))
        app = L + np.radians(centre - .00569 - .00478*np.sin(node))
        dec = np.arcsin(np.sin(eps)*np.sin(app))
        q = np.tan(.5*eps)**2
        equation = (q*np.sin(2*L) - 2*e*np.sin(M) + 4*q*e*np.sin(M)*np.cos(2*L)
                    - .5*q**2*np.sin(4*L) - 1.25*e**2*np.sin(2*M))
        a = np.radians(15*(hour-12) + 76.7351 - 82.5) + equation
    x = -np.cos(dec)*np.sin(a)
    y = np.sin(lat)*np.sin(dec) + np.cos(lat)*np.cos(dec)*np.cos(a)
    z = np.sin(lat)*np.cos(dec)*np.cos(a) - np.cos(lat)*np.sin(dec)
    return (np.array([x*np.cos(yaw)-z*np.sin(yaw), y, z*np.cos(yaw)+x*np.sin(yaw)]),
            np.degrees(np.arcsin(y)), np.degrees(np.arctan2(x, -z)) % 360)


def shadow_pixels(hour, iso, scale=1.):
    d, _, _ = solar(hour, iso)
    projected = ground - shadows['assumedPostHeight']*scale*d/d[1]
    projected[:, 1] = 0
    return project(projected, pose)


def fit_hour(iso, scale=1.):
    return least_squares(lambda q: (shadow_pixels(q[0], iso, scale)-tips).ravel(),
                         [8.5], loss='soft_l1', f_scale=14., bounds=(7., 12.)).x[0]


for iso in [shadows['representativeDate'], controls['capture']]:
    fitted = fit_hour(iso)
    print('Solar model:', iso)
    for hour in [controls['hour'], fitted]:
        d, altitude, azimuth = solar(hour, iso)
        pixels = shadow_pixels(hour, iso)
        print(f'  {hour:.4f} h IST, elevation {altitude:.2f}°, azimuth {azimuth:.2f}°, '
              f'mean endpoint distance {np.mean(np.linalg.norm(pixels-tips, axis=1)):.1f} px')
        print('  Predicted pixels:', pixels.round().astype(int).tolist())
    print('  Fitted hour for ±10% post height:', [float(round(fit_hour(iso, s), 3)) for s in [.90, 1.10]])

assert abs(fit_hour(shadows['representativeDate'])-shadows['alternativeHour']) < .0001
assert abs(fit_hour(controls['capture'])-shadows['datedAlternativeHour']) < .0001
