"""Fit a pinhole camera to permitted, manually identified 3D to pixel ties.

Run with --self-test or a path to a JSON record. The full input format and
limitations are in research/dhyanalinga.md. No photographs are read or stored.
"""
import argparse
import json
import math
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares


def frame(angles):
    bearing, pitch, roll = np.radians(angles)
    sb, sp, sr = np.sin([bearing, pitch, roll])
    cb, cp, cr = np.cos([bearing, pitch, roll])
    forward = np.array([sb * cp, sp, -cb * cp])
    east = np.array([cb, 0, sb])
    up = np.cross(east, forward)
    return np.array([east * cr - up * sr, up * cr + east * sr, forward])


def project(params, xyz, size):
    q = (xyz - params[:3]) @ frame(params[3:6]).T
    f = size[0] / (2 * math.tan(math.radians(params[6]) / 2))
    pixels = q[:, :2] * [f, -f] / np.maximum(q[:, 2:], .01) + size / 2
    return pixels, q[:, 2]


def solve(data, fixed=False):
    size = np.array(data['size'], float)
    guess = np.array(data['guess'], float)
    landmarks = data['landmarks']
    xyz = np.array([p['xyz'] for p in landmarks], float)
    uv = np.array([p['uv'] for p in landmarks], float)
    train = np.array([not p.get('holdout', False) for p in landmarks])
    if (size.shape != (2,) or np.any(size <= 0) or guess.shape != (7,)
            or xyz.shape != (len(landmarks), 3) or uv.shape != (len(landmarks), 2)
            or not all(np.isfinite(a).all() for a in (size, guess, xyz, uv))):
        raise ValueError('Check dimensions, positive image size and finite inputs')
    if train.sum() < 6 or train.all():
        raise ValueError('Supply at least six fit landmarks and one withheld landmark')
    if np.linalg.matrix_rank(xyz[train] - xyz[train].mean(axis=0)) < 3:
        raise ValueError('Include fit landmarks outside a single plane')
    if min(project(guess, xyz[train], size)[1]) <= .01:
        raise ValueError('Start with a camera facing the fit landmarks')

    def errors(candidate):
        return (project(candidate, xyz[train], size)[0] - uv[train]).ravel()

    if fixed:
        camera = data['camera']
        eye = np.array(camera['eye'], float)
        dx, dy, dz = np.array(camera['target'], float) - eye
        bearing = math.atan2(dx, -dz)
        tilt = math.atan2(dy, math.hypot(dx, dz))
        hfov = 2 * math.atan(math.tan(math.radians(camera['vfov'] / 2)) * size[0] / size[1])
        pose = np.array([*eye, *np.degrees([bearing, tilt, 0, hfov])])
    else:
        fit = least_squares(errors, guess, x_scale='jac', loss='soft_l1', f_scale=3,
                            bounds=([-np.inf] * 4 + [-89.9, -90, 8],
                                    [np.inf] * 4 + [89.9, 90, 150]))
        if not fit.success or np.linalg.matrix_rank(fit.jac) < 7:
            raise ValueError('Ambiguous pose or no convergence. Check the independent points and initial guess.')
        pose = fit.x
    pixels, depth = project(pose, xyz, size)
    if np.any(depth <= .01):
        raise ValueError('One or more landmarks fell behind the fitted camera')
    residuals = np.linalg.norm(pixels - uv, axis=1)
    axes = frame(pose[3:6])
    vfov = 2 * math.degrees(math.atan(size[1] / size[0] * math.tan(math.radians(pose[6]) / 2)))
    return dict(
        source=data['source'], size=size.tolist(), eye=pose[:3].tolist(),
        target=(pose[:3] + axes[2]).tolist(), up=axes[1].tolist(),
        bearing=pose[3] % 360, pitch=pose[4], roll=pose[5], hfov=pose[6], vfov=vfov,
        fit_rms_px=np.sqrt(np.mean(residuals[train] ** 2)),
        holdout_rms_px=np.sqrt(np.mean(residuals[~train] ** 2)),
        points=[dict(id=p['id'], uv_fitted=pixels[i].tolist(),
                     residual_px=residuals[i], holdout=not train[i])
                for i, p in enumerate(landmarks)])


def fixture():
    # Analytic test camera looks along -Z. Its focal length is 500 px.
    xyz = np.array([[-5, 1, -8], [-4, 1, -13], [4, 2, -10], [1, 5, -14],
                    [3, 1, -18], [0, 8, -22], [-4, 4, -20], [6, 4, -15]], float)
    uv = [500, 300] + (xyz[:, :2] - [0, 2]) * [500, -500] / -xyz[:, 2:]
    # A deliberately wrong holdout should have no effect on the recovered pose.
    uv[-1] += [3, 4]
    return dict(source='synthetic test only', size=[1000, 600],
                guess=[1, 1.6, 0, 3, 2, 1, 80],
                landmarks=[dict(id=f'P{i}', xyz=p.tolist(), uv=q.tolist(),
                                holdout=i == len(uv) - 1)
                           for i, (p, q) in enumerate(zip(xyz, uv))])


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    mode = parser.add_mutually_exclusive_group(required=True)
    mode.add_argument('--self-test', action='store_true')
    mode.add_argument('--example', action='store_true')
    mode.add_argument('--input', type=Path)
    parser.add_argument('--fixed', action='store_true',
                        help='Project the stored camera without refitting it')
    args = parser.parse_args()
    if args.fixed and not args.input:
        parser.error('--fixed requires --input')
    if args.example:
        print(json.dumps(fixture(), indent=2))
    else:
        out = solve(fixture() if args.self_test else json.loads(args.input.read_text()), args.fixed)
        if args.self_test:
            np.testing.assert_allclose(out['eye'], [0, 2, 0], atol=1e-6)
            np.testing.assert_allclose(out['target'], [0, 2, -1], atol=1e-6)
            np.testing.assert_allclose(out['up'], [0, 1, 0], atol=1e-6)
            np.testing.assert_allclose([out['hfov'], out['fit_rms_px'], out['holdout_rms_px']],
                                       [90, 0, 5], atol=1e-6)
            np.testing.assert_allclose(frame([90, 0, 0])[2], [1, 0, 0], atol=1e-6)
        print(json.dumps(out, indent=2))
