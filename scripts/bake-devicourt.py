"""Ray-traced visibility for the illustrative Devi court in src/devi.ts.

Run node scripts/devicourt.mjs geometry before this script. The input contains
the four architectural triangle streams, virtual wick positions and walk heights.
Use no source photographs, daylight direction, planted context or dated layers.
"""
from pathlib import Path
import base64
import hashlib
import json

import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh

ROOT = Path(__file__).resolve().parents[1]
source = json.loads((ROOT / '.cache/devicourt/geometry.json').read_text())
target = ROOT / 'public/materials/devicourt.webp'
print('Geometry SHA-256', source['digest'], flush=True)


def floats(key):
    return np.frombuffer(base64.b64decode(key), '<f4')


triangles = np.concatenate([
    floats(o['positions']).reshape(-1, 3, 3) for o in source['surfaces'].values()
])
lights = floats(source['lamps']).reshape(-1, 3)
floor_height = floats(source['floor']).reshape(600, 400)
assert len(lights) == 144 and np.isfinite(triangles).all()
scene = EmbreeScene()
mesh = TriangleMesh(scene, triangles)
rng = np.random.default_rng(747037)
# Scale is 20 texels per metre. Three planes with duplicated gutters prevent
# mip blending between two spatially unrelated surfaces.
ppm, width = 20, 480
out = np.zeros((1096, width, 3), np.float32)


def dot(a, b):
    return np.einsum('ij,ij->i', a, b)


def integrate(p, n, axis, seed_offset):
    # Area-uniform disk mapped onto the hemisphere. Each ray has equal
    # cosine-weighted solid-angle weight. Wider than a conventional SSAO
    # kernel so this also resolves the area of open sky under the overhang.
    u = np.array([1., 0., 0.], np.float32)
    v = np.cross(n, u)
    count = len(p)
    sky = np.zeros(count, np.float32)
    local = sky.copy()
    lamps = sky.copy()
    phase = rng.uniform(0., 2 * np.pi, count).astype('f') + seed_offset
    steps = 48
    for j in range(steps):
        q = (j + rng.random(count, dtype='f')) / steps
        radius = np.sqrt(q)
        angle = j * 2.39996323 + phase
        d = (u * (np.cos(angle) * radius)[:, None] +
             v * (np.sin(angle) * radius)[:, None] + n * np.sqrt(1 - q)[:, None])
        dist = scene.run(p, d.astype('f'), query='DISTANCE')
        # Once a ray leaves this architecture the surrounding ground is
        # represented by the directional hemisphere light in the browser.
        sky += (dist > 45.) / steps
        local += (dist / (dist + .58)) / steps
    # Each flame in the modeled stands casts a separate ray. A soft finite
    # source avoids singular highlights at the footings. Relative power only.
    for light in lights:
        delta = light - p
        d2 = dot(delta, delta)
        facing = delta[:, axis] * n[axis]
        ids = np.flatnonzero((d2 < 144.) & (facing > 0.))
        if not ids.size:
            continue
        d = np.sqrt(d2[ids])
        rays = delta[ids] / np.maximum(d[:, None], .001)
        visible = scene.run(p[ids], rays, query='DISTANCE') > d - .009
        tail = np.clip((12. - d) / 3., 0., 1.)
        lamps[ids] += visible * tail * facing[ids] / (d * (.08 + d2[ids]))
    return np.stack([sky, lamps, local], axis=1)


def chart(kind, first, height, normal):
    n = np.array(normal, np.float32)
    axis = int(np.argmax(abs(n)))
    for start in range(0, height, 40):
        v, u = np.mgrid[start:start+40, :width].reshape(2, -1)
        x = (u + .5) / ppm - 12
        t = (v + .5) / ppm
        if kind == 'paving':
            y = floor_height[v, np.clip(u - 40, 0, 399)] + .006
            p = np.column_stack((x, y, t))
        elif kind == 'wall':
            # Stand in front of the brick arrises. The closed screen has
            # its own shading and does not read the wall chart.
            p = np.column_stack((x, t, np.full_like(x, .049)))
        else:
            # Sample the underside between the smaller joists.
            p = np.column_stack((x, np.full_like(x, 5.369), t))
        block = integrate(p.astype('f'), n, axis, float(start))
        out[first+start:first+start+40] = block.reshape(40, width, 3)
    patch = out[first:first+height]
    for c, sigma in enumerate([1.65, .96, .98]):
        patch[:, :, c] = gaussian_filter(patch[:, :, c], sigma, mode='nearest')
    if first:
        out[first-4:first] = patch[0]
    if first + height < len(out):
        out[first+height:first+height+4] = patch[-1]
    print(kind, np.quantile(patch, [.05, .50, .99], axis=(0, 1)).round(3), flush=True)


chart('paving', 0, 600, (0., 1., 0.))
chart('wall', 608, 160, (0., 0., 1.))
chart('soffit', 776, 320, (0., -1., 0.))
assert np.isfinite(out).all() and out.min() >= 0.
# Guard against wrong winding or a flipped atlas. Probe between columns.
assert out[500, 240, 0] > out[120, 240, 0] + .3
# The lips of the lamps shade the floor immediately under each stand.
# Compare a region surrounding the wicks with the unlit entry apron.
assert out[280:450, :, 1].max() > 2 * out[530:588, :, 1].mean()
print('near and far mean', out[280:450, :, 1].mean(), out[530:588, :, 1].mean())
# Concentrate precision in darker areas. Keep data in linear colour space.
out[:, :, 1] = np.sqrt(out[:, :, 1] / 33.)
packed = (np.clip(out, 0., 1.) * 255. + .5).astype('uint8')
staged = ROOT / '.cache/devicourt/bake.webp'
Image.fromarray(packed).save(staged, lossless=True, method=5)
staged.replace(target)
print(target, target.stat().st_size, hashlib.sha256(target.read_bytes()).hexdigest())
