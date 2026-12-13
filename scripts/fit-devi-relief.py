"""Unlocated relief study. External photographs are not needed to rebuild."""
import json
from pathlib import Path
import numpy as np
from scipy.optimize import least_squares

root = Path(__file__).resolve().parents[1]
record = json.loads((root / 'research/devi-relief.json').read_text())
out = root / '.cache/devicourt/relief'
out.mkdir(exist_ok=True, parents=True)


def frame(params):
    x, y, yaw, pitch, roll, distance, _ = params
    d = np.array([np.sin(yaw)*np.cos(pitch), np.sin(pitch), np.cos(yaw)*np.cos(pitch)])
    eye = np.array([x, y, 0])+distance*d
    u = np.cross([0, 1, 0], d)
    u /= np.linalg.norm(u)
    v = np.cross(d, u)
    return eye, d, u*np.cos(roll)+v*np.sin(roll), v*np.cos(roll)-u*np.sin(roll)


def project(p, points):
    eye, d, u, v = frame(p)
    delta = points-eye
    return np.array([width/2-p[-1]*(delta@u)/(delta@d),
                     height/2+p[-1]*(delta@v)/(delta@d)]).T


def fit(p):
    # Set an explicit frontal distance. An uncropped equivalent focal length
    # cannot be recovered from corners of a fronto-parallel panel alone.
    params = p if angled else [*p[:2], 0., 0., 0., 8., p[2]]
    reprojection = (project(params, pts)-obs).ravel()
    return np.r_[reprojection, (params[5]-5)*1.4] if angled else reprojection


result = {}
for name, setup in record['frames'].items():
    width, height = setup['size']
    angled = setup['mode'] == 'oblique'
    obs = np.asarray(list(setup['registration'].values()))
    pts = np.asarray([record['anchors'][k] for k in setup['registration']])
    keys = setup.get('detailKeys', record['detailKeys'])
    checks = np.asarray([record['anchors'][k] for k in keys])
    target = np.asarray(setup['details'])
    initial = [-.96, 1.26, .57, .016, 0, 5, 850] if angled else [0, 1.5, 1300]
    sol = least_squares(fit, initial, loss='soft_l1', f_scale=6.)
    assert sol.success
    p = sol.x if angled else np.r_[sol.x[:2], 0., 0., 0., 8., sol.x[2]]
    e, d, _, up = frame(p)
    vfov = np.degrees(2*np.arctan(height/(2*p[-1])))
    registration = np.linalg.norm(project(p, pts)-obs, axis=1)
    details = np.linalg.norm(project(p, checks)-target, axis=1)
    flat = checks.copy()
    flat[:, 2] = 0.
    coplanar = np.linalg.norm(project(p, flat)-target, axis=1)
    result[name] = dict(size=[width, height], source=setup['source'], eye=e.tolist(),
                        aim=(e-d*p[5]).tolist(), up=up.tolist(), vfov=vfov,
                        checks=checks.tolist(),
                        panelErrors=registration.tolist(), featureErrors=details.tolist(),
                        planarErrors=coplanar.tolist())
    print(name, 'eye', e.round(4), 'aim', np.round(e-d*p[5], 4), 'FOV', round(vfov, 4))
    print('  panel mean, planar feature mean, 3D mean, max',
          np.round([registration.mean(), coplanar.mean(), details.mean(), details.max()], 2))
    print('  feature predictions', project(p, checks).round(1).tolist())
    assert registration.mean() < 10. and details.mean() < 16.
    if angled:
        assert details.mean() < coplanar.mean()/2.
(out / 'poses.json').write_text(json.dumps(result, indent=2)+'\n')
