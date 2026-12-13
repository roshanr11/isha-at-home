"""Generate repeatable, seamless albedo maps and cutout foliage from scratch."""
from pathlib import Path
import numpy as np
from PIL import Image,ImageDraw
from scipy.ndimage import map_coordinates
from math import sin,cos,pi
out=Path(__file__).resolve().parents[1]/'public'/'materials'
out.mkdir(parents=True,exist_ok=True)
rng=np.random.default_rng(413)
N=1024
y,x=np.mgrid[:N,:N]/N
def noise(a,b=None):
    b=b or a
    return map_coordinates(rng.normal(size=(b,a)),[y*b,x*a],mode='grid-wrap',order=2)
def save(name,c,shade):
    rgb=np.asarray(c)*np.clip(shade,.1,1.55)[:,:,None]
    Image.fromarray(np.uint8(np.clip(rgb,0,255))).save(out/(name+'.webp'),quality=89)
grit=rng.normal(size=x.shape)
n2,n8,n24,n80,n220=[noise(a) for a in (3,8,24,80,220)]
rough=.04*n2+.06*n8+.045*n24+.04*n80+.045*n220+.075*grit
save('granite',[135,128,115],1+rough+.11*grit+.04*noise(7,110)+.16*(grit>1.55)-.23*(grit< -1.6))
save('loam',[161,106,69],.99+rough+.07*n2+.08*n8+.09*n220+.18*grit+.3*(n220>1.8))
save('meadow',[147,149,74],1+rough+.06*n8+.09*n2+.09*n80+.1*noise(512,176)+grit*.16)
save('bark',[109,88,65],.98+.07*noise(19,3)+.14*noise(85,9)+.11*noise(180,21)+rough)
save('clay',[185,93,52],1+rough+.035*noise(138,7)+.04*noise(27,3))
save('plaster',[185,100,53],1+.04*grit+.06*n24+.04*n8+.04*n80+.07*noise(211,6)+.07*noise(55,4)+.05*noise(831,23)-.13*(noise(94,7)>1.5))
for name,n,m,c in [('brick',8,24,[165,81,47]),('pavers',5,7,[170,156,133]),('basalt',4,8,[118,107,92])]:
    X=x*n+.005*n80+.002*n220
    Y=y*m+.005*n80+.002*n220
    X+=.5*(np.floor(Y)%2)
    a,b=X%1,Y%1
    d=np.minimum(np.minimum(a,1-a)/n,np.minimum(b,1-b)/m)
    v=rng.normal(size=(m,n))[np.int32(np.floor(Y))%m,np.int32(np.floor(X))%n]
    sh=1+rough+.085*v-.2*np.exp(-d*300)+.17*((a<.012)|(b<.012))
    j=.002 if name=='brick' else .0014
    save(name,c,np.where(d<j,(.62 if name=='brick' else .37)+rough,sh))
# Continuous branches with tapered lanceolate leaves and varied greens
def canopy(palm):
    img=Image.new('RGBA',(N,N))
    g=ImageDraw.Draw(img)
    def leaf(a,b,ang,length,width,lum):
        tint=rng.uniform(.8,1.15)
        c=np.clip(np.array([141*tint,164,73/tint])*lum,0,254)
        pts=[(a+cos(ang)*u*length-sin(ang)*v*width,b+sin(ang)*u*length+cos(ang)*v*width) for u,v in [(0,0),(.18,-.7),(.48,-1),(.85,-.4),(1,0),(.72,.55),(.33,1)]]
        g.polygon(pts,tuple(c.astype(int)))
        g.polygon([pts[i] for i in (0,4,5,6)],tuple((c*.77).astype(int)))
    if palm:
        for i in range(66):
            t=i/66
            for side in (-1,1):
                leaf(512,980-908*t,-pi/2+side*rng.uniform(.71,1.25)*(1.2-.5*t),rng.uniform(295,435)*sin(.27+t*2.7)**.5,12,rng.uniform(.55,1.3))
        g.line([(512,1024),(512,65)],fill=(151,141,81),width=10)
    else:
        def sprig(a,b,angle,l,depth):
            end=(a+l*cos(angle),b+l*sin(angle))
            g.line([(a,b),end],fill=(92,81,43),width=2+depth)
            if depth:
                for i in range(4):
                    t=.36+i*.21
                    sprig(a+t*l*cos(angle),b+t*l*sin(angle),angle+(-1)**i*rng.uniform(.25,1.15),l*rng.uniform(.54,.73),depth-1)
            else:
                for i in range(8):
                    t=i/8
                    leaf(a+t*l*cos(angle),b+t*l*sin(angle),angle+(-1)**i*rng.uniform(.4,1.14),rng.uniform(35,68),rng.uniform(9,19),rng.uniform(.52,1.42))
        for j in range(6):sprig(512,550,j*pi/3,206,3)
    img.save(out/('palm.webp' if palm else 'leaves.webp'),quality=92)
canopy(False);canopy(True)
