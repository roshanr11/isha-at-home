"""Compare straight and tapering rows in the night approach. No image inputs.
Run from the repository root with NumPy and SciPy. See research/registration.md.
Measurements are human readings in dh-night-axial (1000 x 600). Coordinates
are not a survey. Distortion, optical centre and possible retouching are unknown.
"""
import json
from math import atan, degrees, hypot, radians, tan
import numpy as np
from scipy.optimize import least_squares

# left, right, foot, neck, in pixels. Foot is the junction with the high aisle.
posts = [(146,783,464,159),(305,640,401,224),(365,578,374,250),(400,545,362,264)]
# H and V camera aim are in the z=0 plane. r26 is half the span at z=26.
keys = ['eyeX','eyeY','eyeZ','aimX','aimY','vfov','nearZ','bayStep','r26','neck','lintel','splay']
guess = np.array([.05,1.72,32,1.23,2.36,48,26,5.2,3.04,3.14,4.07,0.])
sigma = np.array([.15,.36,2.,.68,1.1,5.2,.73,.46,.25,.21,.25,.032])
# Use the existing inner geometry to constrain the look direction and scale.
landmarks = [
    ('finial',0,11.19,.033,475,109,4),
    ('left cup',-1.44,1.515,0,442,330,6),
    ('right cup',1.44,1.515,0,509,330,6),
    ('basin lip',0,.575,6.43,475,354,5),
    ('left barrier',-.643,.322,6.96,458,358,5),
    ('right barrier',.643,.322,6.96,491,358,5),
]
# Surveyed drawings might change all these assumptions. This models a level
# floor and post necks, equal spacing and a centered lens with zero roll.
def project(p, vertices):
    x,y,z,tx,ty,fov = p[:6]
    forward=np.array([tx-x,ty-y,-z])
    forward/=np.linalg.norm(forward)
    right=np.cross(forward,[0.,1.,0.])
    right/=np.linalg.norm(right)
    up=np.cross(right,forward)
    u,v,t=((np.asarray(vertices)-[x,y,z])@np.array([right,up,forward]).T).T
    if np.min(t) <= 0:
        raise ValueError('Control behind camera')
    f=300/tan(radians(fov*.5))
    return np.array([500+f*u/t,300-f*v/t]).T

def ties(p, row_z=None):
    rows=[]
    z0,step,r26,neck,beam,splay=p[6:]
    if row_z is None: row_z=[z0-i*step for i in range(4)]
    for j,((left,right,foot,cap),z) in enumerate(zip(posts,row_z)):
        for s,u in [(-1,left),(1,right)]:
            for name,y,v in [('foot',.26,foot),('neck',neck,cap)]:
                rows.append((f'{j+1} {"L" if s<0 else "R"} {name}',
                             s*(r26+splay*(z-26)),y,z,u,v,4))
    rows.extend(landmarks)
    target=np.array([r[4:6] for r in rows])
    pred=project(p,[r[1:4] for r in rows])
    dome=np.linspace(0,np.pi*.5,160)
    top=project(p,np.column_stack([0*dome,1.84+7.98*np.sin(dome),11.62*np.cos(dome)]))
    rim=[]
    for s in [-1,1]:
        a,b=project(p,[[s*(r26-.204+splay*(q-26)),beam,q] for q in [z0,row_z[3]-.43]])
        for x,y in [(91 if s<0 else 835,0),(338 if s<0 else 607,179),(425 if s<0 else 525,239)]:
            rim.append(a[1]+(x-a[0])*(b[1]-a[1])/(b[0]-a[0])-y)
    return rows,pred,target,top[:,1].min()-134,np.array(rim)

def residual(trial,free):
    p=trial if free else np.r_[trial,0.]
    rows,pred,target,shell,beam=ties(p)
    # Omit every junction of pair four from both fits. The photograph
    # was already seen in previous passes. This is a diagnostic holdout.
    out=((pred-target).T/np.array([r[6] for r in rows])).T
    return np.r_[out[:12].ravel(),out[16:].ravel(),shell/3.8,
                  beam/[7.,6.,6.,7.,6.,6.],(p-guess)/sigma]

def score(p,z=None):
    rows,pred,target,shell,beam=ties(p,z)
    diff=pred-target
    def rms(block): return round(float(np.mean(np.sum(block**2,axis=1))**.5),3)
    return dict(parameters={k:round(float(v),6) for k,v in zip(keys,p)},
       firstThreePairsRmsPx=rms(diff[:12]),lastPairRmsPx=rms(diff[12:16]),
       chamberControlsRmsPx=rms(diff[16:]),domeTangentErrorY=round(float(shell),3),
       beamErrorsY=beam.round(2).tolist(),
       points=[{'name':r[0],'target':t.tolist(),'calculated':q.round(2).tolist()}
               for r,t,q in zip(rows,target,pred)])

def fit(free):
    ans=least_squares(residual,guess if free else guess[:-1],args=(free,),
                       loss='soft_l1',f_scale=1.45,x_scale='jac')
    assert ans.success
    return score(ans.x if free else np.r_[ans.x,0.])

if __name__=='__main__':
    original=score(np.array([0.,1.85,31.6,1.37,1.71,53,25.84,5,3.04,3.126,4.047,0]),
                   [25.84,20.86,15.13,10.37])
    print(json.dumps(dict(reference='dh-night-axial',baseline='a26948a',original=original,
                          parallel=fit(False),taper=fit(True)),indent=2))
