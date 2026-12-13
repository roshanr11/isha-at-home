"""Generate the Velliangiri triangulated surface from a Copernicus GLO-30 extract.

Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and
© Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS
by the European Union and ESA. All rights reserved. See research/terrain.md.
"""
from base64 import b64encode
from hashlib import sha256
import json
import math
from pathlib import Path
import struct
from urllib.request import urlopen

import numpy as np
from pydelatin import Delatin
from pyproj import Transformer
import rasterio
from scipy.ndimage import distance_transform_edt, gaussian_filter, map_coordinates

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / ".cache" / "terrain"
URL = ("https://raw.githubusercontent.com/mathirvishnu0711/Crop_Suitability_QGIS/"
       "592f4d7477881d3dbdd5361c5be3decdfde98f73/data/processed/terrain/elevation_30m.tif")
CHECKSUM = "1b1ccc9d682e7657cfb8e27131ee32e51dc1b3a7eeb4a74e1239f1a4952016e3"
LAT, LON = 10.9778, 76.7351
STEP, HALF = 30, 400


def project_dsm():
    CACHE.mkdir(exist_ok=True, parents=True)
    path = CACHE / "cbe.tif"
    raw = path.read_bytes() if path.exists() else urlopen(URL, timeout=90).read()
    if sha256(raw).hexdigest() != CHECKSUM:
        raise ValueError("Unexpected GeoTIFF checksum")
    if not path.exists():
        path.write_bytes(raw)
    # Match src/geo.ts. Array rows increase south, columns east.
    f = 1 / 298.257223563
    e2 = f * (2 - f)
    phi = math.radians(LAT)
    w = math.sqrt(1 - e2 * math.sin(phi) ** 2)
    a = 6378137 * math.pi / 180
    z, x = (np.indices((HALF * 2 + 1,) * 2) - HALF) * STEP
    lon = LON + x / (a * math.cos(phi) / w)
    lat = LAT - z / (a * (1 - e2) / w ** 3)
    with rasterio.open(path) as dsm:
        assert dsm.crs.to_epsg() == 32643
        easting, northing = Transformer.from_crs(
            'EPSG:4326', dsm.crs, always_xy=True).transform(lon, lat)
        u, v = ~dsm.transform * (easting, northing)
        raster = dsm.read(1)
        # Sea level samples represent an incomplete clip along the admin boundary.
        raster[raster < 100] = np.nan
        h = map_coordinates(raster, [v - 0.5, u - 0.5], order=1, cval=np.nan)
    valid = np.isfinite(h)
    assert valid[HALF, HALF] and 460 < h[HALF, HALF] < 495
    base = float(h[HALF, HALF])
    # Fill the outside only to compute filters stably. Discard out-of-bounds faces.
    h = h[tuple(distance_transform_edt(~valid, return_distances=False,
                                       return_indices=True))] - base
    radius = np.hypot(np.maximum(0, np.abs(x - 330) - 690),
                      np.maximum(0, np.abs(z - 260) - 1260))
    t = np.clip(radius / 330, 0, 1)
    blend = t * t * (3 - 2 * t)
    # Flatten the walkable site, retaining the close western spur beyond the gate.
    # Tangent-plane Earth curvature correction, omitting atmospheric refraction.
    corrected = h - (x ** 2 + z ** 2) / (2 * 6371000)
    model = blend * corrected - (1 - blend) * 0.2
    return valid, corrected, model, base


def skyline(grid, valid, x, y, z, step=1):
    """First line-of-sight maximum per azimuth. Missing district data is excluded."""
    bearings = np.arange(0, 360, step)
    dist = np.arange(315, 14500, 12.0)[:, None]
    row = HALF + (z - np.cos(np.radians(bearings)) * dist) / STEP
    col = HALF + (x + np.sin(np.radians(bearings)) * dist) / STEP
    elev = map_coordinates(np.where(valid, grid, np.nan), [row, col], order=1, cval=np.nan)
    angles = np.degrees(np.arctan2(elev - y, dist))
    index = np.nanargmax(angles, axis=0)
    return np.column_stack((bearings, angles[index, np.arange(len(index))],
                            dist[index, 0], elev[index, np.arange(len(index))]))


def triangulate(grid, valid):
    # Force more detail into the near hillside and protect the walkable plane.
    row, col = np.indices(grid.shape)
    r = np.hypot(row - HALF, col - HALF) * STEP
    factor = 1 + 4 * np.exp(-(r / 1800) ** 2)
    contours = np.where(grid == -0.2, -25., grid * factor)
    tin = Delatin(np.where(valid, contours, -60).astype('float32'), max_error=6)
    cols, rev_rows, _ = tin.vertices.T.astype('int32')
    rows = HALF * 2 - rev_rows
    # Reverse the northing axis to Three.js Z. Delatin winding then faces +Y.
    triangles = tin.triangles
    keep = np.all(valid[rows, cols][triangles], axis=1)
    vertices, remap = np.unique(triangles[keep].flatten(), return_inverse=True)
    assert len(vertices) < 65536
    rows = rows[vertices]
    cols = cols[vertices]
    heights = grid[rows, cols]
    # Broad concavities get less skylight. Use the native field for slope, avoiding
    # visible faceting along long triangles of the adaptive mesh.
    smooth = gaussian_filter(grid, 0.8)
    ambient = np.clip((smooth - gaussian_filter(grid, 5)) * 0.015, -0.56, 0.32)
    dz, dx = np.gradient(smooth, STEP)
    def normal_data(key):
        return np.clip(np.round(key[rows, cols] * 64), -127, 127).astype('i1')
    points = np.empty((len(vertices), 10), dtype='u1')
    points[:, :6].view('<i2')[:] = np.column_stack(((cols - HALF) * STEP,
                                                   np.round(heights * 10),
                                                   (rows - HALF) * STEP))
    points[:, 6:9] = np.column_stack((normal_data(-dx), normal_data(-dz),
                                      normal_data(ambient)))
    points[:, 9] = 0
    body = struct.pack('<II', len(points), len(remap)) + points.tobytes() + remap.astype('<u2').tobytes()
    return body


def main():
    valid, source, model, base = project_dsm()
    body = triangulate(model, valid)
    print(f'Origin elevation {base:.2f} m, vertices and index count {struct.unpack("<II", body[:8])}')
    path = ROOT / 'src' / 'terrain.b64'
    path.write_bytes(b64encode(body) + b'\n')
    print(f'{path.name} SHA-256: {sha256(path.read_bytes()).hexdigest()}')
    checks = {'dhyanalinga': (52, 1.65, -25), 'adiyogi': (585.5, 1.65, 645)}
    report = {'origin': [LAT, LON, round(base, 2)], 'columns': [
        'azimuthTrueDeg', 'elevationDeg', 'distanceM', 'heightAboveOriginM'
    ], 'cameras': {}}
    for name, camera in checks.items():
        az = skyline(model, valid, *camera)
        report['cameras'][name] = {'xyz': camera, 'profile': az.round(3).tolist()}
        print(name, 'max at', az[np.argmax(az[:, 1])], 'north through west')
        print(az[::30].round(2))
    (ROOT / 'data' / 'terrain-horizon.json').write_text(json.dumps(report, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    main()
