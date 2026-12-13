"""Compare the full and movement indices in image space using the same lens."""

from base64 import b64decode
import json
from pathlib import Path
import struct

import numpy as np

ROOT = Path(__file__).resolve().parent.parent


def silhouette(xyz, triangles, camera, scale):
    x, y, z, pitch, yaw, fov = camera['pose']
    width, height = round(scale * camera['width']), round(scale * camera['height'])
    u, v, w = (xyz - [x, y, z]).T
    forward = -u * np.sin(yaw) - w * np.cos(yaw)
    depth = forward * np.cos(pitch) + v * np.sin(pitch)
    right = u * np.cos(yaw) - w * np.sin(yaw)
    up = v * np.cos(pitch) - forward * np.sin(pitch)
    focal = .5 * height / np.tan(np.radians(.5 * fov))
    # Intersect edges with pixel columns in homogeneous coordinates. For each
    # directed edge the first endpoint must project left of the column and
    # the second right of it. A negative depth reverses that inequality.
    start = triangles.ravel()
    stop = np.roll(triangles, -1, axis=1).ravel()
    column = (width - 1) / 2
    right *= focal
    pixel = right / np.where(depth == 0, 1.e-12, depth) + column
    lo = np.maximum(np.where(depth[start] > 0, pixel[start], 0.),
                    np.where(depth[stop] < 0, pixel[stop], 0.))
    hi = np.minimum(np.where(depth[start] < 0, pixel[start], width - 1.),
                    np.where(depth[stop] > 0, pixel[stop], width - 1.))
    lo = np.maximum(lo, 0.)
    hi = np.minimum(hi, width - 1.)
    count = np.maximum(0., 1. + np.floor(hi) - np.ceil(lo)).astype(int)
    used = np.flatnonzero(count)
    edges = np.repeat(used, count[used])
    offsets = np.cumsum(count[used]) - count[used]
    ix = np.arange(len(edges)) - np.repeat(offsets, count[used]) + np.ceil(lo[edges]).astype(int)
    a, b = start[edges], stop[edges]
    left = right[a] - (ix - column) * depth[a]
    opposite = right[b] - (ix - column) * depth[b]
    t = left / np.where(left == opposite, 1.e-12, left - opposite)
    d = (1 - t) * depth[a] + t * depth[b]
    h = (1 - t) * up[a] + t * up[b]
    visible = d > .092
    result = np.full(width, np.inf)
    np.minimum.at(result, ix[visible], height/2 - focal * h[visible] / d[visible])
    return result


def main():
    packed = b64decode((ROOT/'src/terrain.b64').read_bytes())
    count, _ = struct.unpack_from('<II', packed)
    points = np.frombuffer(packed, dtype='<i2', offset=8, count=5*count).reshape(-1, 5)
    xyz = points[:, :3] * np.array([1, .1, 1])
    full = np.frombuffer(packed, dtype='<u2', offset=8+10*count).reshape(-1, 3)
    alternate = b64decode((ROOT/'src/terrain-motion.b64').read_bytes())
    motion = np.frombuffer(alternate, dtype='<u2').reshape(-1, 3)
    a, b, c = xyz[motion].transpose(1, 0, 2)
    assert np.all(np.cross(b-a, c-a)[:, 1] > 0)
    print(f'{len(full)} surface triangles, {len(motion)} during motion')
    cameras = json.loads((ROOT/'renders/landscape-depth/review.json').read_text())
    for name in ('hill', 'early', 'pond', 'adiyogi', 'southwest'):
        # Use a full-width screen sampling to test the more demanding case.
        # At runtime the low-end moving framebuffer uses 48% per dimension.
        camera = cameras[name]
        high = silhouette(xyz, full, camera, 1)
        low = silhouette(xyz, motion, camera, 1)
        diff = np.abs(high - low)
        print(name, 'mean, max px at 1x', round(diff.mean(), 4), round(diff.max(), 4))
        assert np.isfinite(diff).all()
        if name == 'hill':
            assert diff.max() < 1.
        small = np.abs(silhouette(xyz, full, camera, .48) -
                       silhouette(xyz, motion, camera, .48))
        print(name, 'mean, max px in motion', round(small.mean(), 4), round(small.max(), 4))
        assert small.max() < 1.


if __name__ == '__main__':
    main()
