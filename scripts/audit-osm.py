"""Cross-check the interpreted public precinct with an OpenStreetMap XML extract.

Input stays local. Only named public candidates, their source IDs and horizontal
residuals are reported. No coordinates are imported into the scene by this audit.
"""
import argparse
import json
import math
from pathlib import Path
from xml.etree import ElementTree

PROJECT = Path(__file__).resolve().parents[1]
SITES = json.loads((PROJECT / 'data' / 'landmarks.json').read_text())
ALIASES = {
    'bhiksha': ['biksha hall'],
    'sarpa': ['sarpa vasal gate'],
    'adiyogi': ['adiyogi statue', 'adiyogi shiva statue', 'adi yogi'],
    'dhyanalinga': ['dhyanalinga temple', 'dhyana linga', 'dhyanalinga yogic temple'],
    'devi': ['linga bhairavi temple'],
    'reception': ['isha info center'],
}
FOOTWAYS = {'553623269', '1532382010'}


def normalized(name):
    return ''.join(c for c in name.casefold() if c.isalnum())


def compare(osm):
    # Use local E/N metres. A building outline's bbox center can differ from its
    # centroid even when both coordinates describe the same way.
    nodes = {e.get('id'): (float(e.get('lat')), float(e.get('lon')))
             for e in osm.findall('node')}
    matches = []
    ways = {}
    names = {normalized(s): p for p in SITES if p['lat'] is not None
             for s in [p['name'], *ALIASES.get(p['id'], [])]}
    for e in osm:
        if e.tag not in ('node','way'):
            continue
        tags = {t.get('k'):t.get('v') for t in e.findall('tag')}
        key = e.get('id')
        if e.tag == 'way' and key in FOOTWAYS:
            ways[key] = {k: tags.get(k) for k in ['highway', 'foot', 'access', 'surface', 'width']}
        name = normalized(tags.get('name:en') or tags.get('name') or '')
        if name not in names:
            continue
        refs = [key] if e.tag == 'node' else [nd.get('ref') for nd in e.findall('nd')]
        if not refs or any(ref not in nodes for ref in refs):
            continue
        lat, lon = zip(*(nodes[ref] for ref in refs))
        site = names[name]
        north = ((min(lat)+max(lat))/2 - site['lat'])*110614.55235
        east = ((min(lon)+max(lon))/2 - site['lon'])*109295.72707
        matches.append(dict(site=site['id'],feature=f'{e.tag}/{key}',version=e.get('version'),
                            timestamp=e.get('timestamp'),bboxOffsetM=round(math.hypot(north,east),1),
                            eastM=round(east,1),northM=round(north,1)))
    return {
        'attribution':'© OpenStreetMap contributors, ODbL 1.0. https://www.openstreetmap.org/copyright',
        'warning':'Name matches need manual inspection. Timestamps mark edits, not construction.',
        'matchedPublicFeatures':matches, 'pedestrianWayTags':ways,
        'unseenWayIDs':sorted(FOOTWAYS.difference(ways)),
    }


if __name__ == '__main__':
    parser = argparse.ArgumentParser(description=__doc__)
    parser.add_argument('xml', type=Path, help='Path to a local .osm XML map extract')
    args = parser.parse_args()
    report = compare(ElementTree.parse(args.xml).getroot())
    print(json.dumps(report,ensure_ascii=False,indent=2))
    if not report['matchedPublicFeatures'] and not report['pedestrianWayTags']:
        raise SystemExit('No matching features. Check extent, feature names and XML format.')
