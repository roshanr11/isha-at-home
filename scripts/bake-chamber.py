"""Static visibility from the actual altar and drum, independent of camera.

From the root run node scripts/cycles/export.mjs before baking. Uses linear
visibility coefficients, never RGB photograph samples. Four metric charts
cover the paving, coping/water, shoulder of the copper and the inner drum.
Separate maps for offerings prevent the shadows of later arrangements from
appearing on an earlier floor. Lighting layout is an artistic estimate.
"""
from pathlib import Path
import json
import base64
import hashlib

from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh
import numpy as np
from scipy.ndimage import gaussian_filter
from PIL import Image

root=Path(__file__).resolve().parents[1]
data=json.loads((root/'.cache/cycles/sanctuary.json').read_text())
pool=json.loads((root/'data/chamber-fit.json').read_text())['section']
out=root/'public/materials'
rng=np.random.default_rng(1553)
N=640

# Keep triangle owners alive for the lifetime of the acceleration structure.
retained=[]
def build(label,keep):
    stream=[np.frombuffer(base64.b64decode(m['positions']),'<f4').reshape(-1,3,3)
            for m in data['meshes'] if keep(m['stage'],m['finish'])]
    tri=np.concatenate(stream)
    print(label,len(tri),'triangles',flush=True)
    scene=EmbreeScene()
    retained.extend([tri,TriangleMesh(scene,tri)])
    return scene

base=build('Core and drum',lambda stage,part:stage in ['basin','drum'] and part!='flame')
metal=build('Coil top',lambda stage,part:part=='copper')
wall=build('Niches',lambda stage,part:stage=='drum')
cups=build('Offerings',lambda stage,part:stage=='offerings' and part=='brass')
leaves=build('Garlands',lambda stage,part:stage in ['festoon','drape'])
ground=build('Plane receivers',lambda stage,part:part in ['slab','stand','coping','water'])

def normalize(a):
    return a/np.maximum(.00001,np.linalg.norm(a,axis=1)[:,None])

def direction(n,x,y,z):
    return np.tile(np.array([x,y,z],dtype='f'),(n,1))

def hit(scene,P,D):
    return scene.run(P,D,query='DISTANCE')

def area(scene,P,eye,radius,steps):
    # Project a disk perpendicular to the mean propagation axis.
    eye=np.array(eye,'f')
    axis=normalize((P.mean(0)-eye)[None])[0]
    right=np.cross(axis,np.array([0,0,1],'f'))
    right/=max(1.e-6,np.linalg.norm(right))
    up=np.cross(right,axis)
    phase=rng.uniform(0,np.pi*2,len(P)).astype('f')
    E=np.zeros(len(P),'f')
    for i in range(steps):
        a=phase+i*2.39996323
        r=radius*np.sqrt((i+.5)/steps)
        d=(eye+r*(right*np.cos(a)[:,None]+up*np.sin(a)[:,None])-P).astype('f')
        length=np.linalg.norm(d,axis=1)
        E+=hit(scene,P,d/length[:,None])>length
    return E/steps

def hemisphere(scene,P,S,scale,steps):
    right=normalize(np.cross(S,[0,0,1] if S[0,1]>.5 else [0,1,0]).astype('f'))
    other=np.cross(S,right)
    phase=rng.uniform(0,np.pi*2,len(P)).astype('f')
    access=np.zeros(len(P),'f')
    for i in range(steps):
        angle=phase+2.39996323*i
        a=(i+.5)/steps
        d=np.sqrt(a)*(np.cos(angle)[:,None]*right+np.sin(angle)[:,None]*other)+np.sqrt(1-a)*S
        distance=hit(scene,P,d.astype('f'))
        access+=np.minimum(1,distance/scale)
    return access/steps

def chart(kind):
    # z increases with the row index. Use flipY=false on upload.
    axis=(np.arange(N,dtype='f')+.5)/N
    x,z=np.meshgrid(axis,axis)
    x=x.flatten()
    z=z.flatten()
    n=len(x)
    S=direction(n,0,1,0)
    if kind=='wall':
        angle=(x-.5)*(2*np.pi)
        S=np.stack([-np.sin(angle),np.zeros(n,'f'),np.cos(angle)],axis=-1)
        P=-9.68*S
        P[:,1]=.3+1.79*z
        distance=hit(wall,P,-S)
        valid=(distance>0)&(distance<2.41)
        P+=np.minimum(distance,2.41)[:,None]*(-S)
    elif kind=='floor':
        P=np.column_stack([23*x-11.5,np.full(n,.322,'f'),23*z-11.5])
        valid=(np.hypot(P[:,0],P[:,2])<11.11)&((np.abs(P[:,0])>2.74)|(np.abs(P[:,2])>2.704))
    else:
        top=kind=='coil'
        P=np.stack([3.6*x-1.8 if top else 7.2*x-3.6,np.full(n,2.1,'f'),
                    4.4*z-1.73 if top else 7.2*z-3.05],-1)
        t=hit(metal if top else ground,P,-S)
        P[:,1]-=np.minimum(t,2.1)
        valid=(t>=0)&(t<1.81)
        if top:valid&=np.hypot(P[:,0],P[:,2])>.5
    return P+.004*S,S,valid

def filterSignal(pattern,valid,sigma):
    a=np.zeros(N*N,'f')
    a[valid]=pattern
    w=gaussian_filter(valid.astype('f').reshape(N,N),sigma)
    val=gaussian_filter(a.reshape(N,N),sigma)/np.maximum(.000001,w)
    return np.where(w>.0001,val,1.)

def save(file,values):
    assert np.isfinite(values).all()
    assert np.min(values)>=-.001 and np.max(values)<1.001
    image=Image.fromarray((np.clip(values,0,1)*255+.5).astype('uint8'))
    image.save(out/(file+'.webp'),lossless=True,method=5)
    print(file,hashlib.sha256((out/(file+'.webp')).read_bytes()).hexdigest(),flush=True)

atlas=np.ones((N*2,N*2,3),'f')
special=np.ones((N*2,N,3),'f')
checks={}
for number,kind in enumerate(['floor','bank','coil','wall']):
    P,S,valid=chart(kind)
    p=P[valid]
    s=S[valid]
    xb=number%2*N
    yb=number//2*N
    zone=atlas[yb:yb+N,xb:xb+N]
    print(kind,len(p),'receivers',flush=True)
    # Broad overhead light, local diffuse access, raking soft light.
    zone[:,:,0]=filterSignal(area(base,p,[-.8,5.62,-1.26],.398,14),valid,.72)
    zone[:,:,1]=filterSignal(hemisphere(base,p,s,.76 if kind!='wall' else 1.32,32),valid,1.14)
    zone[:,:,2]=filterSignal(area(base,p,[1.29,3.91,6.83],.632,12),valid,.81)
    if kind=='bank' or kind=='coil':
        zy=N if kind=='coil' else 0
        aux=special[zy:zy+N]
        if kind=='bank':
            aux[:,:,0]=filterSignal(area(cups,p,[-1.16,5.66,-1.04],.561,12),valid,.81)
            aux[:,:,1]=filterSignal(hemisphere(cups,p,s,.259,24),valid,1.06)
        aux[:,:,2]=filterSignal(area(leaves,p,[-.83,5.71,-1.2],.61,12),valid,.77)
    checks[kind]=dict(samples=len(p),mean=zone.reshape(-1,3)[valid].mean(0,dtype=float).round(5).tolist())
    print(checks[kind],flush=True)
save('hall',atlas)
save('offerings',special)
(root/'data/chamber-light.json').write_text(json.dumps(dict(geometry=data['meshDigest'],chartSize=N,
   check=checks,stages=['basin','drum','offerings','festoon','drape']),indent=2)+'\n')
