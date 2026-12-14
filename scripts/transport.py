"""Bake lamp visibility, diffuse interreflection and ambient visibility on the
walkable gallery in the same metre frame as the sanctuary web mesh.

First render the large walls and floors to a metric grid, then the remaining
surface samples to a vertex stream. A cosine-weighted hemisphere integral
transfers the outgoing radiance of those samples for one extra bounce.
"""
import base64, json
from pathlib import Path
import numpy as np
from PIL import Image
from scipy.ndimage import gaussian_filter
from embreex.rtcore_scene import EmbreeScene
from embreex.mesh_construction import TriangleMesh

root = Path(__file__).resolve().parents[1]
out = root / 'public/materials'
data=json.loads((root/'.cache/cycles/sanctuary.json').read_text())
obj=data['meshes']
rng=np.random.default_rng(38508)
def vector(m,k):
    return np.frombuffer(base64.b64decode(m[k]),'<f4').reshape(-1,3)
def dot(a,b):
    return np.einsum('ij,ij->i',a,b)
vtx=np.concatenate([vector(m,'positions') for m in obj])
norm=np.concatenate([vector(m,'normals')*(-1 if m['back'] else 1) for m in obj])
scene=EmbreeScene()
mesh=TriangleMesh(scene,vtx.reshape(-1,3,3))
# Duplicate vertices of adjacent triangles share the illumination when their
# positions and normals agree. Keep UV and material seams separate in the app.
points,rev=np.unique(np.round(np.column_stack([vtx,norm]),5),axis=0,return_inverse=True)
rev=rev.reshape(-1)
base=points[:,:3]
ng=points[:,3:]
active=(base[:,2]>9)&(base[:,2]<34.2)&(abs(base[:,0])<9.25)&(base[:,1]<5.1)
idx=np.flatnonzero(active)
print(len(idx),'non-planar samples,',len(vtx),'vertices',flush=True)
# The mapped patches cover X[-9,9], Z[10,34] then Y[0,4] for each wall.
resolution=32
H,W=24*resolution,26*resolution
j,i=np.mgrid[0:H,0:W].astype('f').reshape(2,-1)+.5
u,v=i/resolution,j/resolution
fl=u<18
z=10+v
profile=json.loads((root/'data/gallery-fit.json').read_text())
def wall_inset(z):
    return profile['outerSplay']*np.maximum(0.,profile['outerBend']-z)
def wall_angle(z):
    return np.where(z<profile['outerBend'],np.arctan(profile['outerSplay']),0.)
def offset(z):
    return profile['r26']-3.04+profile['splay']*(z-26)
x=np.where(fl,u-9,np.where(u<22,-1.,1.)*(8.675-wall_inset(z)))
y=np.where(fl,np.where(abs(x)<2.805+offset(z),.021,.261),(u-18)%4.)
floor=np.column_stack([x,y,z]).astype('f')
normal=np.zeros_like(floor)
normal[fl,1]=1
angle=wall_angle(z[~fl])
normal[~fl,0]=-np.sign(x[~fl])*np.cos(angle)
normal[~fl,2]=np.sin(angle)
P=np.concatenate([floor,base[idx]],0)
N=np.concatenate([normal,ng[idx]],0)
P+=N*.0038
count=len(P)
def smooth(a,blur=.9):
    a[:H*W]=gaussian_filter(a[:H*W].reshape(H,W),blur).ravel()
    return a
E=np.zeros(count,'f')
# Luminaire positions are estimated from the pools and shadows in dh-night-axial.
# Powers in relative units. Emitters are discs with a soft angular cutoff.
def area(eye,aim,power,radius,cone,reach,n=8):
    eye=np.array(eye,'f')
    axis=np.array(aim,'f')-eye
    axis/=np.linalg.norm(axis)
    right=np.cross(axis,[0,0,1])
    right/=np.linalg.norm(right)
    up=np.cross(axis,right)
    L=eye-P
    l2=dot(L,L)
    cosine=-np.sum(L*axis,1)/np.sqrt(l2+.0001)
    ids=np.flatnonzero((l2<reach**2)&(cosine>cone)&(dot(L,N)>-radius*.6))
    receivers=P[ids]
    attenuation=np.clip((cosine[ids]-cone)/(1-cone),0,1)**1.5
    attenuation*=np.clip(4*(1-l2[ids]/reach**2),0,1)
    result=np.zeros(len(ids),'f')
    phase=rng.random(len(ids))*np.pi*2.
    for k in range(n):
        r=np.sqrt((k+.5)/n)*radius
        a=phase+k*2.399963
        jitter=right*(np.cos(a)*r)[:,None]+up*(np.sin(a)*r)[:,None]
        D=(eye+jitter).astype('f')-receivers
        length=np.sqrt(dot(D,D))
        D/=length[:,None]+.00001
        ok=scene.run(receivers,D,query='DISTANCE')>length
        result+=np.maximum(0,dot(N[ids],D))*ok/(.26+length**2)
    E[ids]+=result*power*attenuation/n

for s in (-1,1):
    for z0,flux in [(12.54,41),(17.78,62),(23.36,73),(29.26,2.5)]:
        # The nearest shadows in dh-night-axial run back along the kerb.
        # A source above the outer aisle threw them across the centre instead.
        near = z0 == 23.36
        area((s*(4.21 if near else 4.97),3.39,z0),
             (s*(3.57 if near else 3.65),.08,z0+.86),
             flux,.157 if near else .105,.18,10,12)
        area((s*5.82,3.16,z0),(s*5.9,3.8,z0),3.1,.38,-.12,4)
    for z0 in reversed(profile['reliefCenters']):
        reach=wall_inset(z0)
        area((s*(7.02-reach),3.21,z0-.12),(s*(8.52-reach),1.87,z0),31,.185,.52,5,12)
    area((s*4.62,3.18,15.42),(s*3.89,.29,13.71),32,.29,.06,7)
    area((s*4.41,2.98,18.21),(s*(3.04+offset(15.76)),1.49,15.76),25,.36,.27,6)
    area((s*1.96,1.29,22.9),(s*(3.04+offset(20.9)),1.92,20.9),11,.91,.04,4.4)
    area((s*6.82,3.12,24.58),(s*8.47,2,24.47),10,.37,.31,5)
    area((s*1.18,2.68,27.43),(s*2.97,1.68,25.71),1.6,.77,.2,4.2)
    area((s*1.38,2.87,17.96),(s*1.29,.1,12.13),7,.71,-.1,8)
area((0,5.56,22.44),(0,0,21.69),14,1.8,.25,13)
area((0,6.8,30.9),(0,0,23.1),4,1.95,.27,13)
E=smooth(E,.68)
print('direct',np.percentile(E,[50,95,99]),flush=True)
radiance=np.zeros(len(points),'f')
radiance[idx]=np.minimum(11,E[H*W:])*.25
rad=radiance[rev].reshape(-1,3)
up=np.zeros_like(N)
up[:,2]=1
up[abs(N[:,2])>.88]=[0,1,0]
U=np.cross(N,up)
U/=np.sqrt(dot(U,U))[:,None]+.00001
V=np.cross(N,U)
ao=np.zeros(count,'f')
bounce=np.zeros(count,'f')
def gather(sl,steps):
    p=P[sl]
    phase=rng.random(len(p))*6.283185
    for k in range(steps):
        t=(k+rng.random(len(p)))/steps
        theta=2.39996*k+phase
        D=(U[sl]*(np.cos(theta)*np.sqrt(t))[:,None]+V[sl]*(np.sin(theta)*np.sqrt(t))[:,None]+N[sl]*np.sqrt(1-t)[:,None]).astype('f')
        a=scene.run(p,D,query='INTERSECT',output=1)
        dist=a['tfar']
        ao[sl]+=dist/(dist+.86)/steps
        hits=np.flatnonzero(dist<13)
        q=p[hits]+D[hits]*dist[hits,None]
        xx,yy,zz=q.T
        b=rad[a['primID'][hits]]
        l=np.maximum(0,b[:,0]+(b[:,1]-b[:,0])*a["u"][hits]+(b[:,2]-b[:,0])*a["v"][hits])
        ground=(yy<.267)&(yy>0)&(D[hits,1]<0)
        wall=(abs(abs(xx)+wall_inset(zz)-8.68)<.006)&(yy>0)&(yy<4)
        ix=np.where(wall,yy+np.where(xx<0,18,22),xx+9)*resolution
        iz=(zz-10)*resolution
        mask=(ground|wall)&(ix>=0)&(ix<W)&(iz>=0)&(iz<H)
        l[mask]=E[iz[mask].astype(int)*W+ix[mask].astype(int)]*np.where(wall[mask],.2,.33)
        bounce[sl][hits]+=l/steps
for start in range(0,count,65536):
    gather(slice(start,start+65536),28 if start<H*W else 56)
print('bounce',np.percentile(bounce,[50,95,99]),flush=True)
smooth(bounce,2.25)
smooth(ao,1.32)
# Scale direct and reflected irradiance with a square-root transfer curve.
def save(name,arr):
    assert np.isfinite(arr).all()
    Image.fromarray((np.clip(arr,0,1)*255+.5).astype('uint8')).save(out/(name+'.webp'),lossless=True,method=5)
light=np.column_stack([np.sqrt(E/16),np.sqrt(bounce/2.25),ao])
save('court',light[:H*W].reshape(H,W,3))
stream=np.zeros((len(points),3),'f')
stream[idx]=light[H*W:]
w=1024
verts=np.zeros(((len(vtx)+w-1)//w*w,3),'f')
verts[:len(vtx)]=stream[rev]
save('bounce',verts.reshape(-1,w,3))
(root/'src/lighting.json').write_text(json.dumps({'geometry':data['meshDigest'],'counts':[3*m['triangles'] for m in obj]},indent=2)+'\n')
