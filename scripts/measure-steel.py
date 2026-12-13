"""Assess a revised sculpture from frozen eye-level cameras. No reference pixels.
Input x and y are manual readings in native pixels from the upper left.
Read research/steel.md for provenance, assumptions and limitations.
"""
import json
import sys
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

root = Path('renders/steel')
before = json.loads((root / 'before-control-points.json').read_text())
current = json.loads(Path(sys.argv[1]).read_text()) if len(sys.argv) > 1 else before
views = [
    # id, native frame, starting eye x,z / aim x,y / vertical FOV, readings
    ('west', (2048, 1536), (-17., 47., 0., 14., 56.),
     dict(forehead=[1064, 383], leftRing=[865, 683], rightRing=[1178, 707],
          upperMoon=[1138, 330], rightMoon=[1262, 444], nose=[1085, 530],
          hood=[793, 712], finial=[1566, 1049], leftLip=[1169, 1145],
          crest=[None, 299], foot=[350, 1191])),
    ('east', (900, 600), (22., 61., -8., 14., 46.),
     dict(forehead=[525, 161], leftRing=[479, 282], rightRing=[603, 271],
          upperMoon=[601, 111], rightMoon=[655, 149], nose=[518, 224],
          hood=[449, 303], finial=[402, 431], rightLip=[500, 453],
          crest=[None, 120], foot=[813, 473])),
    # A wider version retains the same scene. Count it as a sensitivity
    # study for unknown image crop and focal length, not a new observation.
    ('eastWide', (1000, 600), (22., 61., -8., 14., 46.),
     dict(forehead=[620, 161], leftRing=[576, 282], rightRing=[700, 271],
          upperMoon=[697, 111], rightMoon=[754, 149], nose=[615, 224],
          hood=[546, 303], finial=[498, 431], rightLip=[599, 453],
          crest=[None, 120], foot=[909, 473])),
    ('sojourn', (3200, 2135), (0., 60., -.5, 16., 38.88),
     dict(forehead=[1621, 586], leftRing=[1356, 1104], rightRing=[1886, 1101],
          upperMoon=[1846, 476], rightMoon=[2062, 646], nose=[1618, 824],
          hood=[1224, 1159], finial=[1608, 1692], leftLip=[1008, 1809],
          rightLip=[2201, 1809], crest=[None, 454], foot=[2789, 1946])),
]
roof = {'finial', 'leftLip', 'rightLip'}


def project_refs(points, pose, name, size, readings):
    x, z, u, v, fov = pose
    eye = np.array([x, 1.65, z])
    forward = np.array([u, v, 0]) - eye
    forward /= np.linalg.norm(forward)
    right = np.cross(forward, [0, 1, 0])
    right /= np.linalg.norm(right)
    axes = np.stack([right, np.cross(forward, right), forward]).T
    half = np.array(size) / 2

    def project(p):
        xyz = (np.atleast_2d(p) - eye) @ axes
        return half + xyz[:, :2] / xyz[:, 2:] * (half[1] / np.tan(np.radians(fov/2)))

    refs = {k: project(points[k])[0] for k in readings if k in points}
    # From the sides the outer silhouette of this roof is the rear corner.
    if name in ('east', 'eastWide', 'west'):
        for k in ('leftLip', 'rightLip'):
            if k in readings:
                refs[k] = project(np.array(points[k]) + np.array([0, 0, -6]))[0]
    top = project(points['crown'])
    refs['crest'] = top[top[:, 1].argmin()]
    base = project(points['base'])
    refs['foot'] = base[base[:, 0].argmin() if name == 'west' else base[:, 0].argmax()]
    return refs


def residual(points, pose, name, size, readings, without=()):
    pred = project_refs(points, pose, name, size, readings)
    return np.array([pred[k][i]-v for k, row in readings.items() if k not in without
                     for i, v in enumerate(row) if v is not None])


def run(name, size, initial, readings):
    if name == 'sojourn':
        # Metadata gives a 34 mm full-frame equivalent. The actual crop is
        # unknown. Preserve the corresponding nominal angle and a central eye.
        angle = 2 * np.degrees(np.arctan(12/34))
        def pose(p):
            return [0., *p, angle]
        def error(p):
            return residual(before, pose(p), name, size, readings, roof)
        fit = least_squares(error, initial[1:4], bounds=([30, -12, 2], [93, 12, 30]))
        camera = pose(fit.x)
    else:
        def error(p):
            return residual(before, p, name, size, readings)
        limits = ([-75, 29, -31, 1, 15], [75, 120, 30, 36, 115])
        fit = least_squares(error, initial, bounds=limits, loss='soft_l1', f_scale=size[0]*.006)
        camera = fit.x
    report = {'size': size, 'eyeX_Z_aimX_Y_vFov': np.round(camera, 3).tolist(), 'manual': readings}
    for label, points in [('before', before), ('after', current)]:
        def rms(without):
            errors = residual(points, camera, name, size, readings, without)
            return round(float(np.sqrt(np.mean(errors**2))), 2)
        predicted = project_refs(points, camera, name, size, readings)
        report[label] = {
            'bustRmsPx': rms(roof),
            'frameRmsPx': rms(()),
            'projected': {k: np.round(v, 1).tolist() for k, v in predicted.items()},
        }
    if name == 'sojourn':
        # Alternative only. Letting the FOV float can reduce reprojection
        # error while contradicting the nominal camera metadata.
        def free_error(p):
            return residual(before, [0., *p], name, size, readings, roof)
        free = least_squares(free_error, initial[1:])
        free_camera = [0., *free.x]
        q = project_refs(before, free_camera, name, size, readings)
        report['freeLensSensitivity'] = {
            'eyeX_Z_aimX_Y_vFov': np.round(free_camera, 3).tolist(),
            'equivalentMm': round(float(12/np.tan(np.radians(free.x[-1]/2))), 2),
            'bustRmsPx': round(float(np.sqrt(np.mean(free.fun**2))), 2),
            'roofWidthPx': round(float(q['rightLip'][0] - q['leftLip'][0]), 2),
        }
    return report


def terrain_harmonics():
    horizon = json.loads(Path('data/terrain-horizon.json').read_text())
    rows = np.array(horizon['cameras']['adiyogi']['profile'])
    az = np.radians(rows[:, 0])
    y = np.sin(np.radians(rows[:, 1]))
    coeff = [(2 * np.mean(y*np.sin(k*az)), 2 * np.mean(y*np.cos(k*az))) for k in range(1, 5)]
    return {'mean': round(float(y.mean()), 6), 'sinCos': np.round(coeff, 6).tolist()}


def cheek_response():
    # A behavior check on our own paired renders only. No photographic
    # radiance or material measurements are available from these sources.
    from PIL import Image
    result = {}
    for revision in ('before', 'after'):
        for angle in ('front', 'afternoon'):
            key = revision + '-' + angle
            path = root / (key + '.png')
            if not path.exists():
                continue
            image = np.asarray(Image.open(path).convert('RGB'))
            assert image.shape == (618, 1100, 3)
            values = {}
            for side, column in [('left', 486), ('right', 569)]:
                rgb = image[136:183, column:column+35]
                luma = rgb @ np.array([.2126, .7152, .0722])
                values[side] = round(float(np.percentile(luma, 90)), 1)
            result[key] = values
    return result


print(json.dumps({
    'referenceRevision': 'a26948a',
    'units': 'Metres in Adiyogi frame, native pixels from upper left, vertical angle in degrees',
    'reflectedHorizon': terrain_harmonics(),
    'displayLumaP90': cheek_response(),
    'views': {v[0]: run(*v) for v in views},
}, indent=2))
