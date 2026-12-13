"""Measured southern lane against the mapped way and two admissible cameras.

Align manually read edge and chevron points on the smaller 960 x 1280 copy
of adi-yellow-path with the *unchanged* contemporary centreline. Keep height,
distance and look-at fixed. The comparison uses known pixels only.
"""
import json
from math import atan, cos, hypot, radians, sin, tan
from pathlib import Path

import numpy as np
from scipy.optimize import least_squares

root = Path(__file__).resolve().parents[1]
route = next(s for s in json.loads((root/'data/routes.json').read_text()) if s['id']=='promenade')
nodes = np.array(route['points'][::-1])
edges=np.array([(0,1179),(116,1128),(205,1083),(253,1061),(290,1041),(325,1029),(368,1003),(402,988),
                (959,1113),(841,1084),(771,1061),(708,1048),(639,1028),(568,1003),(545,989)])
centers=np.array([(602,1152),(597,1134),(585,1122),(578,1112),(575,1104),(563,1096),(557,1088),
                  (544,1081),(537,1075),(529,1069)])
f=640/tan(radians(17.93392768305*.5))
south=1000.06884816547
aim=587.72169197397
def project(uv,x,slope=0.,height=1.65):
    """Intersect a perspective ray with a plane about the camera foot."""
    theta=atan((aim-x)/400.56884816547)
    phi=atan((32.31589633199-height)/hypot(aim-x,400.56884816547))
    u=uv[:,0]-480
    v=640-uv[:,1]
    d=f*cos(phi)-v*sin(phi)
    vertical=v*cos(phi)+f*sin(phi)
    rayz=d*cos(theta)-u*sin(theta)
    t=(.01-height)/(vertical-slope*rayz)
    xx=x+(u*cos(theta)+d*sin(theta))*t
    z=south-rayz*t
    return np.array([xx,z]).T

def lane(z):
    return np.interp(z,nodes[:,1],nodes[:,0])

def offsets(p,height):
    x,width=p[:2]
    slope=p[2] if len(p)>2 else 0
    xx,z=project(edges,x,slope,height).T
    x2,z2=project(centers,x,slope,height).T
    dev=xx-lane(z)-np.where(edges[:,0]<480,-width*.5,width*.5)
    return dev,z,x2-lane(z2),z2

def residual(p,height):
    # The far stations have much larger error for a one-pixel vertical
    # misreading. Apply smooth distance weights and a robust loss.
    dev,z,d2,z2=offsets(p,height)
    return np.r_[dev*90/(1030-z),d2*63/(1030-z2)]

def diagnostic(name,p,height=1.65):
    dev,z,d2,z2=offsets(p,height)
    return dict(test=name, eyeX=round(float(p[0]),4), width=round(float(p[1]),4),
                grade=round(float(p[2]),6) if len(p)>2 else 0, eyeHeight=height,
                medianEdgeOffsetM=round(float(np.median(abs(dev))),3),
                medianPeakOffsetM=round(float(np.median(abs(d2))),3),
                spacingM=round(float(np.median(-np.diff(z2))),3),
                peakDepthsZ=z2.round(3).tolist())

out=[diagnostic('axial, former width',[585.5,12.])]
for name,h,p in [('flat',1.65,[579.8,8]),('lower eye',1.5,[579.8,8]),('higher eye',1.8,[579.8,8]),
                 ('allow plane grade',1.65,[579.8,8,-.002])]:
    fit=least_squares(residual,p,args=(h,),loss='soft_l1',f_scale=.25).x
    out.append(diagnostic(name,fit,h))
out.append(diagnostic('adopted, rounded',[579.8,7.8]))
print(json.dumps(dict(source='adi-yellow-path',copy=[960,1280],observations=dict(edges=edges.tolist(),
      peaks=centers.tolist()),samples=out),indent=2))
