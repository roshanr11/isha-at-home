"""Compare measured photo horizons against the shipping DEM and two independent grids.

Local data only. See research/skyline-audit.md for the instruments and limitations.
"""

import argparse
import base64
from hashlib import sha256
import json
from pathlib import Path
import runpy
import struct

import numpy as np
import rasterio
from pyproj import Geod, Transformer
from scipy.ndimage import map_coordinates

ROOT = Path(__file__).resolve().parents[1]
src = runpy.run_path(str(ROOT / "scripts/generate-terrain.py"))
surface = runpy.run_path(str(ROOT / "scripts/check-motion-terrain.py"))["silhouette"]
read = lambda name: json.loads((ROOT / name).read_text())
january = read("renders/sojourn/registration.json")["fitsBeforeOnly"]
controls = read("renders/steel/registration.json")["views"]
image_size = (3200, 2135)
x_jan = np.array([48, 164, 292, 422, 2820, 2920, 3060, 3150])
# Conservative diagnostic line through apparent background above the trees,
# not an inferred location of the crest. See the caveat in the report.
floor = 1800
# Manual readings on unobstructed sides, native pixels, origin upper left.
sights = {
    "front": runpy.run_path(str(ROOT / "scripts/fit-skyline.py"))["front"],
    "east": np.array(
        [
            (0, 342),
            (25, 341),
            (46, 342),
            (72, 344),
            (105, 354),
            (116, 353),
            (130, 342),
            (153, 343),
            (174, 345),
            (194, 342),
            (217, 347),
            (240, 344),
            (271, 346),
            (306, 345),
            (345, 343),
            (379, 346),
            (412, 349),
            (428, 352),
            (703, 366),
            (741, 366),
            (775, 368),
            (811, 366),
            (840, 365),
            (869, 362),
            (899, 359),
        ]
    ),
    "west": np.array(
        [
            (0, 966),
            (30, 970),
            (65, 982),
            (90, 982),
            (132, 980),
            (165, 979),
            (196, 981),
            (230, 988),
            (285, 995),
            (330, 1003),
            (378, 1009),
            (425, 1013),
            (465, 1017),
            (1670, 1094),
            (1700, 1077),
            (1718, 1065),
            (1760, 1061),
            (1802, 1057),
            (1850, 1062),
            (1898, 1076),
            (1935, 1077),
            (1961, 1091),
            (1994, 1109),
        ]
    ),
}


def camera(pose, size):
    x, y, z, u, v, angle, *more = pose
    yaw = np.arctan2(x - u, z)
    pitch = np.arctan2(v - y, np.hypot(x - u, z))
    dx, dy = more[:2] if more else (0, 0)
    return dict(
        width=size[0],
        height=size[1],
        pose=[x + 585.5, y, z + 599.5, pitch, yaw, angle],
        cx=size[0] / 2 + dx,
        cy=size[1] / 2 + dy,
        focal=0.5 * size[1] / np.tan(np.radians(0.5 * angle)),
    )


def ray(cam, x, y):
    """Azimuth clockwise from true north and altitude of a pixel ray."""
    pitch, yaw = cam["pose"][3:5]
    u = (x - cam["cx"]) / cam["focal"]
    v = (cam["cy"] - y) / cam["focal"]
    forward = np.cos(pitch) - v * np.sin(pitch)
    azimuth = np.arctan2(u, forward) - yaw
    elevation = np.arctan2(np.sin(pitch) + v * np.cos(pitch), np.hypot(u, forward))
    return np.degrees(azimuth), np.degrees(elevation)


def loaded_mesh():
    data = base64.b64decode((ROOT / "src/terrain.b64").read_bytes())
    n, _ = struct.unpack_from("<II", data)
    xyz = np.frombuffer(data, "<i2", count=5 * n, offset=8).reshape(-1, 5)[:, :3] * np.array([1, 0.1, 1])
    triangles = np.frombuffer(data, "<u2", offset=8 + 10 * n).reshape(-1, 3)
    return xyz, triangles


def skyline(mesh, cam, cols):
    rows = surface(*mesh, cam, 1)
    dx = cam["cx"] - cam["width"] / 2
    return np.interp(cols - dx, np.arange(len(rows)), rows) + cam["cy"] - cam["height"] / 2


def array(values, digits=2):
    return np.asarray(values, dtype=float).round(digits).tolist()


def read_grid(name, digest):
    path = ROOT / ".cache/terrain" / name
    if sha256(path.read_bytes()).hexdigest() != digest:
        raise ValueError("Wrong raster file " + name)
    with rasterio.open(path) as srcfile:
        return srcfile.read(1), srcfile.transform


def another_site(folder):
    """Check an alternate-site hypothesis without assigning the target photo."""
    from PIL import Image

    path = folder / "amit.jpg"
    if (
        sha256(path.read_bytes()).hexdigest()
        != "0ae90adab50351372564a74e34a484f4a4c04c8e1e21f6f99b7a61868dd27f5a"
    ):
        raise ValueError("Unexpected location control")
    with Image.open(path) as photo:
        gps = photo.getexif().get_ifd(34853)

    def decimal(dms):
        return sum(float(v) / 60**i for i, v in enumerate(dms))

    assert gps[1] == "N" and gps[3] == "E"
    lat, lon = decimal(gps[2]), decimal(gps[4])
    terrain = folder / "N13.tif"
    if (
        sha256(terrain.read_bytes()).hexdigest()
        != "faf4b8508f757ccaa992c82e5743f03316d3474a6d32e014782bfcf0b997c43a"
    ):
        raise ValueError("Unexpected N13E077 tile")
    with rasterio.open(terrain) as tile:
        data = tile.read(1)

    def sample(lo, la):
        return map_coordinates(
            data, [(14 - la) * 3600, (lo - 77) * 3600], order=1, cval=np.nan, output=float
        )

    ground = sample(np.array([lon]), np.array([lat]))[0]
    bearings = np.arange(230, 311, 5)
    az, r = np.broadcast_arrays(bearings[:, None], np.arange(150, 10001, 15))
    lo, la, _ = Geod(ellps="WGS84").fwd(np.full(r.shape, lon), np.full(r.shape, lat), az, r)
    h = sample(lo, la)
    elev = np.degrees(np.arctan2(h - ground - 1.65 - r**2 / (2 * 6371000), r))
    index = np.arange(len(bearings)), np.argmax(elev, axis=1)
    return dict(
        lonLat=array([lon, lat], 6),
        recordedHeadingDeg=float(gps[17]),
        headingReference=gps[16],
        groundM=round(float(ground), 2),
        bearingAltitudeRange=array(np.c_[bearings, elev[index], r[index]], 3),
    )


def optical_distance(crest, ground):
    """Green-channel attenuation from the valley shader, without additive airlight."""
    a, alt, d, h = crest.T
    dy = h - ground - d**2 / (2 * 6371000)
    path = np.hypot(d, dy)
    sun = np.radians(247.69083)
    alpha = np.radians(alt)
    mu = np.cos(alpha) * np.cos(np.radians(a) - sun) * np.cos(np.radians(-3.91845)) + np.sin(
        alpha
    ) * np.sin(np.radians(-3.91845))
    glare = np.maximum(0, mu) ** 10
    result = {}
    for name, density, scale in [("clear", 0.00024, 1220), ("rain", 0.00115, 372), ("mist", 0.0018, 74)]:
        air = np.exp(-2.1678 / scale) * (1 - np.exp(-dy / scale)) / (dy / scale)
        dust = (0.000023 + 0.000012 * glare + (density - 0.00024) * 0.84) * air + 0.000067 * (
            density > 0.00024
        )
        gas = 0.000016 * np.exp(-(2.1678 + 0.5 * dy) / 8000)
        result[name] = array(np.exp(-(dust + gas) * path), 3)
    result["uniformExtinctionPerKmFor5pct"] = array(-np.log(0.05) / path * 1000, 3)
    return result


def sample_grids(cam, mesh):
    """Trace rays in WGS84, independently of the local engineering grid."""
    geo = Geod(ellps="WGS84")
    x, y, z = cam["pose"][:3]
    lon0, lat0 = src["LON"], src["LAT"]
    lon, lat, _ = geo.fwd(lon0, lat0, np.degrees(np.arctan2(x, -z)), np.hypot(x, z))
    origin = np.array([[lon0, lat0], [lon, lat]]).T
    cbe, transform = read_grid("cbe.tif", src["CHECKSUM"])
    cbe[cbe < 100] = np.nan
    projected = Transformer.from_crs("EPSG:4326", "EPSG:32643", always_xy=True)

    def cop(longitude, latitude):
        u, v = ~transform * projected.transform(longitude, latitude)
        return map_coordinates(cbe, [v - 0.5, u - 0.5], order=1, cval=np.nan, output=float)

    north = read_grid("N11.tif", src["SRTM"]["N11"][1])[0]
    south = read_grid("N10.tif", src["SRTM"]["N10"][1])[0]
    np.testing.assert_array_equal(north[-1], south[0])
    srtm = np.concatenate((north[:-1], south))

    def radar(longitude, latitude):
        u, v = (longitude - 76) * 3600, (12 - latitude) * 3600
        return map_coordinates(srtm, [v, u], order=1, cval=np.nan, output=float)

    c0, c1 = cop(*origin)
    s0, s1 = radar(*origin)
    delta = src["geoid_offsets"](*origin, False)
    # Each grid uses its own measured plaza surface as a reference. Also
    # report the small EGM96/2008 difference in the region of overlap.
    result = dict(
        lonLat=array([lon, lat], 7),
        glo30OriginPlazaM=array([c0, c1]),
        srtmOriginPlazaM=array([s0, s1]),
        egm96To08M=array(delta, 3),
    )
    angles = np.arange(-750, 751) / 10
    radius = np.arange(350, 27501, 15)
    shape = (len(angles), len(radius))
    h_c = np.empty(shape)
    h_s = np.empty(shape)
    for first in range(0, len(angles), 64):
        rows = slice(first, first + 64)
        a, d = np.broadcast_arrays(angles[rows, None], radius[None, :])
        lo, la, _ = geo.fwd(np.full(a.shape, lon), np.full(a.shape, lat), a, d)
        h_c[rows] = cop(lo, la)
        h_s[rows] = radar(lo, la)
    assert np.isfinite(h_s).all()
    curvature = radius**2 / (2 * 6371000)

    def crests(data, datum):
        theta = np.degrees(np.arctan2(data - curvature - datum - y, radius))
        hit = np.nanargmax(theta, axis=1)
        idx = np.arange(len(angles)), hit
        return np.c_[angles, theta[idx], radius[hit], data[idx]]

    c = crests(h_c, c1)
    s = crests(h_s, s1)
    rows = np.rint((np.arange(-40, 41, 5) + 75) * 10).astype(int)
    diff = np.abs(c[350:1151, 1] - s[350:1151, 1])
    result.update(
        crestColumns=["trueAzDeg", "altDeg", "rangeM", "heightM"],
        copernicus=array(c[rows], 3),
        srtm=array(s[rows], 3),
        gridAngularAbsMedianP95Max=array(np.percentile(diff, [50, 95, 100]), 3),
    )
    # Along each tested direction, derive the lowest eye elevation clearing
    # all foreground terrain, including any intermediate ridge.
    bearing, elev = ray(cam, x_jan, floor)
    k = np.rint((bearing + 75) * 10).astype(int)
    top = np.nanmax(h_c[k] - curvature - np.tan(np.radians(elev[:, None])) * radius, axis=1)
    required = top - c1 - y
    result.update(
        backgroundRayAz=array(bearing),
        backgroundRayAlt=array(elev),
        plazaLiftForClearanceM=array(required),
        glo30CrestsOnRay=array(c[k], 3),
        srtmCrestsOnRay=array(s[k], 3),
    )
    az, alt = ray(cam, x_jan, skyline(mesh, cam, x_jan))
    result.update(
        modelAz=array(az, 3),
        modelAltDeg=array(alt, 3),
        modelMinusRawCopDeg=array(alt - np.interp(az, angles, c[:, 1]), 3),
        modelMinusRawSrtmDeg=array(alt - np.interp(az, angles, s[:, 1]), 3),
        transmission=optical_distance(c[k], c1 + y),
    )
    # The campus itself is flattened in the renderer. Isolate that decision
    # from curvature, geoid, clipping and independent sampling.
    extent = (np.abs(x + radius * np.sin(np.radians(angles[:, None]))) <= 12000) & (
        np.abs(z - radius * np.cos(np.radians(angles[:, None]))) <= 12000
    )
    clip = crests(np.where(extent, h_s, np.nan), s1)
    result["srtmExtendedMinusClippedDeg"] = array(s[k, 1] - clip[k, 1], 3)
    result["unflattenedMinusFlatDeg"] = array(c[k, 1] - crests(h_c, c0)[k, 1], 3)
    result["curvatureDeg"] = array(crests(h_c + curvature, c1)[k, 1] - c[k, 1], 3)
    result["crestDetails"] = []
    for low, high in [(-35, -19), (14, 27), (26, 34), (34, 42), (46, 56)]:
        sub = (angles >= low) & (angles <= high)
        mi = np.argmin if low == 26 else np.argmax
        ci = c[sub][mi(c[sub, 1])]
        si = s[sub][mi(s[sub, 1])]
        lo, la, _ = geo.fwd(lon, lat, ci[0], ci[2])
        dh = src["geoid_offsets"](np.array([lo]), np.array([la]), False)[0]
        s_here = radar(np.array([lo]), np.array([la]))[0]
        result["crestDetails"].append(
            dict(
                bounds=[low, high],
                cop=array(ci, 3),
                srtm=array(si, 3),
                copLonLat=array([lo, la], 6),
                srtmAtCopM=round(float(s_here), 2),
                deltaDatumM=round(float(dh), 2) if np.isfinite(dh) else None,
            )
        )
    return result


def landmark_residual(name):
    model = read("renders/sojourn/control-points.json")
    manual = controls[name]["manual"]
    size = controls[name]["size"]
    keys = [key for key in manual if key not in ("foot", "crest")]
    vertices = np.array([model[key] for key in keys] + model["crown"] + model["base"])
    crown = len(keys)
    foot = crown + len(model["crown"])
    bust = [i for i, key in enumerate(keys) if key not in ("finial", "leftLip", "rightLip")]

    # In the two side photographs the visible outer corner is on the rear eave.
    if name != "sojourn":
        for k in ("leftLip", "rightLip"):
            if k in keys:
                vertices[keys.index(k), 2] -= 6

    def residual(params, height_scale=1.0):
        x, y, z, u, v, fov = params
        direction = np.array([u - x, v - y, -z])
        direction /= np.linalg.norm(direction)
        right = np.cross(direction, [0.0, 1.0, 0.0])
        right /= np.linalg.norm(right)
        down = np.cross(direction, right)
        points = vertices.copy()
        points[bust, 1] *= height_scale
        points[crown:, 1] *= height_scale
        view = (points - [x, y, z]) @ np.stack([right, down, direction]).T
        focal = size[1] * 0.5 / np.tan(np.radians(fov * 0.5))
        xy = np.array(size) * 0.5 + focal * view[:, :2] / view[:, 2:]
        refs = dict(zip(keys, xy[:crown]))
        refs["crest"] = xy[crown:foot][np.argmin(xy[crown:foot, 1])]
        refs["foot"] = xy[foot:][(np.argmin if name == "west" else np.argmax)(xy[foot:, 0])]
        return np.array(
            [
                refs[k][j] - reading
                for k, obs in manual.items()
                for j, reading in enumerate(obs)
                if reading is not None
            ]
        )

    return residual


def oblique_trial(name, mesh, profile):
    """Do the independent camera offsets imply a systematic terrain error?"""
    from scipy.optimize import least_squares

    cfg = controls[name]
    residual = landmark_residual(name)
    x, z, u, v, fov = cfg["eyeX_Z_aimX_Y_vFov"]
    start = np.array([x, 1.65, z, u, v, fov])
    measurements = sights[name]

    def joint(params):
        cam = camera(params, cfg["size"])
        az, alt = ray(cam, *measurements.T)
        crest = np.interp(az, profile[:, 0], profile[:, 1], period=360)
        # Use angular differences in approximate pixels just for fitting.
        # Report in native pixel rows from the full surface at each eye.
        return np.r_[residual(params), cam["focal"] * np.radians(alt - crest)]

    fit = least_squares(
        joint, start, bounds=([-80, 0.45, 30, -30, 5, 18], [100, 4, 160, 30, 36, 80]), max_nfev=300
    )
    assert fit.success

    def measure(params):
        cam = camera(params, cfg["size"])
        y = skyline(mesh, cam, measurements[:, 0])
        return dict(
            eyeAndAimFov=array(params, 4),
            landmarkRmsPx=round(float(np.mean(residual(params) ** 2) ** 0.5), 2),
            ridgeMeanAbsPx=round(float(np.mean(np.abs(y - measurements[:, 1]))), 2),
        )

    return dict(fixed=measure(start), joint=measure(fit.x))


def stage_sensitivity(mesh):
    """Re-fit sculpture and shrine landmarks, keeping all relief out of each fit."""
    from scipy.optimize import least_squares

    residual = landmark_residual("sojourn")
    out = []
    template = np.array(january["freeField"]["pose"][:6])
    for y, scale in [
        (2.1678, 1),
        (1.65, 1),
        (0.0, 1),
        (-2.0, 1),
        (-5.0, 1),
        (2.1678, 0.9),
        (2.1678, 1.1),
    ]:
        pose = template.copy()
        pose[1] = y
        active = [0, 2, 3, 4, 5]

        def unroll(p):
            trial = pose.copy()
            trial[active] = p
            return trial

        fit = least_squares(
            lambda p: residual(unroll(p), scale),
            pose[active],
            bounds=([-6, 32, -14, 6, 25], [6, 95, 14, 35, 77]),
        )
        assert fit.success
        full = unroll(fit.x)
        c = camera(full, image_size)
        extent = skyline(mesh, c, x_jan)
        out.append(
            dict(
                eyeM=y,
                heightScale=scale,
                eyeAndAimFov=array(full, 4),
                landmarkRmsPx=round(float(np.mean(fit.fun**2) ** 0.5), 2),
                ridgeRows=array(extent),
            )
        )
    return out


def observations(images, mesh, jan):
    """Optional quantitative readout. Input photographs remain in a local cache."""
    from PIL import Image
    from scipy.ndimage import gaussian_filter1d

    records = {}
    files = {
        "front": ("kovai-front.jpg", "2c4a3c0af3bb014430f40a5321468c623e7dddb9d398efe65d059e0387a5ff26"),
        "east": ("tnxr.jpg", "daf99fcae946510e6aefe5f01f095d263c4f15f3f8da990e646c3be621fbd2ad"),
        "west": ("musk.webp", "2ce70f2f1208945551f0256c6693bb2d9383ef6f6efdc42f8fc9edf99afd3afd"),
        "january": ("jan.jpg", "2efd3ef5ac991b80015ec99c8b31143441802d394c735a7761ef06fddfdae31a"),
    }
    for key in [*files, "render", "rain"]:
        if key in files:
            path = images / files[key][0]
            if sha256(path.read_bytes()).hexdigest() != files[key][1]:
                raise ValueError("Unexpected study photo " + str(path))
        else:
            label = "match" if key == "render" else "monsoon"
            path = ROOT / f"renders/landscape-depth/twilight/after/{label}.png"
        with Image.open(path) as photo:
            rgb = np.asarray(photo.convert("RGB"))
        h, w = rgb.shape[:2]
        # Y-prime in display values, deliberately excluding the statue.
        luma = rgb @ np.array([0.2126, 0.7152, 0.0722], dtype=np.float32)
        if key in sights:
            cols, rows = sights[key].T
        else:
            cols = np.r_[48:422:8, 2820:3151:8]
            rows = skyline(mesh, jan, cols)
            cols = np.rint(cols * w / 3200).astype(int)
            rows = rows * h / 2135
        line = luma[:, cols]
        step = round(h * 0.005)
        width = max(1, step // 3)
        smooth = gaussian_filter1d(line, width, axis=0)
        drop = smooth[: -2 * step] - smooth[2 * step :]
        i = np.rint(rows).astype(int) - step
        edge = drop[i, np.arange(len(i))]
        stats = dict(
            samples=len(cols),
            stepPx=step,
            medianSignedDrop=round(float(np.median(edge)), 2),
            medianAbsEdge=round(float(np.median(np.abs(edge))), 2),
        )
        if key not in sights:
            begin, end = [round(h * f) - step for f in (0.62, 0.897)]
            hit = begin + step + np.argmax(drop[begin:end], axis=0)
            stats["medianStrongestRowNative"] = round(float(np.median(hit) * 2135 / h), 1)
            stats["strongestWithin2Percent"] = round(float(np.mean(np.abs(hit - rows) <= h * 0.02)), 3)
        records[key] = stats
    return records


def draw_chart(path, mesh, views):
    """Render a diagnostic graph from numbers only, with no image assets."""
    svg = [
        '<svg xmlns="http://www.w3.org/2000/svg" viewBox="0 0 1080 670" width="1080" height="670">',
        "<title>Adiyogi skyline observations and terrain projections</title>",
        '<rect width="1080" height="670" fill="#faf8f2"/>',
        '<g font-family="DejaVu Sans, sans-serif" fill="#233949">',
    ]

    def label(x, y, text, size=14, align="start", weight="normal"):
        svg.append(
            f'<text x="{x}" y="{y}" text-anchor="{align}" font-size="{size}" font-weight="{weight}">{text}</text>'
        )

    def line(x, y, u, v, color="#d9d9d2", width=1):
        svg.append(f'<line x1="{x}" y1="{y}" x2="{u}" y2="{v}" stroke="{color}" stroke-width="{width}"/>')

    def dot(x, y, open_sky=False):
        fill, stroke, r = ("#faf8f2", "#9b6516", 4) if open_sky else ("#ba4938", "#faf8f2", 4)
        svg.append(
            f'<circle cx="{x:.1f}" cy="{y:.1f}" r="{r}" fill="{fill}" stroke="{stroke}" stroke-width="1.6"/>'
        )

    label(38, 43, "Adiyogi at four camera angles", 26, weight="bold")
    label(39, 71, "Vertical axis shows pixel row from the top. Horizontal axis shows image width.", 15)
    line(40, 98, 64, 98, "#006c70", 3)
    label(74, 103, "Terrain model")
    dot(236, 98)
    label(248, 103, "Visible crest in photo")
    dot(468, 98, True)
    label(481, 103, "January sky check at row 1800")
    for i, (name, title, low, step) in enumerate(
        [
            ("front", "Front   ·   870 × 489", 250, 25),
            ("east", "East of axis   ·   900 × 600", 220, 40),
            ("west", "West of axis   ·   2048 × 1536", 900, 60),
            ("january", "5 January   ·   3200 × 2135", 1400, 150),
        ]
    ):
        x, y = 78 + (i % 2) * 525, 165 + 248 * (i // 2)
        w, h = 423, 163
        cam = views[name]
        width = cam["width"]

        def px(j):
            return x + w * j / (width - 1)

        def py(v):
            return y + h * (v - low) / (4 * step)

        label(x, y - 19, title, 16, weight="bold")
        for k in range(5):
            xx, yy = x + w * k / 4, y + h * k / 4
            line(x, yy, x + w, yy)
            line(xx, y, xx, y + h)
            label(x - 10, yy + 5, low + k * step, 13, "end")
            label(xx, y + h + 21, str(k * 25) + "%", 13, "middle")
        readings = sights.get(name, np.c_[x_jan, np.full(len(x_jan), floor)])
        cols = np.arange(width)
        rows = skyline(mesh, cam, cols)
        # Greyed center is unmeasured where the sculpture hides the crest.
        gap = np.argmax(np.diff(readings[:, 0]))
        a, b = readings[gap, 0], readings[gap + 1, 0]
        for start, stop, ink, stroke in [
            (0, a, "#006c70", 2.6),
            (a, b, "#a3b9b8", 1.5),
            (b, width - 1, "#006c70", 2.6),
        ]:
            samples = np.linspace(start, stop, 120).astype(int)
            d = " ".join(f"{px(j):.1f},{py(rows[j]):.1f}" for j in samples)
            svg.append(f'<polyline points="{d}" stroke="{ink}" fill="none" stroke-width="{stroke}"/>')
        for j, v in readings:
            dot(px(j), py(v), name == "january")
    label(
        38,
        646,
        "Faint segments cross the unmeasured center. The open circles mark apparent sky, not a measured January crest.",
        14,
    )
    path.write_text("\n".join(svg + ["</g></svg>", ""]))


def main():
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument("--grids", action="store_true", help="Read verified local elevation rasters")
    parser.add_argument("--photos", type=Path, help="Read local hash-checked comparison files")
    parser.add_argument("--other-site", type=Path, help="Read optional Karnataka control and N13E077")
    parser.add_argument("--chart", type=Path, help="Write the skyline comparison chart to an SVG")
    args = parser.parse_args()
    mesh = loaded_mesh()
    variants = {}
    jan = None
    for label, entry in january.items():
        cam = camera(entry["pose"], image_size)
        if label == "freeField":
            jan = cam
        y = skyline(mesh, cam, x_jan)
        pitch_change = np.arctan2(floor - cam["cy"], cam["focal"]) - np.arctan2(
            y - cam["cy"], cam["focal"]
        )
        variants[label] = dict(
            rows=array(y),
            clearanceShortfall=array(floor - y),
            samePointAdditionalTiltDeg=array(np.degrees(pitch_change), 3),
        )
    assert jan is not None
    out = dict(januaryColumns=x_jan.tolist(), diagnosticRow=floor, january=variants, reference={})
    cameras = {"january": jan}
    for view, sample in sights.items():
        if view == "front":
            cam = camera([0, 1.65, 49.1, 0.35, 13.99, 44.41], (870, 489))
        else:
            cfg = controls[view]
            x, z, u, v, fov = cfg["eyeX_Z_aimX_Y_vFov"]
            cam = camera([x, 1.65, z, u, v, fov], cfg["size"])
        cameras[view] = cam
        predicted = skyline(mesh, cam, sample[:, 0])
        residual = predicted - sample[:, 1]
        az, alt = ray(cam, sample[:, 0], sample[:, 1])
        out["reference"][view] = dict(
            bearing=round(float(np.degrees(-cam["pose"][4])), 3),
            observedXY=sample.tolist(),
            observedAz=array(az),
            observedAlt=array(alt),
            predictedY=array(predicted),
            meanAbsPx=round(float(np.abs(residual).mean()), 2),
            medianPx=round(float(np.median(residual)), 2),
            removeMedianMeanAbsPx=round(float(np.abs(residual - np.median(residual)).mean()), 2),
        )
    # Stress the assumed plaza bearing without changing terrain or perspective.
    p = np.asarray(read("data/terrain-horizon.json")["cameras"]["adiyogi"]["profile"])
    az, alt = ray(jan, x_jan, floor)
    shifts = np.arange(-150, 151) / 10
    v = np.interp(az[None, :] + shifts[:, None], p[:, 0], p[:, 1], period=360)
    out["axisStress"] = dict(
        offsetDeg=[-15, 15],
        lowestRidgeAltDeg=array(v.min(axis=0), 3),
        worstObstructionAtBestHeadingDeg=round(float((v - alt).max(axis=1).min()), 3),
    )
    out["obliqueSensitivity"] = {name: oblique_trial(name, mesh, p) for name in ("east", "west")}
    out["stage"] = stage_sensitivity(mesh)
    if args.photos:
        out["photometry"] = observations(args.photos, mesh, jan)
    if args.grids:
        out["grids"] = sample_grids(jan, mesh)
    if args.other_site:
        out["karnataka"] = another_site(args.other_site)
    if args.chart:
        draw_chart(args.chart, mesh, cameras)
    print(json.dumps(out, indent=2, allow_nan=False))


if __name__ == "__main__":
    main()
