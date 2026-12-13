"""Compare the GLO-30 + SRTM horizon with the westward pond photograph.

See research/landscape-depth.md. The image is external only. Measurements are
hand-picked pixel coordinates on the 1000 by 570 version in pond-court-photo.
"""
from pathlib import Path
import runpy

import numpy as np
from scipy.optimize import least_squares

SOURCE = Path(__file__).with_name("generate-terrain.py")
# Keep every second reading out of the lens fit.
POINTS = np.array([
    [0, 268], [24, 250], [55, 225], [82, 208], [110, 197], [140, 185],
    [171, 165], [208, 149], [233, 138], [256, 133], [284, 129], [312, 125],
    [333, 126], [363, 132], [391, 134], [423, 137], [442, 127], [465, 117],
    [488, 114], [505, 111], [524, 113], [547, 115], [567, 129], [590, 137],
    [621, 146], [654, 158], [690, 164], [718, 170], [756, 179], [780, 184],
    [814, 190], [836, 180], [852, 178], [872, 180], [904, 184], [940, 185],
    [967, 184], [999, 187]
])
EYE = np.array([158., 10., -12.])
START = np.array([.089, 1.486, 44.])


def projection(params, displacement):
    pitch, yaw, field = params
    x, y, z = displacement.T
    front = -(x * np.sin(yaw) + z * np.cos(yaw))
    right = x * np.cos(yaw) - z * np.sin(yaw)
    depth = front * np.cos(pitch) + y * np.sin(pitch)
    up = y * np.cos(pitch) - front * np.sin(pitch)
    factor = 285 / np.tan(np.radians(field / 2)) / depth
    return np.column_stack([500 + factor * right, 285 - factor * up])


def errors(params, displacement, eye):
    curve = projection(params, displacement)
    delta = np.interp(POINTS[:, 0], *curve.T) - POINTS[:, 1]
    # Apparent horizontal centre and approximate horn and plinth rows.
    bull = projection(params, np.array([[98.7, 4.6, -19.4], [98.7, 0., -19.4]]) - eye)
    centre = np.array([bull[0, 0] - 527, bull[0, 1] - 404, bull[1, 1] - 458])
    return delta, centre


def fit(params, displacement, eye, weight):
    delta, bull = errors(params, displacement, eye)
    return np.r_[delta[::2], weight * bull]


def study(eye):
    src = runpy.run_path(str(SOURCE))
    _, _, model, _ = src["project_dsm"]()
    samples = src["skyline"](model, np.isfinite(model), *eye, step=.25)
    bearing, _, dist, elev = samples[(samples[:, 0] > 218) & (samples[:, 0] < 336)].T
    displacement = np.column_stack([dist * np.sin(np.radians(bearing)), elev - eye[1],
                                    -dist * np.cos(np.radians(bearing))])
    for label, weight in [("Current", None), ("Ridge only", 0), ("Ridge + bull", 2.5)]:
        params = START if weight is None else least_squares(
            fit, START, args=(displacement, eye, weight),
            bounds=([-.11, 1.25, 34], [.21, 1.71, 59])).x
        delta, bull = errors(params, displacement, eye)
        print(label, "pitch, yaw, vertical FOV", params.round(5))
        print("Training MAE", abs(delta[::2]).mean().round(2), "held-out MAE",
              abs(delta[1::2]).mean().round(2), "held-out max", abs(delta[1::2]).max().round(2))
        print("Bull centre column, top and bottom row errors", bull.round(2))


if __name__ == "__main__":
    study(EYE)
