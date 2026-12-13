"""Check the chamber from a fifth, square, backlit exposure.

Unknown lens, unknown crop and capture time. Condition on a camera looking
down the longitudinal axis from the rear. Fit the central object only and
project the rectangular edges as independent checks at 480 by 480 pixels.
"""
from pathlib import Path
from math import atan, pi, degrees, cos
import json
import runpy
import numpy as np
from scipy.optimize import least_squares

root=Path(__file__).resolve().parents[1]
api=runpy.run_path(str(root/'scripts/fit-basin.py'))
section=json.loads((root/'data/chamber-fit.json').read_text())['section']
ring=api['ring']
crown=api['crown'].copy()
size=[480,480]
r=section['shaftRadius']
crown[:,::2]*=r/.57
crown[:,1]=4.191-(4.191-crown[:,1])*(r/.57)

def central(p):
    project=lambda xyz:api['project'](p,xyz,size)
    ties={'top':(min(project(crown)[:,1]),109,1.8)}
    for y,R,pair,tag in [(3.2,r,[203,264],'stone'),(1.64,section['lipRadius'],[139,330],'upper'),
                         (.704,section['coilRadius'],[138,331],'lower')]:
        u=project(ring(R,y))[:,0]
        ties[tag+'-L']=(min(u),pair[0],1.7)
        ties[tag+'-R']=(max(u),pair[1],1.7)
    for y,q,v,tag in [(section['lipY']+.89,r+.011,210.5,'belt'),
                      (section['lipY'],1.42,261,'upper edge'),(.468,1.49,351,'foot')]:
        ties[tag]=(project([[0,y,-q]])[0,1],v,3.)
    return ties

def estimate(D):
    def f(p):
        return [(m-t)/sigma for m,t,sigma in central(p).values()]+[(p[1]-D)/1.8,
                (p[4]-pi)/.041,(p[0]-1.2)/.51,p[5]/.03]
    x=least_squares(f,[1.09,D,.087,61*D,pi,-.012],x_scale='jac',loss='soft_l1',f_scale=2,
            bounds=([.591,4.2,-.2,204,2.93,-.098],[2.3,10.54,.43,850,3.35,.098]))
    assert x.success
    return x.x

def describe(D):
    p=estimate(D)
    eye,M=api['frame'](p)
    aim=eye+M[2]*p[1]/cos(p[2])
    holdout=[]
    for name,halfX,y,z,targets in [
       ('island edge',1.69,.468,-1.752,[[97,360],[371,360]]),
       ('far outer coping',section['poolHalfWidth'],section['copingTop'],section['poolHalfDepth'],
         [[108,339],[365,337]]),
       ('near inner waterline',section['poolHalfWidth']-.242,.426,-section['poolHalfDepth']+.242,
         [[18,365],[455,363]])]:
        projected=api['project'](p,[[halfX,y,z],[-halfX,y,z]],size)
        holdout.append(dict(name=name,targets=targets,model=projected.round(2).tolist(),
                            residualPx=(projected-np.array(targets)).round(2).tolist()))
    return dict(eye=eye.round(7).tolist(),aim=aim.round(7).tolist(),vfov=round(2*degrees(atan(240/p[3])),7),
        size=size,residualPx={k:round(float(m-t),2) for k,(m,t,s) in central(p).items()},holdout=holdout)

result={'source':'dh-backlit22','pose':describe(8.4),'priorSensitivity':[describe(6.65),describe(10.2)]}
print(json.dumps(result,indent=2))
