"""Compare fixed rectangular means in the axial view. Reference stays local.

These are byte values in one camera, not scene luminance or accuracy scores.
Reject other frames or unknown crops instead of comparing unlike images.
"""
import hashlib
import json
import sys
from pathlib import Path
import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[1]
ref = Path(sys.argv[1])
register = json.loads((root / 'data/dhyanalinga-sources.json').read_text())
source = next(r for r in register if r['id'] == 'dh-night-axial')
assert hashlib.sha256(ref.read_bytes()).hexdigest() == source['sha256']
paths = [
    ref,
    root / 'renders/2026-12-14/axial.png',
    root / 'renders/realism/first-bake.png',
    root / 'renders/realism/approach.png',
]
def read(path):
    with Image.open(path) as frame:
        assert frame.size == (1000, 600)
        return np.array(frame.convert('RGB'))
images = list(map(read, paths))
regions = [
    ('dome',420,145,522,208),
    ('capital',96,127,176,148),
    ('left shaft',119,192,147,422),
    ('right shaft',778,172,797,398),
    ('inner shaft',623,260,644,380),
    ('roof',826,122,987,183),
    ('near relief',896,270,950,330),
    ('side wall',850,265,864,330),
    ('side aisle',827,381,897,436),
    ('walkway',345,409,645,520),
    ('low center',343,548,652,595),
    ('near shadow',764,555,856,590),
    ('opening',415,271,547,344),
]
result = {'reference':source['id'],'digest':source['sha256'],
          'renders':[str(p.relative_to(root)) for p in paths[1:]],
          'units':'Mean 8-bit sRGB, rounded. Regions in pixels from the upper left, exclusive lower-right edge.',
          'regions':[]}
for name,x,y,r,b in regions:
    values=[a[y:b,x:r].mean(axis=(0,1)).round().astype(int).tolist() for a in images]
    result['regions'].append({'name':name,'box':[x,y,r,b],
                             'reference':values[0],'previous':values[1],
                             'firstBake':values[2],'revised':values[3]})
print(json.dumps(result,ensure_ascii=False,indent=2))
