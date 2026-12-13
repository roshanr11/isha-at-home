"""Use three existing lenses to estimate the posts, catenaries and vessel.

Controls in dh-reverse09 are full 1920 x 1080 coordinates. The original
dh-portal-close image was read at 1344 x 756, dh-inner-wide at 1000 x 600.
The seated image flagged the old problem. Do not optimize its tie positions.
"""
import numpy as np
from math import tan, radians
import json
def view(c):
 E=np.array(c['eye']); d=np.array(c['aim'])-E
 d=d/np.linalg.norm(d)
 right=np.cross(d,[0,1,0]); right=right/np.linalg.norm(right)
 up=np.cross(right,d)
 R=np.array([right,up,d])
 center=np.array(c['size'])/2
 f=center[1]/tan(radians(c['vfov']/2))
 def cast(x,y,z):
  p=R@(np.array([x,y,z])-E)
  return center+f*p[:2]*np.array([1,-1])/p[2]
 def unproject(u,v,y):
  ray=R.T@np.array([u-center[0],center[1]-v,f])
  return E+(y-E[1])/ray[1]*ray
 return cast,unproject
cal=json.load(open('data/chamber-fit.json'))
front=dict(eye=[-.09458,1.52,16.10996],aim=[.0573,.61,0],size=[1344,756],vfov=38.1631)
wide=dict(eye=[0,1.25533712,11.07878651],aim=[0,4.7347103,0],size=[1000,600],vfov=64.00345087)
oblique=json.load(open('data/seated-check.json'))
r=cal['dh-reverse09']
P=[view(q) for q in [r,front,wide,oblique]]

from scipy.optimize import least_squares
# projection
def ties(p):
 b,z,r,H,B,L,Y,R=p
 out=[]
 for i,(c,_) in enumerate(P[:3]):
  f=i==0
  def add(tag,m,t,s=3):out.append((str(i)+'-'+tag,float(m),t,(2. if f else 1.)*s))
  if f:
   for j,(x,d) in enumerate([(b,z),(-b,z),(b,r),(-b,r)]):
    X,T=c(x,H,d); _,G=c(x,.322,d)
    add('post-x'+str(j),X,[87,187,258,339][j],4)
    add('top-y'+str(j),T,[668,666,673,668][j],5)
    add('foot-y'+str(j),G,[808,781,808,782][j],6)
   X,T=c(0,Y,L)
   add('bowl-x',X,208,5)
   add('bowl-y',T,767,7)
   add('bowl-width',c(0,Y,L-R)[0]-c(0,Y,L+R)[0],94,7)
  else:
   for sign in [-1,1]:
    tag='L' if sign==-1 else 'R'
    k=0 if sign==-1 else 1
    X,T=c(b*sign,H,z)
    _,G=c(b*sign,.322,z)
    A,V=c(b*sign,.322,r)
    add(tag+'post-x',X,([593,747] if i==1 else [421,572])[k])
    add(tag+'rear-x',A,([604,735] if i==1 else [435,556])[k],5)
    add(tag+'rear-y',V,446 if i==1 else 537,8)
    add(tag+'post-top',T,341 if i==1 else 454)
    add(tag+'foot-y',G,461 if i==1 else 572,4)
    add(tag+'width',c(b*sign+.5*B,.75,z)[0]-c(b*sign-.5*B,.75,z)[0],17.6 if i==1 else 17.)
   add('dish-width',c(R,Y,L)[0]-c(-R,Y,L)[0],89 if i==1 else 79,4)
   add('dish-y',c(0,Y,L)[1],430 if i==1 else 534)
 return out
def obj(x):
 return [(v-t)/s for n,v,t,s in ties(x)]
p0=[.643,6.96,5.68,1.263,.184,6.43,.572,.495]
out=least_squares(obj,p0,loss='soft_l1',f_scale=1.65)

assert out.success
b,z,r,H,B,L,Y,R=out.x
bounds=dict(zip(['halfSpan','near','far','postTop','square','vesselCenter','vesselLip','vesselRadius'],out.x.round(6)))
records=[dict(source=label,size=sz,ties={}) for label,sz in
    [('dh-reverse09',raster['size']) for raster in [cal['dh-reverse09']]]+
    [('dh-portal-close',front['size']),('dh-inner-wide',wide['size'])]]
for key,m,t,sd in ties(out.x):
    i,tag=key.split('-',1)
    records[int(i)]['ties'][tag]=dict(target=t,model=round(m,3),delta=round(m-t,3))
for v in records:
    a=np.array([t['delta'] for t in v['ties'].values()])
    v['rmsCoordinatePx']=round(float(np.mean(a*a)**.5),3)
c,_=P[3]
seated=[dict(source='dh-seated',support='approximate visible side',photo=xy,
             model=c(-b,H,d).round(2).tolist()) for d,xy in [(z,[746,286]),(r,[624,287])]]
print(json.dumps(dict(section=bounds,records=records,seated=seated),indent=2))
