"""Pose fit on the shaft, its spout and cloth. All room ties are held out.

Pixel locations are hand readings of dh-seated, 800 by 533. This is not a
survey. Calibrate an unknown pose without refitting any architecture to the
fourth photograph. Reuse only camera functions from the shared calibration.
"""
import json
from math import atan, degrees, cos, pi, sin
from pathlib import Path
import runpy

import numpy as np
from scipy.optimize import least_squares

root=Path(__file__).resolve().parents[1]
cal=runpy.run_path(str(root/'scripts/fit-basin.py'))
frame=cal['frame']
ring=cal['ring']
A=json.loads((root/'data/chamber-fit.json').read_text())['section']
r=A['shaftRadius']
size=[800,533]
def project(p,xyz):
    return cal['project'](p,xyz,size)

cap=cal['crown'].copy()
cap[:,::2]*=r/.57
cap[:,1]=4.191-(4.191-cap[:,1])*r/.57
# Weight measurement error in pixels. The direction of the spout identifies
# the quadrant. Camera-height and distance priors are in metres, kept soft.
def ties(p):
    h,d,tilt,f,az,yaw=p
    X=project(p,ring(r,3.596))[:,0]
    data=[('crown',min(project(p,cap)[:,1]),163,2),
          ('left',min(X),375,2),('right',max(X),416,2)]
    for i,y in enumerate([262,250,None,222,207,193,179]):
        if not y:continue
        position=[(r+.006)*sin(az),A['lipY']+.028+A['ringPitch']*i,(r+.006)*cos(az)]
        data.append(('ring'+str(i+1),project(p,[position])[0,1],y,1.8))
    for name,xyz,uv,sd in [
            ('cloth',[0,2.49,.56],[412,231],2.7),
            ('tip',[0,1.703,2.548],[482,255],4.),
            ('top of lip',[0,A['lipY'],0],[396,264],3),
            ('foot',[1.504*sin(az),.469,1.504*cos(az)],[394,325],4.8)]:
        for axis,value in enumerate(project(p,[xyz])[0]):
            data.append((name+'-xy'[axis+1],value,uv[axis],sd))
    return data

def objective(p):
    return [(m-t)/sd for k,m,t,sd in ties(p)]+[(p[0]-1.711)/.37,(p[1]-9.8)/1.21,p[5]/.048]
fit=least_squares(objective,[1.72,9.6,.002,390,-.79,-.01],x_scale='jac',
       bounds=([.79,5,-.51,190,-1.4,-.2],[2.75,10.53,.42,684,-.36,.2]),
       loss='soft_l1',f_scale=1.67)
assert fit.success
p=fit.x
E,M=frame(p)
aim=E+M[2]*p[1]/cos(p[2])
w,d,k=A['poolHalfWidth'],A['poolHalfDepth'],A['copingTop']
test=[
    ('left pool vertex',[-w,k,-d],[234,321]),
    ('nearest rim partly obscured',[-w,k,d],[396,346]),
    ('near cord post top',[-.643,1.263,6.96],[746,286]),
    ('far cord post top',[.643,1.263,6.96],[624,287]),
    ('vessel rim',[-.922,.61,3.035],[479,331]),
    ('dais front',[-.667,.618,3.9],[541,321]),
    ('rear sill at central section',[11.12*-sin(p[4]),2.065,-11.12*cos(p[4])],[396,265]),
    ('wall foot at central section',[11.12*-sin(p[4]),.322,-11.12*cos(p[4])],[396,301]),
]
result=dict(source='dh-seated',size=size,eye=E.round(7).tolist(),aim=aim.round(7).tolist(),
            vfov=round(2*degrees(atan(.5*size[1]/p[3])),7),
            controlResidualPx={name:round(float(m-t),2) for name,m,t,sd in ties(p)},
            independentChecks=[])
for name,xyz,target in test:
    xy=project(p,[xyz])[0]
    result['independentChecks'].append(dict(name=name,photo=target,projection=xy.round(2).tolist(),
                                         delta=(xy-target).round(2).tolist()))
print(json.dumps(result,indent=2))
