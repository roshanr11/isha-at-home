"""Recover camera estimates in metres from independent public images.

Requires NumPy/SciPy. No image data or file paths required. Human measurements
refer to the uncropped rasters named in data/dating-sources.json. The altar and
basin hypothesis uses the high view. The low and reverse views check it. The
seated view is reserved for visual review after the design has been frozen.
"""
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
        'coping': [[718,500],[624,289]], 'lip':[561,579],
    },
    'sojourn-side': {
        'size':[735,488], 'apex':119, 'edges':[328,405],
        'hoops':[306,280,None,227,201,175,149], 'cloth':247, 'az':-pi/2,
        'coping':[[680,452],[525,383]],
    },
    'dh-reverse09': {
        'size':[1920,1080], 'apex':291, 'edges':[911,1040],
        'hoops':[604,561,None,473,432,389,347], 'cloth':504,'az':pi/2,
        'coping':[[490,833],[1262,728]],
    }
}


def marks(p,id,new=True):
    c=spec[id]
    def cast(pts): return project(p,pts,c['size'])
    data=[]
    def add(name,model,image,sigma=3):
        data.append((name,float(model),float(image),sigma))
    add('top',cast(crown)[:,1].min(),c['apex'])
    a=cast(ring(.57,3.53))[:,0]
    add('left edge',min(a),c['edges'][0])
    add('right edge',max(a),c['edges'][1])
    A=c['az']
    for i,y in enumerate(c['hoops']):
        if y is None:continue
        level=1.584+.338*i if new else 1.57+.379*i
        add('band '+str(i+1),cast([[.578*sin(A),level,.578*cos(A)]])[0,1],y,2.4)
    add('cloth',cast([[.584*sin(A),2.362 if new else 2.16,.584*cos(A)]])[0,1],c['cloth'],5)
    if id=='prem-inner':
        for name,level,v in [('floor',.322,185),('sill',2.065,139)]:
            add(name,cast([[0,level,-11.12]])[0,1],v,3.6)
    if id=='sojourn-side':
        add('coil foot',max(cast(ring(1.48,.461))[:,1]),427,4.2)
        add('wall foot',cast([[11.12,.322,0]])[0,1],361,4.2)
    if id=='dh-reverse09':
        add('cope near y',cast([[2.847,.47,0]])[0,1],833,9)
        add('cope back y',cast([[-2.847,.47,0]])[0,1],728,9)
        add('bowl x',cast([[0,.575,6.43]])[0,0],185,18)
        add('bowl y',cast([[0,.575,6.43]])[0,1],767,18)
    return data


def solve(id):
    c=spec[id]
    if id=='prem-inner':
        # Same indexed pose as the pre-change render. Constrain it to the
        # inside of the high shell. Keep the camera unchanged for replay.
        return [6.2884584,8.96175,atan((1.6112731266-6.2884584)/8.96175),
                300/tan(radians(55.07318/2)),0.,0.]
    if id=='sojourn-side':
        return [1.27939,5.56873,atan((2.49452826-1.27939)/5.56873),
                244/tan(radians(60.37015/2)),-pi/2,0.]
    def residual(p):
        # A full-frame 24 mm lens, IF the edited image uses the full
        # 36 mm width, has f = 1280 px. Use only as a soft prior.
        return [(m-y)/k for name,m,y,k in marks(p,id)]+[
            (p[3]-1280.)/106,(p[1]-10.35)/.87,(p[4]-c['az'])/.06,p[5]/.027]
    opt=least_squares(residual,[1.67,10.38,-.016,1215,1.57,.01],
        bounds=([.68,5,-.45,650,1.28,-.12],[2.79,10.57,.5,1580,1.86,.12]),
        loss='soft_l1',f_scale=1.56,x_scale='jac')
    assert opt.success
    return opt.x


def describe(id):
    c=spec[id]
    p=solve(id)
    E,M=frame(p)
    aim=E+M[2]*p[1]/cos(p[2])
    def rms(new):
        errors=[m-y for name,m,y,s in marks(p,id,new) if name.startswith('band') or name=='cloth']
        return round(float(np.mean(np.square(errors))**.5),3)
    result=dict(eye=E.round(7).tolist(),aim=aim.round(7).tolist(),size=c['size'],
        vfov=round(2*degrees(atan(.5*c['size'][1]/p[3])),7),
        bandAndClothRmsPx=[rms(False),rms(True)],
        residualPx={n:round(m-y,2) for n,m,y,s in marks(p,id)})
    if id=='prem-inner':
        result['fromPixels']=[dict(uv=[u,v],level=h,local=intersect(p,u,v,h,c['size']).round(3).tolist())
            for u,v,h in [(718,500,.47),(624,289,.47),(616,439,.486),(561,579,.612),
                          (552,471,.612),(702,252,.322)]]
    else:
        s=-1 if id=='sojourn-side' else 1
        # The tank corners are not fitted to the side camera. A large
        # residual here is useful evidence against a single posed image.
        points=[[s*2.847,.47,3.48],[-s*2.847,.47,-2.74 if s>0 else 3.48]]
        pred=project(p,points,c['size'])
        result['copingResidualPx']=(pred-np.array(c['coping'])).round(2).tolist()
    return result

if __name__=='__main__':
    print(json.dumps({id:describe(id) for id in spec},indent=2))
