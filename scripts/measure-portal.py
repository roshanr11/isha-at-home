"""Compare registered threshold photo and 1344 x 756 fixed-camera PNGs.

Usage: .venv/bin/python scripts/measure-portal.py REFERENCE.jpg [VARIANT.png]
Reports display-referred channel means only. No photograph is written or resampled.
"""
import argparse
import hashlib
import json
from pathlib import Path

import numpy as np
from PIL import Image

root = Path(__file__).resolve().parents[1]
parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('reference', type=Path)
parser.add_argument('variant', type=Path, nargs='?')
args = parser.parse_args()
register = json.loads((root / 'data/dhyanalinga-sources.json').read_text())
source = next(r for r in register if r['id'] == 'dh-portal-close')
if hashlib.sha256(args.reference.read_bytes()).hexdigest() != source['sha256']:
    parser.error('Reference digest does not match dh-portal-close in the source register')

def read(path, size, fmt):
    with Image.open(path) as frame:
        if frame.size != size or frame.format != fmt:
            parser.error(f'Expected {fmt} {size} for {path}')
        return np.asarray(frame.convert('RGB'))

# All boxes in the 1344 x 756 camera frame, avoiding the lower-right watermark.
regions = [
    ('outer arch', 75, 23, 195, 115),
    ('inner arch', 540, 6, 787, 38),
    ('left spring', 271, 208, 341, 276),
    ('right spring', 1017, 208, 1087, 276),
    ('left wall near', 60, 322, 173, 597),
    ('right wall near', 1170, 322, 1284, 597),
    ('left wall inner', 287, 326, 347, 517),
    ('right wall inner', 1010, 326, 1070, 517),
    ('upper brick', 567, 65, 786, 121),
    ('left brick', 420, 174, 590, 248),
    ('right brick', 744, 174, 914, 248),
    ('crown', 648, 139, 689, 161),
    ('shaft', 639, 179, 696, 248),
    ('left post', 587, 350, 602, 454),
    ('right post', 742, 350, 756, 454),
    ('copper coils', 616, 322, 724, 369),
    ('center lights', 618, 374, 720, 400),
    ('left lamps', 450, 393, 557, 413),
    ('right lamps', 787, 393, 894, 413),
    ('rear band', 376, 308, 555, 338),
    ('rear wall left', 381, 346, 553, 366),
    ('rear wall right', 795, 346, 974, 366),
    ('inner floor', 404, 472, 945, 517),
    ('threshold lip', 373, 542, 974, 562),
    ('floor near lip', 399, 577, 943, 625),
    ('near floor', 401, 676, 940, 745),
    ('left floor', 254, 654, 357, 734),
    ('right floor', 997, 654, 1100, 734),
]
ref = read(args.reference, (1920, 1080), 'JPEG')
paths = {'revised': root / 'renders/realism/threshold.png'}
if args.variant:
    paths['variant'] = args.variant
images = {key: read(path, (1344, 756), 'PNG') for key, path in paths.items()}

def means(frame, box):
    x, y, right, bottom = box
    return frame[y:bottom, x:right].mean(axis=(0, 1)).round().astype(int).tolist()

result = {
    'reference': source['id'], 'digest': source['sha256'],
    'renders': {key: str(path.relative_to(root) if path.is_relative_to(root) else path)
                for key, path in paths.items()},
    'units': 'Mean 8-bit sRGB, rounded. Upper-left origin, exclusive lower-right edges. '
             'Reference boxes use nearest edges at 10/7 scale. These are not linear luminances.',
    'regions': [],
}
for name, *box in regions:
    ref_box = [round(v * 10 / 7) for v in box]
    row = {'name': name, 'box': box, 'referenceBox': ref_box, 'reference': means(ref, ref_box)}
    for key, frame in images.items():
        row[key] = means(frame, box)
    result['regions'].append(row)
print(json.dumps(result, ensure_ascii=False, indent=2))
