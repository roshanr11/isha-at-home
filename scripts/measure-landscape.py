"""Measure, never repackage, the camera comparison and optional local references.

Accept the 1000x570 pond-court-photo and 1920x1080 ridge-holdout as optional
paths. See research/landscape-depth.md for source links and limitations.
"""
from argparse import ArgumentParser
from pathlib import Path

import numpy as np
from PIL import Image

FRAMES = Path(__file__).resolve().parents[1] / 'renders' / 'landscape-depth'
POND = [(208, 203, 180, 68), (575, 219, 160, 50), (106, 4, 202, 76)]
PLAZA = [(95, 408, 82, 39), (878, 427, 68, 25)]
REFERENCE = [(112, 798, 229, 88), (1662, 816, 164, 80)]


def read(path, size):
    with Image.open(path) as photo:
        assert photo.size == size, f'Unexpected size {photo.size} in {path}'
        return np.asarray(photo.convert('RGB'), dtype=np.float32)


def measure(path, boxes, size):
    data = read(path, size)
    for x, y, width, height in boxes:
        window = data[y:y+height, x:x+width]
        grey = window @ [0.213, 0.715, 0.072]
        median = np.median(window, axis=(0, 1))
        detail = np.std(np.diff(grey, axis=1))
        print(path.name, (x, y, width, height), 'median RGB', median,
              'luma SD', round(grey.std(), 2), 'horizontal difference SD', round(detail, 2))


def main():
    parser = ArgumentParser(description=__doc__)
    parser.add_argument('--pond', type=Path)
    parser.add_argument('--north', type=Path)
    args = parser.parse_args()
    if args.pond:
        measure(args.pond, POND, (1000, 570))
    if args.north:
        measure(args.north, REFERENCE, (1920, 1080))
    night = []
    for phase in ['before', 'after']:
        measure(FRAMES / f'pond-{phase}.png', POND, (1000, 570))
        measure(FRAMES / f'adiyogi-{phase}.png', PLAZA, (1000, 600))
        night.append(read(FRAMES / f'night-{phase}.png', (1000, 600)))
    diff = np.abs(night[1] - night[0])
    print('Night absolute difference per channel: mean, median, 99th percentile, maximum',
          round(diff.mean(), 3), np.percentile(diff, [50, 99, 100]))


if __name__ == '__main__':
    main()
