"""Reproduce the initial three oblique camera fits for research/tanks.md.

No photographic files are needed. Pixel observations were read manually.
Anchor XYZ values are hypotheses in local metres above water. Optional final
columns weight each pixel residual independently for vague edges and crops.
No position or physical length is identifiable from this alone.
"""

import numpy as np
from scipy.optimize import least_squares


def project(pose, size, points):
    x, y, z, pitch, yaw, fov = pose
    eye = np.array([x, y, z])
    forward = np.array([-np.sin(yaw) * np.cos(pitch), np.sin(pitch),
                        -np.cos(yaw) * np.cos(pitch)])
    right = np.array([np.cos(yaw), 0, -np.sin(yaw)])
    down = np.cross(forward, right)
    delta = points - eye
    f = size[1] * .5 / np.tan(np.deg2rad(fov / 2))
    return np.array(size) / 2 + (delta @ np.array([right, down]).T
                                 * f / (delta @ forward)[:, None])


def fit(name, size, start, anchors, low, high, water_level):
    points = np.array([a[:3] for a in anchors])
    target = np.array([a[3:5] for a in anchors])
    scale = np.array([a[5:] or [1, 1] for a in anchors])

    def residual(p):
        pixels = (project(p, size, points) - target) * scale
        prior = (p - start) * [.3, 3, .3, 5, 5, .85]
        # The wide view looks down from a bank that rises away from the water.
        extra = (p[1] - 1.53 - .65 * (p[2] - 7.5)) * 22 if name == 'wide' else 0.
        return np.r_[pixels.ravel(), prior, extra]

    result = least_squares(residual, start, bounds=(low, high))
    assert result.success
    pose = result.x.copy()
    print(name, 'fit from the waterline', pose.round(6))
    if name == 'wide':
        # The first fit was low on the bank. Raise it for clearance above
        # the final treads and shift the view up slightly for the roof.
        pose[1], pose[3] = 6.55, -.145
    model = project(pose, size, points)
    error = np.linalg.norm(model - target, axis=1)
    print('approximate pixel targets, fitted positions and radial error')
    print(np.c_[target, model, error].round(1))
    print('in-sample median px', round(np.median(error), 2),
          'max', round(max(error), 2))
    pose[1] += water_level
    print('local camera from grade', pose.round(6), '\n')


if __name__ == '__main__':
    # prem-chandra. Corner at the water, first two major joints, near
    # opening, opposite wall and submerged linga and shelf.
    corner, back = -8.55, -10.55
    fit('chandra', [1000, 600], [-2, 1.35, -1.76, -.247, .39, 61], [
        [corner, 0, back, 300, 258],
        [corner, 1.72, back, 300, 144],
        [corner, 3.06, back, 300, 55],
        [corner, 0, -6.63, 55, 316, .66, 1],
        [corner, 1.56, -6.63, 43, 154, .45, .5],
        [0, 0, back, 1000, 311, .25, .8],
        [0, 1.72, back, 1000, 113, .25, .8],
        [-3.15, 0, back, 720, 291, .4, .7],
        [-3.15, 3.06, back, 720, -2, .4, .65],
        [-3.62, -.34, -8.15, 602, 354, .68, .74],
        [-.72, -.12, -6.23, 1000, 530, .16, .47],
    ], [-5.3, .9, -4, -.9, -.1, 40], [2.3, 2.6, 1.89, .2, 1.2, 86], -7.56)

    # prem-surya. Lower corners, submerged tread, courses, falls,
    # two submerged forms, column plinth and wrapped upper edge.
    X, Z = -15.8, -5.3
    fit('surya', [1051, 699], [12, 8, 3, -.53, 1.34, 44], [
        [X, 0, Z, 867, 148],
        [X, 0, 7.5, 510, 115],
        [X, 0, 5, 566, 122, .34, .31],
        [X, 2.45, Z, 879, 70],
        [X, 2.45, 7.5, 507, 37, .24, .72],
        [-1, 0, Z, 924, 449, .79, .58],
        [0, -.46, .27, 693, 429, .67, .94],
        [-8.94, -.46, .27, 711, 243, .56, .57],
        [-.21, .44, 8.55, 302, 355, .91, .72],
        [-.21, 4.29, 8.55, 282, 165, .74, 1.12],
        [1.2, 0, 7.35, 332, 413, .46, .61],
    ], [7, 5, -.98, -1.21, .6, 27], [15.51, 12.9, 10.3, -.14, 1.77, 76], -6.7)

    # sojourn-surya. Same corner and falls, ceiling medallion, spillway
    # edges, column, partly truncated right corner and near bank.
    fit('wide', [735, 441], [10.1, 6.46, 14, -.21, .63, 52], [
        [X, 0, Z, 178, 256],
        [X, 8.76, Z, 178, 123],
        [-1, 0, Z, 359, 286],
        [-1, 8.76, Z, 359, 132],
        [0, 12.25, 1.1, 279, 47, .44, .39],
        [2.3, 0, Z, 387, 292, .66, .31],
        [-2.3, 8.76, Z, 324, 141, .68, .54],
        [-.21, .44, 8.55, 102, 325],
        [-.21, 4.29, 8.55, 101, 228],
        [15.8, 0, Z, 728, 337, .42, .65],
        [15.8, 8.76, Z, 728, 110, .42, .65],
        [9.64, 0, 7.35, 488, 436, .39, .67],
    ], [4, 2, 9.6, -1.2, .14, 32], [15.69, 9, 21.3, .2, 1.27, 89], -6.7)
