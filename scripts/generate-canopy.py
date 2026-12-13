#!/usr/bin/env python3
"""Deterministic, original foliage textures, independent of third-party imagery.
Run from repository root in the materials environment (NumPy, SciPy, Pillow).
"""
from math import cos, sin, pi, sqrt
from pathlib import Path
import random

import numpy as np
from PIL import Image, ImageDraw
from scipy.ndimage import gaussian_filter, distance_transform_edt

OUT = Path(__file__).resolve().parent.parent / 'public/materials'
S = 384


def finish(im, name, size):
    # Extend color under transparent edges. Mipmaps then retain the hue of
    # narrow leaves instead of mixing them with a black transparent surround.
    im = im.resize(size, Image.Resampling.LANCZOS)
    rgba = np.array(im)
    rgb, alpha = rgba[:, :, :3], rgba[:, :, 3]
    mask = alpha < 20
    indices = distance_transform_edt(mask, return_distances=False, return_indices=True)
    rgb[mask] = rgb[indices[0][mask], indices[1][mask]]
    alpha[mask] = 0
    im = Image.fromarray(rgba)
    im.save(OUT / (name + '.webp'), quality=87, exact=True, method=6)


def color(base, power):
    return tuple(min(255, max(0, round(v * power))) for v in base)


def blade(draw, a, b, c, width, col, vein=False):
    # Two tapered halves of a leaf. The middle of the blade may droop or twist.
    mid = ((a[0] + 2 * b[0] + c[0]) / 4, (a[1] + 2 * b[1] + c[1]) / 4)
    dx, dy = a[0] - c[0], a[1] - c[1]
    d = width / max(0.1, sqrt(dx * dx + dy * dy))
    for s in (1, -1):
        p = (b[0] + s * dy * d, b[1] - s * dx * d)
        draw.polygon([a, ((a[0] + 2 * p[0] + mid[0]) / 4, (a[1] + 2 * p[1] + mid[1]) / 4),
                      ((mid[0] + 2 * p[0] + c[0]) / 4, (mid[1] + 2 * p[1] + c[1]) / 4),
                      c, mid], fill=col if s == 1 else color(col, .77))
    if vein:
        draw.line([a, mid, c], fill=color(col, 1.25), width=max(1, int(width / 9)))


def frond():
    r = random.Random(4015).random
    w, h = 768, 2048
    im = Image.new('RGBA', (w, h))
    d = ImageDraw.Draw(im)
    # Open pinnate crown with uneven leaflet ranks and wind gaps.
    for s in (1, -1):
        for i in reversed(range(106)):
            t = .066 + (i + r() * .7) * .0083
            if r() < .086:
                continue
            x, y = w / 2, h * (1 - t)
            length = w * (sin(t * pi) ** .78) * (.336 + .15 * r())
            advance = h * (.022 + .084 * r() + .054 * t) * (1 - t * .62)
            col = color((98, 118, 51) if i > 10 else (113, 110, 60), .64 + .57 * r() + t * .16)
            blade(d, (x, y), (x + s * length * .64, y - advance * (.22 + r() * .29)),
                  (x + s * length, y - advance), 13 + r() * 8, col, True)
    d.polygon([(w / 2 - 18, h), (w / 2 + 18, h), (w / 2, 12)], fill=(103, 100, 50))
    d.polygon([(w / 2 - 13, h), (w / 2 - 1, h), (w / 2, 12)], fill=(178, 162, 92))
    finish(im, 'coconut', (384, 1024))


def spray():
    r = random.Random(1056).random
    n = 1024
    im = Image.new('RGBA', (n, n))
    d = ImageDraw.Draw(im)
    # Concentric sprays of articulated leaflets. Each plane covers a cluster
    # of fine twigs instead of a square filled with unconnected leaves.
    for b in range(19):
        k = b * 2.4 + .3 * r()
        u, v = .5, .5
        stem = .115 + r() * .251
        x = .5 + stem * sin(k)
        y = .5 + stem * cos(k)
        d.line([(u*n, v*n), ((x+u)*n/2+9, (y+v)*n/2+10), (x*n, y*n)], (63, 57, 40), 5)
        for j in range(8):
            a = k + (r() - .5) * 4.57
            l = .049 + r() * .119
            a0 = .5 + (x - .5) * (.72 + r() * .28)
            b0 = .5 + (y - .5) * (.72 + r() * .28)
            p, q = (a0 * n, b0 * n), ((a0 + l*sin(a))*n, (b0 + l*cos(a))*n)
            d.line([p, q], (78, 77, 42), 3)
            lum = .57 + .47 * r() + .9 * stem
            for leaf in range(6):
                t = leaf * .136 + r() * .12
                angle = a + (1 if leaf % 2 else -1) * (r() * .9 + .54)
                u, v = a0 + t * l * sin(a), b0 + t * l * cos(a)
                size = .021 + r() * .042
                xx, yy = u + size * sin(angle), v + size * cos(angle)
                if not (.01 < xx < .99 and .01 < yy < .99):
                    continue
                base = (114, 124, 65) if r() < .19 else (77, 102, 55)
                blade(d, (u*n, v*n), ((u+xx)*n/2+r()*12-6, (v+yy)*n/2+r()*14-7),
                      (xx*n, yy*n), size*n*(.11+r()*.32), color(base, lum*(.71+.66*r())), True)
    finish(im, 'twig', (512, 512))


def broadleaf(seed, top=False):
    # Render projected foliage from a hierarchy of scaffold limbs, shoots
    # and leaf clusters. Leaves in front shade twigs deeper in the volume.
    rng = np.random.default_rng(8521 + seed)
    r = random.Random(3597 + seed).random
    n = S*2
    im = Image.new('RGBA', (n, n))
    d = ImageDraw.Draw(im)
    fork = .22 + r() * .13
    base = (79, 97, 55) if seed in (0, 2, 3, 5) else (90, 105, 56)
    if not top:
        d.polygon([(n*.466, n), (n*.484, n*.96), (n*.494, n*(1-fork)),
                   (n*.514, n*(1-fork)), (n*.518, n*.966), (n*.535, n)], (67, 58, 44))
        d.line([(n*.511,n),(n*.506,n*(1-fork))], (101,88,68), 3)
    samples = []
    for i in range(21):
        t = (i + r()) / 21
        a = i * 2.4 + r() * .34
        h = fork + (.47 - fork) * t + r() * .052
        radius = (.24 + .15*r()) * (1 - .68*t*t)
        cen = np.array([.5 + sin(a)*radius, .32 + .5*t + .12*r(), .5 + cos(a)*radius])
        if seed in (1, 3):
            cen[1] += (1 - t) * .096
        src = np.array([.5, h - .06, .5])
        mid = .56 * src + .44 * cen + rng.uniform(-.05, .05, 3)
        def project(p):
            return (p[0]*n, (p[2] if top else 1-p[1])*n)
        def rod(p, q, width):
            d.line([project(p),project(q)], (56, 49, 37), width)
        rod(src, mid, 9 if i < 14 else 6)
        rod(mid, cen, 6)
        for j in range(11):
            branch = cen + rng.normal(0, [.062, .047, .062])
            rod(cen, branch, 3)
            # Widely spaced shoots and a heavier centre give a translucent edge.
            count = 17
            offsets = rng.normal(0, [.033, .024, .032], (count, 1, 3))
            leaves = branch + offsets + rng.normal(0, [.014, .014, .014], (count, 11, 3))
            local = offsets[:,:,1] * 6.6 + rng.normal(.97, .166, (count, 1))
            lum = np.clip((local + rng.normal(0,.19,(count,11))) * (.59 + .63*cen[1]), .2, 1.85)
            samples.append(np.column_stack([leaves.reshape(-1,3),lum.reshape(-1)]))
    pts = np.concatenate(samples)
    # Scale the overall tree once, keeping the lower stem at the tile centre.
    for col in (0, 2):
        pts[:,col] = .5 + (pts[:,col]-.5) * (.48/np.abs(pts[:,col]-.5).max())
    pts[:,1] *= .965/pts[:,1].max()
    depth = 1 if top else 2
    pts = pts[np.argsort(pts[:,depth])]
    for x,y,z,b in pts:
        u,v = project((x,y,z))
        if depth == 1:
            b *= 1.06
        dx = 2.6 + r()*5.4
        dy = r()*7 - 3.5
        d.polygon([(u-dx,v-dy),(u,v-2-r()*4),(u+dx,v+dy),(u,v+2+r()*4)], color(base,b))
    return im


def palm(top):
    n = S*2
    im = Image.new('RGBA', (n,n))
    d = ImageDraw.Draw(im)
    r = random.Random(921).random
    if not top:
        d.polygon([(n*.48,n),(n*.497,n*.211),(n*.511,n*.211),(n*.52,n)], (83,76,59))
    for i in range(27):
        a = i*2.4 + r()*.25
        lift = .14 + .15*r()
        length = .31 + r()*.136
        def proj(t):
            x = .5 + length * t * cos(a)
            if top:
                y = .5 + length * t * sin(a)
            else:
                y = .215 - lift*2*t + t*t*(.34 + .37*(1-i/26))
            return (x*n,y*n)
        d.line([proj(j/16) for j in range(17)], (91,94,46), 3)
        for j in range(39):
            t = .08 + .912*j/39
            x,y = proj(t)
            l = (.019 + .09*sin(t*pi)) * n
            for s in (-1,1):
                dx = sin(a)*l*s*.69 + cos(a)*l*.37
                dy = cos(a)*l*s*.69 if top else l * (.74 + r()*.47)
                col = color((96,112,58), .54 + i/50 + r()*.32)
                blade(d,(x,y),(x+dx*.67,y+dy*.21),(x+dx,y+dy),7,col)
    return im


def atlas():
    atlas = Image.new('RGBA',(S*8,S*6))
    for slot in range(12):
        tree = palm(slot==11) if slot in (7,11) else broadleaf(slot%8,slot>=8)
        atlas.paste(tree,((slot%4)*S*2,(slot//4)*S*2))
    finish(atlas,'woodland',(S*4,S*3))



def grasses():
    # Thin, pointed grass blades, occasional straw and scattered seedheads.
    # Stems do not fill a rectangle. A single irregular wedge of roots
    # fades down into the ground across the width of each spray.
    im = Image.new('RGBA', (3072, 768))
    d = ImageDraw.Draw(im)
    r = random.Random(3271).random
    for j in range(4):
        u = 384 + j * 768
        tilt = sin(1.35 + j*3.1) * 55
        for i in range([83, 65, 29, 41][j]):
            v = 778
            x = u + (r()-.5) * (210 if j==2 else 345)
            a = (x-u) / 179
            offset = a * (90 + r()*53) + tilt*.54 + (r()-.5)*133
            flower = j==2 and r()<.35
            l = ((293 + 229*r()) if j < 2 else (151+226*r())) * (1-.4*abs(a))
            w = 3.5 + r()*6.6
            col = color([(150,148,89),(161,141,81),(193,165,102),(134,143,82)][j], .63+r()*.62)
            if flower:
                l = 463 + 209*r()
                offset *= .6
                w = 2 + r()
                head = 37 + r()*54
                col = color((200,178,116),.87+.22*r())
                d.line([(x,v),(x+offset*.42,v-l*.59),(x+offset,v-l)],col,round(w*2))
                for b in range(14):
                    q = b/14
                    dx, dy = x+offset+offset*q*.15,v-l-q*head
                    s = (1 if b%2 else -1)*(1-q*.7)
                    blade(d,(dx,dy),(dx+s*4,dy-8),(dx+s*10,dy-17),3.4,col)
            else:
                blade(d,(x,v),(x+offset*.23, v-l*(.69+r()*.59)),(x+offset,v-l), w,col)
    arr = np.asarray(im).copy()
    shade = np.clip((np.arange(768)/768-.59)*2.4,0,1)[:,None,None]
    arr[:,:,:3] = arr[:,:,:3] * (1 - .44 * shade**2)
    finish(Image.fromarray(arr),'pasture',(1024,256))


def tilth():
    n = 1024
    rng = np.random.default_rng(612)
    def noise(s):
        p = gaussian_filter(rng.standard_normal((n,n)),s,mode='wrap')
        return p / p.std()
    fine = noise(.46)
    cover = np.clip(noise(31)*.19 + noise(6)*.19 + .47, 0, 1)
    grit = .87 + noise(1.23)*.059 + fine*.123 + noise(17)*.044 + noise(4)*.053
    grit += .235*(fine>1.47) - .139*(fine<-1.34)
    rgb = ((1-cover[:,:,None])*[142,130,113] + cover[:,:,None]*[118,119,93]) * grit[:,:,None]
    im = Image.fromarray(rgb.clip(0,255).astype('uint8'))
    d = ImageDraw.Draw(im)
    r = random.Random(513).random
    for i in range(11631):
        x,y = r()*n,r()*n
        if r() > .24+cover[int(y),int(x)]:
            continue
        t = r()*2*pi
        l = 2.3 + r()**2 * 24
        w = .6 + r()**3*1.9
        u,v = x+l*cos(t),y+l*sin(t)
        col = color((173,153,126) if r()<.8 else (131,132,89),.49+r()*.66)
        d.line([(x+1.2,y+1.4),(u+1.2,v+1.4)], color(col,.54), round(w))
        d.line([(x,y),(u,v)],col,round(w))
        if r()<.12:
            d.ellipse([x-2,y-1,x+1,y+2],color(col,1.3))
    im.save(OUT / 'tilth.webp', quality=84)

if __name__ == '__main__':
    grasses()
    tilth()
    spray()
    frond()
    atlas()
