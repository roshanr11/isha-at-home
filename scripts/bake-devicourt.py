"""Static diffuse transport for the illustrative Devi exterior.

Run node scripts/devicourt.mjs geometry first. No source photographs, fixed
solar direction, planted context or dated event state enters this bake.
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
digest = source.pop('digest')
assert hashlib.sha256(json.dumps(source, separators=(',', ':')).encode()).hexdigest() == digest
print('Geometry SHA-256', digest, flush=True)


def floats(key):
    return np.frombuffer(base64.b64decode(key), '<f4')


def dot(a, b):
    return np.einsum('ij,ij->i', a, b)


def unit(a):
    return a / np.maximum(.00001, np.sqrt(dot(a, a))[:, None])


# Keep shared component vertices indexed. Both the ray tracer and the
# vertex shader use the same pre-merge offsets, even for duplicated edges.
vertices, normals, indices, albedo = [], [], [], []
start = 0
for name, batch in source['surfaces'].items():
    assert start == batch['offset']
    v = floats(batch['positions']).reshape(-1, 3)
    vertices.append(v)
    normals.append(floats(batch['normals']).reshape(-1, 3))
    # Layer averages for integrated diffuse transfer. Mirror highlights are
    # evaluated separately in the viewer, including on the oil lamps.
    k = .082 if name == 'Brass' else .735
    albedo.append(k * floats(batch['reflectance']).reshape(-1, 3))
    ix = np.frombuffer(base64.b64decode(batch['indices']), '<u4').reshape(-1, 3)
    assert ix.max() < len(v) and len(ix) == batch['triangles']
    indices.append(ix + start)
    start += len(v)
index = np.concatenate(indices)
vertices, normals = np.concatenate(vertices), unit(np.concatenate(normals))
normals[dot(normals, normals) < .01] = [0, 1, 0]
reflectance = np.clip(np.concatenate(albedo), .005, .82)
triangles = vertices[index]
lights = floats(source['lamps']).reshape(-1, 3)
floor = floats(source['floor']).reshape(600, 400)
assert len(lights) == 144 and np.isfinite(triangles).all()
scene = EmbreeScene()
mesh = TriangleMesh(scene, triangles)
rng = np.random.default_rng(747037)

# Chart rows 0..599 paving and treads, 608..767 front wall, 776..1095
# soffit. Four-texel gutters prevent mip bleed. The tail has one texel per
# indexed architectural vertex and uses unfiltered integer addressing.
W, H, ppm = 480, 1104, 20
y, x = np.mgrid[:H, :W].astype('f').reshape(2, -1)
r, c = y.astype('i'), x.astype('i')
X = (x + .5) / ppm - 12
wall, soffit = (r >= 604) & (r < 772), r >= 772
Y = np.where(wall, (y + .5 - 608) / ppm, np.where(soffit, 5.377,
             .003 + floor[r.clip(0, 599), (c - 40).clip(0, 399)]))
Z = np.where(wall, .019, (y + .5 - 776 * soffit) / ppm)
uv = np.column_stack((X, Y, Z)).astype('f')
axes = np.zeros_like(uv)
axes[:, 1] = 1
axes[wall] = [0, 0, 1]
axes[soffit] = [0, -1, 0]
points = np.concatenate([uv, vertices])
N = np.concatenate([axes, normals])
P = points + .002 * N
count = len(P)
print(start, 'indexed vertices plus', W * H, 'plane samples', flush=True)


def hemisphere(n, steps):
    # Cosine-weighted solid angle. Stratify the disk radially and rotate
    # its low-discrepancy azimuth series independently at each receiver.
    seed = np.zeros_like(n)
    seed[:, 0] = 1
    seed[np.abs(n[:, 0]) > .89] = [0, 0, 1]
    u = unit(np.cross(seed, n))
    v = np.cross(n, u)
    phase = rng.uniform(0., 2 * np.pi, len(n)).astype('f')
    for i in range(steps):
        q = (i + rng.random(len(n), dtype='f')) / steps
        radius = np.sqrt(q)
        a = 2.39996323 * i + phase
        yield (u * (np.cos(a) * radius)[:, None] + v * (np.sin(a) * radius)[:, None]
               + n * np.sqrt(1 - q)[:, None])


def filter_planes(values, width):
    out = values[:W*H].reshape(H, W, -1)
    for a, b in [(0, 600), (608, 768), (776, 1096)]:
        out[a:b] = gaussian_filter(out[a:b], (width, width, 0), mode='nearest')
        if a:
            out[a-4:a] = out[a]
        out[b:b+4] = out[b-1]


def slices():
    for i in range(0, count, 65536):
        yield slice(i, i + 65536)


# Escape to the sky and to distant ground are different boundary terms.
# No tree can cast a permanent shadow into an earlier historical layer.
direct = np.zeros((count, 3), 'f')
for sl in slices():
    p, n = P[sl], N[sl]
    steps = 64
    for d in hemisphere(n, steps):
        distance = scene.run(p, d, query='DISTANCE')
        direct[sl, 0] += (distance > 45.) * np.where(d[:, 1] > 0, 1., .24) / steps
        direct[sl, 2] += distance / (distance + .56) / steps
    for lamp in lights:
        D = lamp - p
        l2 = dot(D, D)
        facing = dot(D, n)
        ids = np.flatnonzero((l2 < 144.) & (facing > 0.))
        if not ids.size:
            continue
        length = np.sqrt(l2[ids])
        rays = D[ids] / np.maximum(length[:, None], .001)
        facing_source = scene.run(p[ids], rays, query='DISTANCE') > length - .009
        taper = np.clip((12. - length) / 3., 0., 1.)
        direct[sl, 1][ids] += facing_source * taper * facing[ids] / (length * (.075 + l2[ids]))
filter_planes(direct, .84)
print('Direct probes', np.quantile(direct, [.05, .50, .99], axis=0).round(4), flush=True)


def gather(incoming, steps):
    # Trace diffuse paths to the preceding set of irradiances. A horizontal
    # sample can hit a vertical face and vice versa. Use barycentric weights
    # for a dressed edge, pillar or cloth and physical UVs on the big planes.
    out = np.zeros_like(incoming)
    energy = np.column_stack([reflectance, reflectance @ np.array([.64, .31, .05], 'f')])
    for sl in slices():
        p = P[sl]
        for d in hemisphere(N[sl], steps):
            hit = scene.run(p, d, query='INTERSECT', output=1)
            ids = np.flatnonzero(hit['primID'] >= 0)
            tri = index[hit['primID'][ids]]
            u, v = hit['u'][ids], hit['v'][ids]
            # Roundoff at a shared triangle edge can make one barycentric
            # coordinate slightly negative. Keep the interpolation convex.
            weight = np.maximum(0., np.column_stack((1-u-v, u, v)))
            weight /= weight.sum(axis=1, keepdims=True)
            tint = np.einsum('ij,ijk->ik', weight, energy[tri])
            E = np.einsum('ij,ijk->ik', weight, incoming[tri + W*H])
            x, y, z = (p[ids] + d[ids] * hit['tfar'][ids, None]).T
            fn = unit(hit['Ng'][ids])
            paving = ((fn[:, 1] > .98) & (y >= .05) & (y <= .604) &
                      (np.abs(x) < 10.) & (z >= 0.) & (z < 30.))
            wall = (fn[:, 2] > .98) & (z >= -.001) & (z < .018)
            ceiling = (fn[:, 1] < -.98) & (np.abs(y-5.38) < .01)
            mapped = paving | wall | ceiling
            row = np.where(wall, 608+ppm*y, np.where(ceiling, 776+ppm*z, ppm*z))
            lookup = row.astype('i').clip(0, H-1)*W + ((x+12)*ppm).astype('i').clip(0, W-1)
            E[mapped] = incoming[lookup[mapped]]
            take = dot(fn, d[ids]) < 0
            out[sl][ids[take]] += E[take] * tint[take] / steps
    filter_planes(out, 1.26)
    return out


def surroundings():
    # Five low-resolution reflection probes. Leave the metal out of the
    # radiance queries to avoid reflecting the interior of the lamp itself.
    assert list(source['surfaces'])[1] == 'Brass'
    i = len(indices[0])
    j = i+len(indices[1])
    others = np.r_[0:i, j:len(triangles)]
    probe_scene = EmbreeScene()
    retained = np.ascontiguousarray(triangles[others])
    geometry = TriangleMesh(probe_scene, retained)
    # Guard all sides of each panorama. Mip levels zero to two are safe.
    row, col = np.mgrid[:100, :192].astype('f').reshape(2, -1)+.5
    yaw = ((col-4.)/184.-.5) * (2*np.pi)
    pitch = np.clip((row-4.)/92., 0., 1.) * np.pi
    D = np.column_stack([np.sin(yaw)*np.sin(pitch), np.cos(pitch), np.cos(yaw)*np.sin(pitch)])
    centers = [(-3.6, 1.95, 19.6), (3.6, 1.95, 19.6), (-3.84, 1.32, 14.82),
               (3.84, 1.32, 14.82), (0., 1.84, 20.5)]
    probes = np.zeros((200, W*2, 3), 'u1')
    for n, center in enumerate(centers):
        origin = np.tile(np.array(center, 'f'), (len(D), 1))
        hit = probe_scene.run(origin, D, query='INTERSECT', output=1)
        ids = np.flatnonzero(hit['primID'] >= 0)
        tri = index[others[hit['primID'][ids]]]
        u, v = hit['u'][ids], hit['v'][ids]
        weights = np.maximum(0., np.column_stack((1-u-v, u, v)))
        rho = np.einsum('ij,ijk->ik', weights, reflectance[tri])
        energy = np.einsum('ij,ijk->ik', weights, total[tri + W*H])
        x, y, z = (origin[ids] + D[ids] * hit['tfar'][ids, None]).T
        ground = (y > .05) & (y < .603) & (z >= 0) & (z < 30)
        chart = (ppm*z).astype('i').clip(0, 599)*W + ((x+12)*ppm).astype('i').clip(0, W-1)
        energy[ground] = total[chart[ground]]
        # The sky and land beyond this model have no permanent planting.
        # Relative diffuse radiance, with separate daylight and wick terms.
        sunlit = np.where(D[:, 1, None] > 0, np.array([[.65, .84, 1.02]], 'f'),
                          np.array([[.145, .115, .086]], 'f'))
        sunlit += .27*np.exp(-np.abs(D[:, 1:2])*9.)
        lamplit = np.zeros_like(sunlit)
        sunlit[ids] = rho*(.16 + 1.76*energy[:, :3])
        lamplit[ids] = rho*energy[:, 3, None]*np.array([[.105, .045, .017]], 'f')
        assert len(ids) > .14*len(D) and np.isfinite(lamplit).all()
        for row0, values in [(0, sunlit), (100, lamplit)]:
            encoded = np.sqrt(np.clip(values/1.5, 0, 1)).reshape(100, 192, 3)
            probes[row0:row0+100, n*192:(n+1)*192] = np.uint8(encoded*255+.5)
    del geometry
    return probes


# The direct term is diffuse sky irradiance plus scalar flux from lamps.
# Apply the same transport operator twice for indirect colour and occlusion.
primary = direct[:, [0, 0, 0, 1]].copy()
one = gather(primary, 32)
print('First bounce', np.quantile(one, [.05, .50, .99], axis=0).round(4), flush=True)
two = gather(one, 16)
print('Second bounce', np.quantile(two, [.05, .50, .99], axis=0).round(4), flush=True)
total = primary + one + two
assert np.isfinite(total).all() and total.min() >= 0
assert direct[500*W+240, 0] > direct[120*W+240, 0] + .3
assert one[:, 0].mean() > .009 and .0001 < two[:, 0].mean() < one[:, 0].mean()
assert total[280*W:450*W, 3].mean() > 2*total[530*W:588*W, 3].mean()
height = (count + W-1) // W
packed = np.zeros((height, W*2, 3), 'u1')
# Pack reflected RGB separately from sky access, all lamp paths and local
# visibility. All terms use linear data. Keep extra precision near zero.
for i, values in enumerate([np.sqrt((one[:, :3]+two[:, :3])/.65),
                            np.column_stack((direct[:, 0], np.sqrt(total[:, 3]/48.), direct[:, 2]))]):
    block = np.zeros((height*W, 3), 'u1')
    block[:count] = np.uint8(np.clip(values, 0., 1.)*255+.5)
    packed[:, W*i:W*(i+1)] = block.reshape(height, W, 3)
packed = np.concatenate([packed, surroundings()])
staged = ROOT / '.cache/devicourt/bake.webp'
Image.fromarray(packed).save(staged, lossless=True, method=5)
staged.replace(target)
print(target, target.stat().st_size, hashlib.sha256(target.read_bytes()).hexdigest())
