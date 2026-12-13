"""Check the DEM against two frontal views using hand-read coordinates only.

Source records and caveats in research/terrain.md. One degree azimuth sampling
sets a limit on the detail that a fit can resolve, even in high-resolution views.
"""
import json
import math
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

ROOT = Path(__file__).resolve().parent.parent
terrain = json.loads((ROOT / 'data/terrain-horizon.json').read_text())
az = np.array(terrain['cameras']['adiyogi']['profile'])

# (column, ridge row) of visible skyline on either side of the monument.
front = np.array([
    (0,283), (50,291), (100,299), (150,313), (200,315), (230,316),
    (610,322), (660,322), (710,315), (750,311), (790,311), (810,313),
    (855,327), (869,330)])
second = np.array([
    (0,695), (80,713), (140,718), (220,744), (300,752), (340,751),
    (400,765), (450,761), (540,757), (620,767), (1340,777), (1420,777),
    (1500,776), (1600,780), (1660,775), (1720,759), (1810,751), (1919,747)])


def predict(params, points=front, size=(870, 489)):
    tilt, focal, bearing = params
    pitch = np.radians(tilt)
    angle = np.radians((az[:, 0] - bearing + 180) % 360 - 180)
    facing = np.abs(angle) < 1
    up = np.tan(np.radians(az[:, 1]))
    depth = np.cos(angle) * np.cos(pitch) + np.sin(pitch) * up
    xs = size[0]/2 + np.sin(angle) * focal / depth
    ys = size[1]/2 - focal * (np.cos(pitch)*up - np.cos(angle)*np.sin(pitch)) / depth
    order = np.argsort(xs[facing])
    return np.interp(points[:, 0], xs[facing][order], ys[facing][order]) - points[:, 1]


def report(label, params, *args):
    delta = predict(params, *args)
    print(label, "pitch, focal, true bearing", np.round(params, 2))
    print("Vertical residuals in px", delta.round(2))
    print(f"Mean absolute {np.mean(np.abs(delta)):.2f}, maximum {np.abs(delta).max():.2f}")


if __name__ == '__main__':
    guess = (14., 580., 0.)
    fit = least_squares(predict, guess, bounds=([10,530,-12], [20,720,12]))
    assert fit.success
    report("kovai-front initial", guess)
    report("kovai-front fitted", fit.x)
    # The held-out view uses inferred focal length from shoulder width ratio
    # and pitch from base row. No skyline measurement enters its camera.
    focal = fit.x[1] * 1178 / 591
    tilt = math.degrees(math.atan((987 - 540) / focal) - math.atan(1.65 / 47.7))
    report("ridge-holdout", (tilt, focal, fit.x[2]), second, (1920, 1080))
