"""Read-only crop measurements on local files, no reference copies are written."""
from argparse import ArgumentParser
from pathlib import Path

import numpy as np
from PIL import Image

args = ArgumentParser()
args.add_argument('--nandi', type=Path, help='Optional prem-nandi reference image')
args.add_argument('--sarpa', type=Path, help='Optional sojourn-sarpa reference image')
files = args.parse_args()

home = Path('.cache/garden/review')
cases = {
    'archive': (files.nandi, (800, 600), {
        'upper right crown': (607, 87, 790, 177),
        'left crown': (85, 139, 331, 205),
        'lower stems': (90, 205, 278, 307),
        'young tree': (642, 318, 719, 385),
    }),
    'gate': (files.sarpa, (735, 552), {
        'trunks': (196, 261, 315, 376),
        'path margin': (450, 267, 546, 379),
    }),
}
for key, (photo, size, areas) in cases.items():
    print(key)
    images = {tag: home/tag/(key+'.png') for tag in ('before', 'after')}
    if photo is not None:
        images['photo'] = photo
    for tag, path in images.items():
        with Image.open(path) as frame:
            resized = frame.convert('RGB').resize(size, Image.Resampling.LANCZOS)
        for region, box in areas.items():
            im = np.asarray(resized.crop(box), dtype=float)
            mask = im.max(2) < 197
            # Approximate luma on gamma-encoded pixels. There is no reference
            # colour chart or shared exposure for the two comparison views.
            y = im @ np.array([.2126, .7152, .0722])
            contrast = np.abs(y[:, 1:] - y[:, :-1])
            valid = mask[:, :-1] & mask[:, 1:]
            assert mask.sum() > 1000 and valid.any()
            print(tag, region, 'pixels', mask.sum(),
                  'mean', im[mask].mean(0).round(1),
                  'q', np.percentile(y[mask], [10, 50, 90]).round(1),
                  'step', round(contrast[valid].mean(), 2))
