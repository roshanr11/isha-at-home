"""Check fixed crops of synthetic 1600 by 1200 Nandi renders.

Run after node scripts/devicourt.mjs nandi archive,lower. Pass --reference
with a local copy matching the prem-nandi hash to repeat the colour probes on
the archive image. Only aggregate readings are printed. No network access.
"""
from pathlib import Path
import argparse
import hashlib
import json

import numpy as np
from PIL import Image

ROOT = Path(__file__).resolve().parents[1]
controls = json.loads((ROOT / 'research/devicourt-controls.json').read_text())['archive']


def measure(path):
    rgb = np.asarray(Image.open(path).convert('RGB'), dtype=np.float32)
    assert rgb.shape == (1200, 1600, 3)
    r, g, b = rgb.transpose(2, 0, 1)
    y = .2126*r + .7152*g + .0722*b
    foliage = np.zeros_like(y, dtype=bool)
    foliage[375:591, 322:658] = True
    foliage[375:591, 1180:1520] = True
    # Screen-colour indicators only. A blue or pale pixel may have another
    # cause. Nothing here recovers vegetation or cloth from an input image.
    pale = ((b > r+17) & (b > g+3)) | ((y > 176) & (b > g-4))
    teal = ((b > r+24) & (g > r+29) & (g-b < 51))[646:690, 1010:1500]
    contrasts = []
    bases = controls['groundPostPixels']
    tips = controls['postShadows']['tips']
    # The fourth post is too close to the projected bull for its adjacent
    # paving to serve as a reliable unshaded reference.
    for (x1, y1), (x2, y2) in zip(bases[:3], tips[:3]):
        samples = np.linspace(.415, .71, 72)
        cols = np.round(x1+samples*(x2-x1)).astype(int)
        rows = np.round(y1+samples*(y2-y1)).astype(int)
        profile = y[rows + np.arange(-17, 36)[:, None], cols]
        dark = np.mean(np.sort(profile[:34], axis=0)[:3])
        lit = np.mean(profile[-12:])
        contrasts.append(round(100*(1-float(dark/lit)), 1))
    flank = y[714:836, 461:594]
    result = {
        'blueOrPalePercent': round(float(100*pale[foliage].mean()), 1),
        'groveMeanLuma': round(float(y[foliage].mean()), 1),
        'tealBandPercent': round(float(100*teal.mean()), 1),
        'postContrastPercent': contrasts,
        'flankLumaP10P50P90': np.percentile(flank, [10, 50, 90]).round().astype(int).tolist(),
        'flankMeanHorizontalDifference': round(float(np.abs(np.diff(flank, axis=1)).mean()), 2),
    }
    print(path.name, result)
    return result


parser = argparse.ArgumentParser(description=__doc__)
parser.add_argument('--reference', type=Path)
parser.add_argument('--saved', action='store_true', help='Use the retained review renders')
args = parser.parse_args()
if args.reference:
    source = next(s for s in json.loads((ROOT / 'data/dating-sources.json').read_text())
                  if s['id'] == 'prem-nandi')
    assert hashlib.sha256(args.reference.read_bytes()).hexdigest() == source['sha256']
    measure(args.reference)
renders = ROOT / 'renders/devicourt'
cache = ROOT / '.cache/devicourt'
measure(renders / 'nandi-archive.jpg')
clock = measure(renders / 'nandi-clock.jpg' if args.saved else cache / 'archive.jpg')
lower = measure(renders / 'nandi-sun-fit.jpg' if args.saved else cache / 'lower.jpg')
assert clock['blueOrPalePercent'] < 10 and lower['blueOrPalePercent'] < 10
assert min(lower['postContrastPercent']) > 18
assert np.mean(lower['postContrastPercent']) > np.mean(clock['postContrastPercent']) + 12
