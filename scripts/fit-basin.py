"""Recover camera estimates in metres from independent public images.

Requires NumPy/SciPy. No image data or file paths required. Human measurements
refer to the uncropped rasters named in data/dating-sources.json. The shared section
is fitted to the overhead, side and reverse views. A fourth seated frame is
reserved for review. For the single-view estimate see revision d984045.
"""
from pathlib import Path
from math import atan, cos, degrees, pi, radians, sin, tan
import json
import numpy as np
from scipy.optimize import least_squares

def frame(p):
    h, distance, tilt, f, angle, yaw = p
    eye = np.array([distance*sin(angle),h,distance*cos(angle)])
    a=angle+yaw
    right=np.array([cos(a),0.,-sin(a)])
    up=np.array([sin(a)*sin(tilt),cos(tilt),cos(a)*sin(tilt)])
    forward=np.cross(up,right)
    return eye,np.array([right,up,forward])


def project(p,xyz,size):
    eye,R=frame(p)
    u,v,d=((np.asarray(xyz)-eye)@R.T).T
    if min(d)<.02:
        raise ValueError('Tie behind camera')
    return np.column_stack([size[0]*.5+p[3]*u/d,size[1]*.5-p[3]*v/d])


def intersect(p,u,v,level,size):
    eye,R=frame(p)
    ray=np.array([u-size[0]/2,size[1]/2-v,p[3]])@R
    return eye+(level-eye[1])/ray[1]*ray


def ring(r,y):
    a=np.linspace(0,2*pi,161)
    return np.column_stack([r*np.sin(a),y+0*a,r*np.cos(a)])


crown=np.concatenate([ring(r,y) for r,y in [(.57,3.641),(.559,3.754),
    (.525,3.869),(.465,3.973),(.387,4.057),(.276,4.129),(.158,4.175),(0,4.191)]])
spec={
    'prem-inner': {
        'size': [1000,600], 'apex':155, 'edges':[465,535],
        'hoops':[None,300,None,262,242,221,199], 'cloth':271, 'az':0,
    },
    'sojourn-side': {
        'size':[735,488], 'apex':119, 'edges':[328,405],
        'hoops':[306,280,None,227,201,175,149], 'cloth':247, 'az':-pi/2,
    },
    'dh-reverse09': {
        'size':[1920,1080], 'apex':291, 'edges':[911,1040],
        'hoops':[604,561,None,473,432,389,347], 'cloth':504,'az':pi/2,
    }
}


size=[spec[a]['size'] for a in spec]
target=np.array([[[281,500],[719,500],[376,289],[625,289]],
                 [[49,454],[682,454],[206,382],[526,382]],
                 [[490,833],[1482,832],[705,731],[1265,730]]])
def pts(w,b,f,k):
  return [[-w,k,f],[w,k,f],[-w,k,b],[w,k,b]]
def ties(i,p,shape):
  pts0=pts(*shape)
  cor=project(p,[pts0[j] for j in [[0,1,2,3],[2,0,3,1],[1,3,0,2]][i]],size[i])
  return cor-target[i]
def limit(i):
 lo = [.73 if i>0 else 4.11,4.4,-.879,250 if i<2 else 800,list(spec.values())[i]['az']-.35,-.19]
 hi = [3.12 if i>0 else 9.32,10.525,.465,1150 if i<2 else 1600,list(spec.values())[i]['az']+.35,.19]
 return np.array([lo,hi])

# Old cameras are retained in data/chamber-initial.json. Reproject the same
# eight coordinates per photo with each camera and its own basin geometry.
previous=json.loads((Path(__file__).resolve().parents[1]/'data'/'chamber-initial.json').read_text())

def legacy(i):
    cam=list(previous.values())[i]
    x,h,z=cam['eye']
    dist=np.hypot(x,z)
    a=np.arctan2(x,z)
    look=np.array(cam['aim'])-np.array(cam['eye'])
    tilt=atan(look[1]/np.hypot(look[0],look[2]))
    yaw=np.arctan2(-look[0],-look[2])-a
    return [h,dist,tilt,size[i][1]/2/tan(radians(cam['vfov']/2)),a,yaw]

start=[legacy(i) for i in range(3)]
start[1]=[1.44,8.,.124,555,-pi/2,-.004]
base=[2.847,-2.74,3.48,.47]

# The radius inferred for the exposed shaft, its terminal cap and the band
# spacing are estimates. Pin the crown datum at the published total stone
# length, allowing for unobserved burial outside the visible section.
def diagnostic(i,p,A):
  # halfwidth, halfdepth, rim top, stone width, middle platform y, coil foot radius, lip radius, upper coil y, ring pitch
  w,d,k,r,y,foot,upper,lip,spacing=A
  zoom=[1.,.8,1.65][i]
  angle=[0.,-pi/2,pi/2][i]
  det=spec[list(spec)[i]]
  def pixels(pts):return project(p,pts,size[i])
  res=[]
  def add(name,model,target,scale):res.append((name,float(model),target,scale*zoom))
  # Centre shaft and top.
  shell=crown.copy()
  shell[:,::2]*=r/.57
  shell[:,1]=4.191-(4.191-shell[:,1])*r/.57
  add('top',min(pixels(shell)[:,1]),det['apex'],2.8)
  for name,es,j in [('shaft',det['edges'],3.53),('body',[[407,593],[248,485],[783,1171]][i],y+.31),('rim',[[407,593],[247,484],[785,1175]][i],lip-.079)]:
    if i==0 and name=='body':continue
    radius=r if name=='shaft' else foot if name=='body' else upper
    edges=pixels(ring(radius,j))[:,0]
    add(name+'-l',min(edges),es[0],1.7 if name=='shaft' else 3.6)
    add(name+'-r',max(edges),es[1],1.7 if name=='shaft' else 3.6)
  for j,h in enumerate(det['hoops']):
    if h is None:continue
    add('ring'+str(j+1),pixels([[(r+.006)*sin(angle),lip+.028+spacing*j,(r+.006)*cos(angle)]])[0,1],h,2.54)
  add('cloth',pixels([[(r+.012)*sin(angle),lip+.813,(r+.012)*cos(angle)]])[0,1],det['cloth'],5.6)
  if i==0:
    add('floor',pixels([[0,.322,-11.12]])[0,1],185,4)
    add('vent',pixels([[0,2.065,-11.12]])[0,1],139,4)
    # Side edge of the upper turn.
    add('coil-centre',pixels([[upper,lip-.064,0]])[0,1],319,6.4)
  elif i==1:
    add('foot',max(pixels(ring(foot,y))[:,1]),427,4)
    add('floor',pixels([[11.12,.322,0]])[0,1],361,5.4)
    add('vent',pixels([[11.12,2.065,0]])[0,1],296,6.5)
    add('rim-top',pixels([[0,lip,0]])[0,1],310,3.6)
  else:
    add('foot',max(pixels(ring(foot,y))[:,1]),793,4.3)
    add('bowl-x',pixels([[0,.575,6.43]])[0,0],195,14)
    add('bowl-y',pixels([[0,.575,6.43]])[0,1],779,13)
    add('floor',pixels([[-11.12,.322,0]])[0,1],705,11)
    add('rim-top',pixels([[0,lip,0]])[0,1],608,3.6)
    add('vent',pixels([[-11.12,2.065,0]])[0,1],580,6.5)
  for j,pt in enumerate(ties(i,p,[w,-d,d,k])):
    for m,t in enumerate(pt):
      add('pool'+str(j)+['x','y'][m],t,0,3.6)
  return res
def residual(v):
  A=v[-9:]
  poses=v[:-9].reshape(3,6)
  values=list((A-startA)/prior)
  for i,p in enumerate(poses):
    values.extend((m-t)/s for n,m,t,s in diagnostic(i,p,A))
    values.extend([(p[4]-list(spec.values())[i]['az'])/.044,p[5]/.023])
    if i==0:values.append(max(0,p[1]-11.16*np.sqrt(max(.02,1-((p[0]-1.84)/7.98)**2))+.22)/.01)
    if i==2:values.append((p[3]-1280)/106)
  return values
startA=np.array([2.847,2.82,.47,.57,.486,1.49,1.55,1.554,.338])
prior=np.array([.32,.35,.041,.064,.11,.21,.2,.121,.024])
x0=[*start[0],*start[1],*start[2],*startA]
bounds=np.hstack([limit(i) for i in range(3)]+[np.array([[2,2,.408,.411,.39,1.,1.,1.35,.29],[3.751,3.65,.55,.72,.75,1.831,1.83,1.88,.382]])])
res=least_squares(residual,x0,bounds=bounds,x_scale='jac',loss='soft_l1',f_scale=1.5,max_nfev=200)

assert res.success, res.message
A=res.x[-9:]
keys=['poolHalfWidth','poolHalfDepth','copingTop','shaftRadius','coilFootY',
      'coilRadius','lipRadius','lipY','ringPitch']
result={'section':{k:round(float(v),5) for k,v in zip(keys,A)}}
def rms(errors):
    return round(float(np.mean(np.square(errors))**.5),3)
for i,p in enumerate(res.x[:-9].reshape(3,6)):
    name=list(spec)[i]
    E,M=frame(p)
    aim=E+M[2]*p[1]/cos(p[2])
    controls=diagnostic(i,p,A)
    old=ties(i,legacy(i),base)
    new=ties(i,p,[A[0],-A[1],A[1],A[2]])
    result[name]=dict(eye=E.round(7).tolist(),aim=aim.round(7).tolist(),size=size[i],
        vfov=round(2*degrees(atan(.5*size[i][1]/p[3])),7),
        copingCornerRmsPx=[rms(np.linalg.norm(err,axis=1)) for err in [old,new]],
        cornersMeasuredPx=target[i].tolist(),cornerResidualPx=new.round(2).tolist(),
        bandAndClothRmsPx=rms([m-t for n,m,t,s in controls if n.startswith('ring') or n=='cloth']),
        residualPx={n:round(m-t,2) for n,m,t,s in controls if not n.startswith('pool')})
    if i==0:
        observations=[(615,438,.468),(561,579,.612),(551,471,.612),
                      (502,409,1.746),(501,366,1.934),(544,443,.471),(701,251,.322)]
        result[name]['extraTies']=[dict(uv=[u,v],level=h,
           local=intersect(p,u,v,h,size[i]).round(3).tolist()) for u,v,h in observations]
if __name__=='__main__':
    print(json.dumps(result,indent=2))
