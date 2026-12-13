"""Fit pose only on the third photograph of Dhyanalinga. No image pixels needed.
The mesh dimensions and controls predate discovery of the new source. Independent
vertical checks use the roof and back wall, excluded from optimization.
"""
from scipy.optimize import least_squares
import numpy as np, json

# Each row is local x, y, z (m) then u,v in the native 1000 x 600 image.
# The junction with the copper coils and stone apex are more reliable than
# the flame centers or decoration, which vary with the occasion.
fit = np.array([
  [0,4.191,0,500,318],
  [0,2.16,.585,500,395],
  [-1.44,1.441,0,431,449], [1.44,1.441,0,569,449],
  [-.643,.322,6.96,421,575], [.643,.322,6.96,573,575],
  [-.643,1.261,6.96,422,459], [.643,1.261,6.96,574,459]])
test = np.array([
  [0,9.82*.962,0,501,98],
  [0,1.84,-11.12,500,445],
  [0,.322,-11.12,500,488],
  [-2.645,.456,3.225,316,519], [2.645,.456,3.225,681,519],
  [0,.573,6.43,500,531]])
def project(p,rows):
    height,dist,pitch,focal=p
    x,y,z=rows[:,:3].T
    dy=y-height
    dz=dist-z
    a,b=np.sin(pitch),np.cos(pitch)
    w=b*dz+a*dy
    return np.column_stack((500+focal*x/w,300-focal*(b*dy-a*dz)/w))
def residual(p):
    return (project(p,fit)-fit[:,3:]).ravel()
result=least_squares(residual,[1.7,11,.26,505],bounds=([.5,8,.02,260],[3.2,14,.6,920]),loss='soft_l1',f_scale=6)
h,d,p,f=result.x
# Same local frame as views.ts. Pose encoding is x y z pitch yaw and vertical FoV.
angle=np.radians(180-97.24)
cam=[23.5+d*np.sin(angle), h, -29.5+d*np.cos(angle),p,angle,np.degrees(2*np.arctan(300/f))]
def details(points):
    xy=project(result.x,points)
    target=points[:,3:]
    return {'pixels':target.tolist(),'projected':xy.round(2).tolist(),'errors':(xy-target).round(2).tolist()}
print(json.dumps(dict(reference='dh-inner-wide',camera=cam,localEye=[0,h,d],focalPx=f,
    query='v=0&hour=20&mode=fly&cam='+','.join(f'{v:.8f}' for v in cam),
    fit=details(fit),checks=details(test)),indent=2))
