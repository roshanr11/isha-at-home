"""Compare fixed surfaces in two exports, with no imagery as an input.

Run node scripts/devicourt.mjs geometry with and without --baseline first.
A first-hit difference measures change to a previous model, never accuracy
to the building. Columns, ceiling, walls and lamps share the same frame.
"""
import base64
import json
from pathlib import Path

import numpy as np
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
from PIL import Image

root = Path(__file__).resolve().parents[1]
cache = root / '.cache/devicourt'


def load(path):
    raw = json.loads(path.read_text())
    meshes = []
    count = 0
    for surface in raw['surfaces'].values():
        i = np.frombuffer(base64.b64decode(surface['indices']), '<u4')
        p = np.frombuffer(base64.b64decode(surface['positions']), '<f4').reshape(-1, 3)
        assert count == surface['offset']
        count += len(p)
        meshes.append(p[i].reshape(-1, 3, 3))
    tri = np.concatenate(meshes)
    scene = EmbreeScene()
    geometry = TriangleMesh(scene, tri)
    print(path.parent.name, raw['digest'], len(tri), 'triangles')
    return scene, geometry, tri, raw, count


old = load(cache/'baseline/geometry.json')
new = load(cache/'geometry.json')
assert old[3]['floor'] == new[3]['floor'] and old[3]['lamps'] == new[3]['lamps']
image = Image.open(root/'public/materials/devicourt.webp')
assert image.size == (960, 1304+(new[4]+479)//480)
atlas = np.asarray(image, 'f')/255.
assert atlas[-200:-100].std() > .12


def sample(chart, x, z, width, length):
    # Same chart origins and decoding as src/devi.ts. The first two
    # components are independent unitless terms, never exposure values.
    row = {'floor': 0, 'ceiling': 776}[chart] + round(z * 20)
    col = round((x + 12) * 20)
    strip = atlas[row:row+round(length * 20)]
    a = strip[:, col:col+round(width * 20)]
    b = strip[:, 480+col:480+col+round(width * 20)]
    result = np.array([b[..., 0].mean(), (a[..., 0]**2 * .65).mean(),
                       (b[..., 1]**2 * 48.).mean()])
    print(chart, (x, z), 'sky, reflected red, wick field', result.round(4))
    return result


outside = sample('floor', -1, 25, 2, 2)
inside = sample('floor', -1, 5, 2, 2)
eaves = sample('ceiling', -1, 14.2, 2, .8)
rear = sample('ceiling', -1, .6, 2, .8)
assert outside[0] > inside[0] + .62
assert eaves[0] < .03 and eaves[1] > rear[1] * 3
assert eaves[2] > rear[2] * 4

# Camera poses shared with the integrated review. The sample grid covers
# the entire field of view at half the linear resolution.
frames = {
    'front': ([3, 1.65, 30], [0, 2.6, 14], 53),
    'oblique': ([13.65, 2.19, 7.6], [8.78, 4.9, -1.54], 54),
    'portico': ([0, 2.28, 12.4], [0, 2.2, 1], 56),
    'pier': ([-3.87, 2.17, 15.73], [-2.2, 1.25, 13.02], 42),
    'overhead': ([5, 51, 24], [0, 0, 1], 54),
}
v, u = np.mgrid[:330, :550].reshape(2, -1) + .5
for name, (eye, target, vfov) in frames.items():
    look = np.subtract(target, eye)
    look = look/np.linalg.norm(look)
    right = np.cross(look, [0., 1., 0.])
    right /= np.linalg.norm(right)
    up = np.cross(right, look)
    focal = 165/np.tan(np.radians(vfov/2))
    D = look+((u-275)/focal)[:, None]*right-((v-165)/focal)[:, None]*up
    D = (D/np.linalg.norm(D, axis=1)[:, None]).astype('f')
    origin = np.tile(np.array(eye, 'f'), (len(D), 1))
    a, b = [s.run(origin, D, query='DISTANCE') for s in (old[0], new[0])]
    present = (a < 100) & (b < 100)
    disagreement = np.mean((a < 100) != (b < 100))
    shift = np.abs(a[present]-b[present])
    print(name, 'shared pixels', int(present.sum()), 'changed silhouette', round(disagreement, 6),
          'median, 95th and 99th percentiles in mm', np.quantile(shift*1000, [.5, .95, .99]).round(2))
    assert present.sum() > 9000 and disagreement < .004 and np.median(shift) < .004
