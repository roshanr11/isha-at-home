"""Ray-trace soft indirect occlusion and area light visibility for fixed arcade surfaces.
Inputs from scripts/cycles/export.mjs. No pixels from photographs enter this material.
"""
import base64
import json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh

root = Path(__file__).resolve().parents[1]
data=json.loads((root/'.cache/cycles/sanctuary.json').read_text())
scene=EmbreeScene()
tri=np.concatenate([np.frombuffer(base64.b64decode(o['positions']),dtype='<f4').reshape(-1,3,3)
                   for o in data['meshes'] if not o['unlit']])
mesh=TriangleMesh(scene,tri)
rng=np.random.default_rng(62112)
W,H=672,768
profile=json.loads((root/'data/gallery-fit.json').read_text())
def wall_inset(z):
    return profile['outerSplay']*np.maximum(0.,profile['outerBend']-z)
def wall_angle(z):
    return np.where(z<profile['outerBend'],np.arctan(profile['outerSplay']),0.)
out=np.zeros((H,W,3),'f')
for start in range(0,H,48):
    # Columns 0:480 floor (-9 .. 9). The last two 96 px strips cover 4 m high walls.
    v,u=np.mgrid[start:start+48,0:W].astype('f').reshape(2,-1)+.5
    floor=u<480
    right=u>=576
    z=10.+24.*v/H
    x=np.where(floor,(u-240)*.0375,np.where(right,1.,-1.)*(8.668-wall_inset(z)))
    y=np.where(floor,np.where(abs(x)<profile['r26']+profile['splay']*(10.+24.*v/H-26)-.235,.026,.267),(u-480)%96/24.)
    origin=np.column_stack([x,y,z]).astype('f')
    normal=np.zeros_like(origin)
    normal[floor,1]=1
    angle=wall_angle(z[~floor])
    ct,st=np.cos(angle),np.sign(x[~floor])*np.sin(angle)
    normal[~floor,0]=-np.sign(x[~floor])*ct
    normal[~floor,2]=np.sin(angle)
    # Cosine-weighted rays for local proximity and broad sky visibility.
    ao=np.zeros_like(x)
    bounce=np.zeros_like(x)
    for i in range(64):
        t=(i+rng.random(len(x)))/64
        angle=(i*2.39996+rng.random(len(x))*.81)
        d=np.column_stack([np.cos(angle)*np.sqrt(t),np.sqrt(1-t),np.sin(angle)*np.sqrt(t)]).astype('f')
        d[~floor,:2]=d[~floor,1::-1]
        d[right,0]*=-1
        dx,dz=d[~floor,0],d[~floor,2]
        d[~floor,0],d[~floor,2]=ct*dx+st*dz,ct*dz-st*dx
        distance=scene.run(origin,d,query='DISTANCE')
        ao+=distance/(distance+1.1)/64
        bounce+=(distance>4.8)/64
    lamps=np.zeros_like(x)
    for side in [-1,1]:
        for center in [12.3,15.42,20.96,26.5,31.2]:
            # A foot-wide diffuser beneath the beams.
            point=np.array([side*(6.65-wall_inset(center)),3.505,center],'f')
            mask=(np.abs(z-center)<9)&(np.abs(point[0]-x)<10)
            o=origin[mask]
            n=normal[mask]
            direct=np.zeros(len(o),'f')
            for k in range(12):
                ray=(point+rng.uniform([-.205,-.04,-.22],[.205,.04,.22],(len(o),3))).astype('f')-o
                length=np.linalg.norm(ray,axis=1)
                ray/=length[:,None]
                dist=scene.run(o,ray,query='DISTANCE')
                direct+=np.maximum(0,(ray*n).sum(1))*(dist>=length)*10/(.6+length**2)
            lamps[mask]+=direct/12
    out[start:start+48]=np.stack((ao,lamps*.55,bounce),axis=1).reshape(48,W,3)
out=gaussian_filter(out,(.92,.92,0))
print('percentiles',np.percentile(out,[5,50,95],axis=(0,1)))
assert np.isfinite(out).all() and np.ptp(out[:,:,0])>.4
Image.fromarray(np.uint8(np.clip(out*255,0,255))).save(root/'public/materials/arcade.webp',lossless=True)
