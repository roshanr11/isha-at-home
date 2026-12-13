"""Generate the Velliangiri triangulated surface from GLO-30 and SRTM.

Produced using Copernicus WorldDEM-30 © DLR e.V. 2010–2014 and
© Airbus Defence and Space GmbH 2014–2018 provided under COPERNICUS
by the European Union and ESA. All rights reserved.
SRTM data courtesy of the U.S. Geological Survey. Public domain geoid grids
from US NGA via PROJ-data. See research/terrain.md for coverage and assumptions.
"""
from argparse import ArgumentParser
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
from scipy.ndimage import gaussian_filter, map_coordinates
from scipy.spatial import Delaunay

ROOT = Path(__file__).resolve().parent.parent
CACHE = ROOT / ".cache" / "terrain"
URL = ("https://raw.githubusercontent.com/mathirvishnu0711/Crop_Suitability_QGIS/"
       "592f4d7477881d3dbdd5361c5be3decdfde98f73/data/processed/terrain/elevation_30m.tif")
CHECKSUM = "1b1ccc9d682e7657cfb8e27131ee32e51dc1b3a7eeb4a74e1239f1a4952016e3"
LAT, LON = 10.9778, 76.7351
STEP, HALF = 30, 400


SRTM = {
    "N10": ("f433276f01849b19020eedec1f14987dbde16afe",
            "3a67f7d47f491c3a98fa6fcd8b492be8d01ef66cb402d84b3a8bc02fb77dadaa"),
    "N11": ("a5c38fd60e8d537d7216c691836c7f39be6ed451",
            "9b5b860519d337f1b694c6acf534c34bd9f9cd6ff69b90bcb07531b993fedb11")
}
NGA = ("https://raw.githubusercontent.com/OSGeo/PROJ-data/"
       "47c9e3aab6c25ad7bd397aa715e5ced0118e57f5/us_nga/")

# Public-domain NGA EGM96 and EGM2008 undulations, mm, north to south.
# Keep the tiny windows here to avoid an 83 MB worldwide grid dependency.
# --verify-geoid re-extracts both windows and checks every entry.
GEOIDS = [
    ("us_nga_egm96_15.tif", 4, 1026, 315,
     "db493027562c9b004d7220fa881f5603adada4e1c5029b933fa7de4547b0e78d",
     [
         [-91540, -91476, -92006],
         [-92288, -92837, -93514],
         [-93295, -94141, -94583],
     ]),
    ("us_nga_egm08_25.tif", 24, 6158, 1893,
     "4191d471eefebf24091b56dbc604353cb3b8cf8cc70e448bb9ae56a272bef17a",
     [
         [-90895, -90937, -91023, -91152, -91307, -91487, -91712, -91979],
         [-91496, -91446, -91454, -91525, -91640, -91793, -91999, -92247],
         [-92007, -91869, -91834, -91902, -92028, -92182, -92363, -92568],
         [-92468, -92264, -92203, -92278, -92420, -92571, -92723, -92877],
         [-92923, -92692, -92607, -92661, -92780, -92904, -93022, -93140],
         [-93379, -93173, -93078, -93089, -93149, -93221, -93303, -93397],
         [-93818, -93675, -93591, -93560, -93557, -93576, -93625, -93693],
         [-94211, -94126, -94058, -94001, -93957, -93940, -93961, -93998],
     ]),
]


def checked(name, url, checksum):
    CACHE.mkdir(exist_ok=True, parents=True)
    path = CACHE / name
    raw = path.read_bytes() if path.exists() else urlopen(url, timeout=120).read()
    if sha256(raw).hexdigest() != checksum:
        raise ValueError(f"Unexpected GeoTIFF checksum for {name}")
    if not path.exists():
        path.write_bytes(raw)
    return path


def geoid_offsets(lon, lat, verify):
    undulations = []
    for name, scale, x, y, checksum, samples in GEOIDS:
        grid = np.asarray(samples, dtype=float)
        if verify:
            with rasterio.open(checked(name, NGA + name, checksum)) as tif:
                assert np.isclose(tif.transform.a, 1 / scale)
                assert np.allclose(tif.transform * (0.5, 0.5), (-180, 90))
                win = rasterio.windows.Window(x, y, grid.shape[1], grid.shape[0])
                np.testing.assert_array_equal(
                    np.rint(tif.read(1, window=win).astype(float) * 1000), grid)
        u, v = (lon + 180) * scale - x, (90 - lat) * scale - y
        undulations.append(map_coordinates(grid / 1000, [v, u], order=1, cval=np.nan))
    # h_ellipsoid = H96 + N96 = H08 + N08
    return undulations[0] - undulations[1]


def project_srtm(lon, lat, verify):
    tiles = {}
    for key, (commit, checksum) in SRTM.items():
        url = (f"https://raw.githubusercontent.com/fafa1899/SRTM/{commit}/"
               f"SRTM-GL1/Eurasia/{key}E076.tif")
        with rasterio.open(checked(f"{key}.tif", url, checksum)) as tif:
            assert tif.shape == (3601, 3601)
            tiles[key] = tif.read(1)
    # Pixel-is-point nodes on WGS84 at exact arc seconds. The mirror's TIFF
    # transforms describe pixel corners instead of nodes. The repeated 11°N
    # row and the in-district residual test independently check registration.
    np.testing.assert_array_equal(tiles["N11"][-1], tiles["N10"][0])
    raw = np.concatenate((tiles["N11"][:-1], tiles["N10"]))
    v, u = (12 - lat) * 3600, (lon - 76) * 3600
    h = map_coordinates(raw, [v, u], order=1, output=float, cval=np.nan)
    assert np.all((100 < h) & (h < 2700))
    shift = geoid_offsets(lon, lat, verify)
    print("EGM96 to EGM2008, min/max and centre, m:",
          np.round([shift.min(), shift.max(), shift[HALF, HALF]], 3))
    return h + shift


def project_dsm(verify=False):
    path = checked("cbe.tif", URL, CHECKSUM)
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
    supplement = project_srtm(lon, lat, verify)
    residual = (supplement - h)[valid]
    print("GLO-30 cells, SRTM cells:", valid.sum(), (~valid).sum())
    print("Overlap SRTM minus GLO-30 p5/p50/p95, std, m:",
          np.percentile(residual, [5, 50, 95]).round(3), round(residual.std(), 3))
    assert abs(np.median(residual)) < 2 and residual.std() < 6
    # Keep GLO-30 exactly on every valid observation. SRTM covers the rest.
    h = np.where(valid, h, supplement) - base
    assert np.isfinite(h).all()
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
    """First line-of-sight maximum per azimuth. Masked samples are excluded."""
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


def motion_indices(full):
    """Preserve near-horizon samples while thinning the interiors of ridges.

    This is a second index into the same packed terrain. Retain the earliest
    high-error Delatin refinements, then protect silhouettes and their neighbours
    from a range of eye points. All coordinates in metres, y up.
    """
    count, _ = struct.unpack_from("<II", full)
    vertices = np.frombuffer(full, dtype="<i2", offset=8, count=count * 5)
    xyz = vertices.reshape(-1, 5)[:, :3] * np.array([1, .1, 1])
    triangles = np.frombuffer(full, dtype="<u2", offset=8 + count * 10).reshape(-1, 3)
    eyes = [(52, 1.65, -25), (585.5, 1.65, 645), (368, 87, -41), (158, 10, -12),
            (110, 1.68, -15), (0, 2, 0), (400, 1.65, 1140), (300, 130, -240),
            (0, 5, -500), (600, 20, 0)]
    keep = np.zeros(count, dtype=bool)
    for eye in eyes:
        x, y, z = (xyz - eye).T
        bins = np.floor((np.arctan2(x, z) + np.pi) * 360 / np.pi).astype(int) % 720
        radius = np.hypot(x, z)
        slope = y / np.maximum(1, radius)
        skyline = np.zeros(720)
        np.maximum.at(skyline, bins, slope)
        keep |= (slope > skyline[bins] - .0025) & (radius > 300)
    keep[triangles[keep[triangles].any(axis=1)].ravel()] = True
    keep[:3700] = True
    keep |= (np.abs(xyz[:, 0] - 330) < 1030) & (np.abs(xyz[:, 2] - 260) < 1600)
    selected = np.flatnonzero(keep)
    tin = Delaunay(xyz[selected][:, [0, 2]])
    coarse = selected[tin.simplices[:, [0, 2, 1]]]
    return coarse.astype("<u2").tobytes()


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument("--verify-geoid", action="store_true",
                        help="Download NGA source grids and verify embedded windows")
    args = parser.parse_args()
    district, source, model, base = project_dsm(args.verify_geoid)
    valid = np.isfinite(source)
    body = triangulate(model, valid)
    print(f'Origin elevation {base:.2f} m, vertices and index count {struct.unpack("<II", body[:8])}')
    path = ROOT / 'src' / 'terrain.b64'
    path.write_bytes(b64encode(body) + b'\n')
    print(f'{path.name} SHA-256: {sha256(path.read_bytes()).hexdigest()}')
    index = motion_indices(body)
    motion = ROOT / 'src' / 'terrain-motion.b64'
    motion.write_bytes(b64encode(index) + b'\n')
    print(f'{motion.name}, {len(index)//6} triangles, SHA-256: '
          f'{sha256(motion.read_bytes()).hexdigest()}')
    checks = {'dhyanalinga': (52, 1.65, -25), 'adiyogi': (585.5, 1.65, 645)}
    report = {'origin': [LAT, LON, round(base, 2)], 'columns': [
        'azimuthTrueDeg', 'elevationDeg', 'distanceM', 'heightAboveOriginM'
    ], 'cameras': {}}
    for name, camera in checks.items():
        az = skyline(model, valid, *camera)
        delta = az[:, 1] - skyline(model, district, *camera)[:, 1]
        print(name, "bearings raised >0.5°:", (delta > .5).sum(),
              "largest change (degrees)", round(delta.max(), 3), "at", delta.argmax())
        report['cameras'][name] = {'xyz': camera, 'profile': az.round(3).tolist()}
        print(name, 'max at', az[np.argmax(az[:, 1])], 'north through west')
        print(az[::30].round(2))
    (ROOT / 'data' / 'terrain-horizon.json').write_text(json.dumps(report, separators=(',', ':')) + '\n')


if __name__ == '__main__':
    main()
