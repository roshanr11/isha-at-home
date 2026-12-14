"""Check fixed regions of dh-portal-close. Supply the rights-restricted original separately."""
from pathlib import Path
import numpy as np
from PIL import Image

# Coordinates in the 1344 x 756 test frame. Keep the stone, brick and
# paving samples away from the watermark, silhouettes and the open doorway.
regions = {
    'left edge': (6, 330, 70, 619),
    'left outer': (120, 361, 212, 584),
    'left inner': (263, 362, 346, 515),
    'right inner': (1005, 365, 1088, 520),
    'right outer': (1130, 370, 1260, 592),
    'vault': (457, 188, 607, 284),
    'soffit': (308, 64, 393, 146),
    'flags': (430, 640, 896, 750),
}

def read(path):
    with Image.open(path) as image:
        w, h = image.size
        assert w * 9 == h * 16
        pixels = np.asarray(image.convert('RGB'))
        def patch(box):
            x, y, r, b = [round(v*w/1344) for v in box]
            return pixels[y:b, x:r].mean(axis=(0,1))
        return np.array([patch(box) for box in regions.values()])


def axial(path):
    """Average the axial frame over 25 px squares before comparing tone."""
    with Image.open(path) as image:
        assert image.size == (1000, 600)
        return np.asarray(image.convert('RGB')).reshape(24, 25, 40, 25, 3).mean((1, 3))


if __name__ == '__main__':
    from argparse import ArgumentParser
    args = ArgumentParser(description=__doc__)
    args.add_argument('--axial', action='store_true', help='Use dh-night-axial at 1000 by 600')
    args.add_argument('original')
    args.add_argument('renders', nargs='+')
    options = args.parse_args()
    measure = axial if options.axial else read
    ref = measure(options.original)
    for file in options.renders:
        means = measure(file)
        diff = abs(means - ref)
        print(Path(file).name, 'mean absolute difference', round(diff.mean(), 2))
        if options.axial:
            print('   bottom 150 rows', round(diff[-6:].mean(), 2))
        else:
            for name, rgb in zip(regions, means):
                print('  ', name, *np.rint(rgb).astype(int))
