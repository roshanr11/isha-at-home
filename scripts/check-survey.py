"""Audit the plan and regional evidence. See research/survey.md.

Run with .venv/bin/python scripts/check-survey.py --fetch on first use.
The cache is local. Do not ship third-party imagery or classification grids.
The map summary is © OpenStreetMap contributors under ODbL 1.0.
"""
from argparse import ArgumentParser
from hashlib import sha256
from pathlib import Path
import json
import math
import re
import struct
import subprocess

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
CACHE = ROOT / '.cache' / 'survey'
PINS = {s['id']: s for s in json.loads((ROOT / 'data/landmarks.json').read_text())}
TRACKS = {s['id']: s for s in json.loads((ROOT / 'data/routes.json').read_text())}
SOURCES = json.loads((ROOT / 'data/survey-sources.json').read_text())
GEO = json.loads((ROOT / 'data/geo-sources.json').read_text())
CAMPUS = next(s for s in GEO if s['id'] == 'osm-campus')
ORIGIN = (76.7351, 10.9778)
D = np.array((109295.73, -110614.55))  # east, south metres per degree


def point(name):
    return np.array([PINS[name]['x'], PINS[name]['z']])


def verify(fetch):
    CACHE.mkdir(exist_ok=True, parents=True)
    records = SOURCES + [dict(CAMPUS, files=[dict(file='src/tour.js', sha256=CAMPUS['sha256'])])]
    for row in records:
        match = re.fullmatch(r'https://github.com/([\w.-]+/[\w.-]+)/blob/([0-9a-f]{40})/(.+)', row['url'])
        assert match and match[3] == row['files'][0]['file']
        for item in row['files']:
            file = item['file']
            path = CACHE / (row['id'] + '-' + Path(file).name)
            assert re.fullmatch(r'[\w./-]+', file) and '..' not in file
            if fetch and not path.exists():
                cmd = ['curl', '-fsS', '--max-time', '75', '--retry', '2',
                       '--max-filesize', '48000000']
                if 'bytes' in item:
                    start, end = item['bytes']
                    cmd += ['--range', f'{start}-{end}']
                url = f'https://raw.githubusercontent.com/{match[1]}/{match[2]}/{file}'
                data = subprocess.run([*cmd, url], capture_output=True, check=True).stdout
                # Some HTTP caches return a whole public binary in response
                # to a valid byte range. Retain only the documented slice.
                if 'bytes' in item and len(data) == item['size']:
                    data = data[start:end+1]
                assert sha256(data).hexdigest() == item['sha256'], file
                path.write_bytes(data)
            if not path.is_file():
                raise FileNotFoundError(f'{path} missing. Run again with --fetch.')
            assert sha256(path.read_bytes()).hexdigest() == item['sha256'], file


def chain(points):
    return np.linalg.norm(np.diff(points, axis=0), axis=1).sum()


def closest(points, line):
    """Minimum distance to any line segment for each sample point."""
    a = line[:-1]
    b = np.diff(line, axis=0)
    q = np.asarray(points)[:, None, :] - a
    t = np.clip((q * b).sum(axis=2) / (b*b).sum(axis=1), 0, 1)
    return np.linalg.norm(q - t[:, :, None]*b, axis=2).min(axis=1)


def resample(points, step=1):
    d = np.r_[0., np.cumsum(np.linalg.norm(np.diff(points, axis=0), axis=1))]
    samples = np.linspace(0, d[-1], math.ceil(d[-1] / step) + 1)
    return np.array([np.interp(samples, d, col) for col in points.T]).T


def area(points):
    x, z = points.T
    return .5 * abs(x @ np.roll(z, 1) - z @ np.roll(x, 1))


def enclosing(points):
    """Sides of the smallest footprint box aligned with any polygon edge."""
    edge = np.roll(points, -1, axis=0) - points
    u = edge / np.linalg.norm(edge, axis=1)[:, None]
    v = u[:, ::-1] * [-1, 1]
    sides = np.array([np.ptp(points @ x.T, axis=0) for x in (u, v)])
    return np.sort(sides[:, np.argmin(np.prod(sides, axis=0))])[::-1]


def bearing(vector):
    return math.degrees(math.atan2(vector[0], -vector[1])) % 360


def inside(points, polygon):
    x, z = points.T
    hit = np.zeros(len(points), dtype=bool)
    for (x0, z0), (x1, z1) in zip(polygon, np.roll(polygon, 1, axis=0)):
        if z0 != z1:
            hit ^= ((z0 > z) != (z1 > z)) & (x < x0 + (x1-x0) * (z-z0)/(z1-z0))
    return hit


def plan(write_plan=False):
    """Read only specifically identified OSM way vertices from pinned text."""
    lines = (CACHE/'osm-campus-tour.js').read_text().splitlines()
    footprints = (CACHE/'survey-ways-building-footprints.js').read_text()
    buildings = footprints.split('// OpenStreetMap building ways.')[1].split('// Roof outlines')[0]
    dome = point('dhyanalinga')

    def vertices(text):
        pairs = re.findall(r'\[(-?\d+), (-?\d+)\]', text)
        return dome + np.array(pairs, float) * [1, -1]

    def way(number, first, last):
        selected = '\n'.join(lines[first-1:last])
        assert str(number) in selected and 'Esri' not in selected
        return vertices(selected)

    west = way(1532382010, 248, 262)
    east = way(1532382011, 267, 278)
    road = way(965900325, 212, 225)
    south = way(553623269, 200, 207)
    service = way(1343276356, 320, 354)
    grass = way(639660570, 1409, 1426)
    parking = way(640475151, 1444, 1459)
    grove = way(1532382029, 1162, 1180)
    orchard = way(1532382013, 1199, 1209)
    assert [len(p) for p in (west, east, road, south, service, grass, parking, grove, orchard)] == [
        11, 10, 11, 5, 33, 12, 9, 13, 5]
    assert np.allclose(west[::-1], TRACKS['sarpa-adiyogi']['points'][-11:])
    assert np.allclose(south, TRACKS['promenade']['points'])
    assert np.allclose(west[5], east[0]) and np.allclose(east[-1], road[6])
    print('MODEL AXES AND SECONDARY OSM ROUTES')
    print('Calibrated bearings', {key:PINS[key]['bearing'] for key in ('dhyanalinga','adiyogi')})
    for label in ('nandi', 'ponds', 'suryakund'):
        vec = point(label)-dome
        print('Dome toward', label, f'{bearing(vec):.2f} degrees, {np.linalg.norm(vec):.1f} m')
    print('Approach leg from plaza', round(bearing(south[-2]-south[-1]), 2))
    rear = service[16] - service[15]
    print('Behind sculpture, normal toward south', round((bearing(rear)+90) % 360, 2))
    print('Service controls', service[15:17].tolist())
    tilt = (south[-2]-south[-1]) / (south[-2, 1]-south[-1, 1])
    apex = point('adiyogi')
    intercept = south[-1] + (apex[1]-south[-1, 1])*tilt
    print('Promenade extrapolated to sculpture, X discrepancy', round(intercept[0]-apex[0], 2))
    samples = resample(east, .1)
    lateral = closest(samples, west)
    print(f'Eastern branch {chain(east):.1f} m. Western branch to junction {chain(west[5:]):.1f} m.')
    print('East vs west nearest distance, quartiles and maximum',
          np.percentile(lateral, [25, 50, 75, 100]).round(2).tolist())
    print('East terminal to west terminal', round(np.linalg.norm(east[-1]-west[-1]), 1))
    print('Distance to Narasipuram at west and east terminals and Sarpa',
          closest([west[-1], east[-1], point('sarpa')], road).round(2).tolist())
    print('East path samples inside parking', inside(samples, parking).sum(), 'of', len(samples))
    alt = np.vstack([west[-1], east[-2::-1]])
    print('Model branch with assumed shared crossing', round(chain(alt), 1))
    print('Shared crossing to first east control', round(np.linalg.norm(alt[1]-alt[0]), 1))
    adjusted = resample(alt,.1)
    print('Adjusted centreline samples inside parking', inside(adjusted, parking).sum())
    boundary = np.vstack((parking,parking[0]))
    for name, pts in [('Raw', samples), ('Adjusted',adjusted)]:
        gaps = closest(pts,boundary)
        print(name, 'minimum parking gap',round(gaps.min(),2),'m, centres within 2 m',
              (gaps < 2.).sum(),'of',len(pts))
    print('Straight corridor right of way and public access unresolved.')
    print('Polygon areas m², Nalanda lawn / Sarpa parking / north orchard / south orchard',
          [round(area(p)) for p in (grass, parking, grove, orchard)])
    print('Candidate ground footprints, local midpoints, oriented boxes and areas')
    small = {}
    for block in buildings.split('// Way '):
        if not block.startswith(('640475144.', '640475153.', '640475155.', '1530839542.',
                                 '1530839543.', '1530839553.')):
            continue
        key = int(block.split('.')[0])
        record = buildings.split(f'// Way {key}.')[0].rsplit('// Way ', 1)[-1]
        pts = vertices(record)
        small[key] = pts.tolist()
        print(key, ((pts.min(axis=0)+pts.max(axis=0))/2).tolist(),
              enclosing(pts).round(1).tolist(), area(pts))
    assert len(small) == 6
    proposal = {
        'attribution': '© OpenStreetMap contributors, ODbL 1.0 via sadhgurum. See research/survey.md.',
        'status': 'Unverified local distances from a secondary map. All for contemporary context only.',
        'coordinates': 'x east, z south in local metres',
        'roads': {'1532382011': east.tolist(), '965900325/200973134':road.tolist()},
        'alternateBranchWithInferredFirstSegment': alt.tolist(),
        'polygons': {'640475151': parking.tolist(), '639660570': grass.tolist(),
                     '1532382029': grove.tolist(), '1532382013': orchard.tolist()},
        'unnamedBuildingFootprints': small,
    }
    (CACHE/'ways.json').write_text(json.dumps(proposal, indent=2, ensure_ascii=False)+'\n')
    # Only apply the explicitly attributed map parcels. The southern plot,
    # small footprints and road centreline are withheld for field checking.
    current = {k: proposal[k] for k in ('attribution', 'status', 'coordinates')}
    current.update({
        'sources': ['osm-campus', 'osm-anchor', 'osm'],
        'period': 'modern',
        'constructionDate': None,
        'polygons': {k: proposal['polygons'][k] for k in ('639660570', '640475151', '1532382029')},
    })
    path = ROOT/'data/plan.json'
    if write_plan:
        path.write_text(json.dumps(current, indent=2, ensure_ascii=False)+'\n')
    else:
        assert current == json.loads(path.read_text()), 'Plan differs. Review before using --write-plan.'
        assert alt.tolist() == TRACKS['east-approach']['points']
    return grove, orchard, grass, parking


def hexagons():
    """Three H3 cells. Optional h3 verifies the local lookups and areas."""
    manifest = json.loads((CACHE/'survey-hex-manifest.json').read_text())
    cells = {
        '886033b731fffff': ('dhyanalinga', 'sarpa', 'adiyogi'),
        '886033b739fffff': ('yogeshwar', 'kalabhairava'),
        '886033b735fffff': ('spanda', 'bhiksha'),
    }
    chunk = manifest['parents'].index('846033bffffffff')
    assert manifest['start'][chunk:chunk+2] == [3331792, 3334193]
    codes = struct.unpack_from('<2401H', (CACHE/'survey-hex-index.bin').read_bytes())
    # Four H3 digits below resolution 4. Resolution 8 leaves 21 unused bits.
    indices = [codes.index((int(cell, 16) >> 21) & 4095) for cell in cells]
    assert indices == [2030, 2034, 2032]
    config = json.loads((CACHE/'survey-hex-config.json').read_text())
    print('HEXAGONS', list(cells), 'in column order')
    try:
        import h3
    except ImportError:
        print('Optional H3 point-in-cell rerun skipped. Using registered H3 cell IDs.')
    else:
        for cell, markers in cells.items():
            for name in markers:
                site = PINS[name]
                assert h3.latlng_to_cell(site['lat'], site['lon'], 8) == cell
            print(cell, f"{h3.cell_area(cell, 'km^2')*100:.2f} ha", markers)
        a,b = list(cells)[:2]
        shared = set(h3.cell_to_boundary(a)) & set(h3.cell_to_boundary(b))
        edge = np.array(sorted((np.array(p[::-1])-ORIGIN).tolist() for p in shared)) * D
        assert np.allclose(edge, [[148.32,862.73],[605.01,593.27]], atol=.005)
        print('Distance to shared cell edge, Adiyogi and Yogeshwar',
              closest([point('adiyogi'),point('yogeshwar')], edge).round(2).tolist())
    for file in sorted(CACHE.glob('survey-hex-*_*.bin')):
        var = file.stem.removeprefix('survey-hex-')
        key, year = var.rsplit('_', 1)
        entry = next(v for v in config['variables'] if v['id'] == key)
        q = entry['q']['8']
        assert q['dtype'] == 'u8' and q['t'] == 'linear' and q['offset'] == 0
        values = file.read_bytes()
        assert len(values) == 2401 and all(values[i] != 255 for i in indices)
        print(entry['label'], year, [round(values[i]*q['scale']*100, 1) for i in indices])


def coverage(grove, orchard, grass, parking):
    print('COIMBATORE THEMATIC CLASSIFICATIONS')
    layers = []
    for year in range(2019, 2027):
        with Image.open(CACHE/f'survey-lulc-Coimbatore_LCO_LULC_50_{year}.tif') as img:
            assert img.size == (1878, 2646) and 4326 in img.tag_v2[34735]
            assert img.tag_v2[33922][:3] == (0, 0, 0)
            top = np.array(img.tag_v2[33922][3:5])
            step = np.array(img.tag_v2[33550][:2]) * [1,-1]
            if layers:
                assert np.array_equal(top, topleft) and np.array_equal(step, delta)
            topleft, delta = top, step
            layers.append(np.array(img.crop((174, 908, 225, 974))))
    grid = np.stack(layers, axis=-1)
    xy = np.indices(grid.shape[:2]).transpose(1, 2, 0)[:, :, ::-1]+[174.5, 908.5]
    centers = (topleft + xy.reshape(-1,2)*delta - ORIGIN) * D
    print('Grid spacing, metres', (delta*D).round(3))
    names = ('dhyanalinga','nandi','ponds','suryakund','spanda','bhiksha','alayam','adiyogi')
    for name in names:
        i, j = np.floor((point(name)/D+ORIGIN-topleft)/delta).astype(int)
        print(name, i, j, ''.join('-wtcbrs'[v] for v in grid[j-908,i-174]))
    def box(x,z,u,v):
        return np.array([[x,z],[u,z],[u,v],[x,v]])
    print('Annual counts in column order 0 no-data, water, trees, cropland, built, barren, shrub/grass')
    for label, bounds in [('North orchard',grove), ('South orchard',orchard),
                          ('Parking',parking), ('Lawn',grass),
                          ('Old north extension',box(460,-307,623,-87)),
                          ('Old west block',box(54,245,174,553)),
                          ('Old east block',box(785,134,935,695)),
                          ('West of promenade',box(90,380,380,840)),
                          ('Promenade',box(519,700,650,1100))]:
        hits = grid.reshape(-1,8)[inside(centers, bounds)]
        print(label, len(hits), 'cell centres, annual pooled counts', np.bincount(hits.flatten(), minlength=7))
    data = json.loads((CACHE/'survey-coconut-coimbatore.geojson').read_text())
    assert len(data['features']) == 9235
    print('2020 candidate labels. Whole polygons by bounding-box midpoint and approximate overlap.')
    labels = []
    for feature in data['features']:
        rings = [np.asarray(poly[:-1]) for poly in feature['geometry']['coordinates']]
        local = [(p-ORIGIN)*D for p in rings if len(p)]
        if not local:
            continue
        low, high = local[0].min(axis=0), local[0].max(axis=0)
        if (low > [1100,1250]).any() or (high < [-100,-500]).any():
            continue
        labels.append((low, high, local, feature['properties']))
    for label, bounds in [('North orchard',grove), ('South orchard',orchard),
                          ('Old north extension',box(460,-307,623,-87)),
                          ('Old west block',box(54,245,174,553)),
                          ('Old east block',box(785,134,935,695)),
                          ('West of promenade',box(30,330,430,870))]:
        found = []
        # Integrate area at 5 m intervals. The class boundaries themselves
        # are much coarser. This is a numerical integration, not a new map.
        low, high = bounds.min(axis=0), bounds.max(axis=0)
        mesh = np.meshgrid(*(np.arange(a+2.5,b,5) for a,b in zip(low,high)))
        points = np.column_stack([m.ravel() for m in mesh])
        points = points[inside(points,bounds)]
        hit = np.zeros(len(points), bool)
        for a,b,rings,r in labels:
            if (a>high).any() or (b<low).any():
                continue
            if inside((a+b)[None,:]*.5, bounds)[0]:
                found.append((r['id'], r['area_ha']))
            selected = inside(points,rings[0])
            for hole in rings[1:]:
                selected &= ~inside(points,hole)
            hit |= selected
        print(label,found,'reported ha',round(sum(a for _,a in found),4),
              'overlap ha', round(hit.sum()*.0025,2), round(hit.mean()*100,1),'%')


if __name__ == '__main__':
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--fetch', action='store_true', help='Download missing public inputs with curl')
    parser.add_argument('--write-plan', action='store_true', help='Regenerate the registered map parcels')
    args = parser.parse_args()
    verify(args.fetch)
    coverage(*plan(args.write_plan))
    hexagons()
