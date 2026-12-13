"""Dhyanalinga gallery. Keep the 1000 x 600 dh-night-axial lens and post line
fixed, then compare a side wall, an extension and a symmetric taper. Optional
--mesh checks visibility against the actual exported triangles. No images read.
"""
import argparse
import base64
import json
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

root = Path(__file__).resolve().parents[1]
fit = json.loads((root/'data/gallery-fit.json').read_text())
eye = np.array(fit['eye'])
forward = np.array(fit['aim']) - eye
forward /= np.linalg.norm(forward)
right = np.cross(forward, [0., 1., 0.])
right /= np.linalg.norm(right)
up = np.cross(right, forward)
focal = 300/np.tan(np.radians(fit['vfov']/2))

# Near to far on the left, then near to far on the right. Each row stores
# upper near, upper far, lower near, lower far in image pixels. Never assign
# a target to an unseen corner behind a shaft or beyond the left crop.
frame = np.array([
    [[None, None], [64, 263], [None, None], [65, 362]],
    [[None, None], [186, 270], [None, None], [186, 349]],
    [[218, 279], [254, 283], [218, 346], [254, 340]],
    [[995, 251], [885, 262], [995, 376], [886, 365]],
    [[830, 262], [None, None], [830, 357], [None, None]],
    [[734, 278], [699, 282], [734, 345], [699, 340]],
], dtype=float)
supports = np.array([[None, None], [None, None], [241, 356],
                     [927, 393], [None, None], [715, 357]], dtype=float)
# Anchor the turn at the existing seam between tile rows 7 and 8.
bend = 10.886 + 6.5*1.876
assert abs(bend - 23.08) < 1e-6


def project(points):
    d = points-eye
    return [500, 300]+focal*np.stack([d@right, -d@up], axis=-1)/(d@forward)[..., None]


def geometry(args):
    slope, near, middle, far, w, h, y = args

    def warp(side, x, y0, z):
        t = np.clip((8.56-x)/(8.56-3.29), 0, 1)
        shift = fit['splay']*(z-26) + fit['r26'] - 3.04
        x += t*shift - (1-t)*slope*max(0, bend-z)
        y0 += (y0-.26)*((fit['neck']-.26)/(3.126-.26)-1)*t
        return [side*x, y0, z]

    frames, bases = [], []
    for side in [-1, 1]:
        for z in [near, middle, far]:
            frames.append([warp(side, 8.383, y+dy, z+dz)
                           for dy in [h/2, -h/2] for dz in [w/2, -w/2]])
            bases.append(warp(side, 8.193, .26, z))
    return np.array(frames), np.array(bases)


def errors(args):
    p, q = geometry(args)
    e = np.r_[(project(p)-frame).ravel(), (project(q)-supports).ravel()]
    return e[np.isfinite(e)]


def row_fit(extended):
    priors = np.array([.14, 20.33, 16., 11.93, 2.53, 1.92, 1.82])
    scale = np.array([.044, .7, .828, .561, .25, .117, .092])

    def residual(params):
        q = np.r_[0., params] if extended else params
        p, _ = geometry(q)
        # Avoid the 11.62 m dome and rear wall, allow an assembly gap,
        # and leave separation between adjoining frames. Deliberately
        # relax these constraints to expose the simple extension's failure.
        clear = np.r_[np.linalg.norm(p[:, :2, [0, 2]], axis=-1).ravel()-11.98,
                      p[:, 1, 2]-10.66, p[:2, 1, 2]-p[1:3, 0, 2]-.24]
        if extended:
            return errors(q)/3
        return np.r_[errors(q)/3, (q-priors)/scale, 100*np.minimum(clear, 0)]

    answer = least_squares(residual, priors[1:] if extended else priors,
                           loss='soft_l1', f_scale=2.)
    assert answer.success
    return np.r_[0., answer.x] if extended else answer.x


def summary(name, args):
    p, q = geometry(args)
    rms = np.sqrt(np.mean(errors(args)**2))
    r = np.min(np.linalg.norm(p[..., [0, 2]], axis=-1))
    print(name, 'slope, three centres, panel W H Y', np.round(args, 5))
    print('  RMS per observed coordinate', round(rms, 3), 'px, nearest radius',
          round(r, 3), 'm, minimum z', round(p[..., 2].min(), 3))
    print('  corners and support, pixels')
    print(np.column_stack([project(p).reshape(6, -1), project(q)]).round(1))
    return rms, r


def turned_return():
    # Hold the old panel width and a transverse face just in front of
    # the Z 10.575 rear wall. Fit only the half-span to observed centres.
    target = frame[[2, 5], :2, 0]
    def corners(span, width):
        return np.array([[[s * (span+dx), 2.78, 10.775] for dx in (width/2, -width/2)]
                         for s in (-1, 1)])
    def error(args):
        return (project(corners(*args))[:, :, 0]-target).ravel()
    spans = least_squares(error, [7.3, 2.53]).x
    widths = np.abs(np.diff(project(corners(spans[0], 2.53))[:, :, 0], axis=1))
    print('90 degree return. At X +/-', round(spans[0], 3), 'm a 2.53 m panel covers',
          widths.ravel().round(2), 'px, inferred width', round(spans[1], 3), 'm')
    assert widths.min() > 70 and spans[1] < 1.25


def visible(path, enforce):
    # A corner can register on the screen yet be completely hidden by a
    # column. Trace a ray at every pixel centre crossing the panel band.
    from embreex.rtcore_scene import EmbreeScene
    from embreex.mesh_construction import TriangleMesh

    data = json.loads(path.read_text())
    scene = EmbreeScene()
    tri, ids = [], []
    radius = np.inf
    for item in data['meshes']:
        p = np.frombuffer(base64.b64decode(item['positions']), '<f4').reshape(-1, 3, 3)
        tag = np.zeros(len(p), dtype='i')
        if item['texture'] == 'figures.webp':
            centers = p.mean(axis=1)
            station = np.argmin(abs(centers[:, 2, None]-fit['reliefCenters']), axis=1)
            tag = 1+station+3*(centers[:, 0] > 0)
            radius = min(radius, np.linalg.norm(p[..., [0, 2]], axis=-1).min())
        tri.append(p)
        ids.append(tag)
    geom = TriangleMesh(scene, np.concatenate(tri))
    labels = np.r_[np.concatenate(ids), 0]
    print('Mesh', data['meshDigest'], 'minimum carved radius', round(float(radius), 3))
    for shift in [0, 1.9]:
        origin = eye + [shift, 0, 0]
        v, u = np.mgrid[228:388, 0:1000].reshape(2, -1)+.5
        # Retain the app's aim point while moving to the second preset.
        look = np.array(fit['aim']) - origin
        look /= np.linalg.norm(look)
        across = np.cross(look, [0., 1., 0.])
        across /= np.linalg.norm(across)
        above = np.cross(across, look)
        rays = (look+((u-500)/focal)[:, None]*across-((v-300)/focal)[:, None]*above).astype('f')
        hits = scene.run(np.tile(origin, (len(rays), 1)).astype('f'), rays)
        print('  horizontal shift', shift, 'm')
        for i in range(6):
            take = labels[hits] == i+1
            count = int(take.sum())
            box = [int(k) for k in (u[take].min(), v[take].min(), u[take].max(),
                                    v[take].max())] if count else None
            print('   ', ('L' if i < 3 else 'R')+str(i%3+1), count, 'pixels', box)
            if enforce and shift == 0:
                assert count > (1800 if i in [2, 5] else 32)
            if enforce and shift and i in [2, 5]:
                assert count > 500
    if enforce:
        assert radius > 11.98
    del geom


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('--mesh', type=Path)
    parser.add_argument('--baseline', action='store_true')
    args = parser.parse_args()
    old, _ = summary('before', [0, 20.79, 16.4, 11.94, 2.53, 1.87, 1.78])
    _, radius = summary('simple extension', row_fit(True))
    assert radius < 11.62
    turned_return()
    best = row_fit(False)
    summary('symmetric wall', best)
    used = [fit['outerSplay'], *fit['reliefCenters'], fit['reliefWidth'],
            fit['reliefHeight'], fit['reliefY']]
    new, radius = summary('rounded study', used)
    assert new < old/3 and radius > 11.98
    assert abs(fit['outerBend']-bend) < 1e-6 and np.max(abs(best-used)) < .02
    if args.mesh:
        visible(args.mesh, not args.baseline)
