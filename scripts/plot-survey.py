"""Draw the secondary-map proposal after running check-survey.py.

© OpenStreetMap contributors, ODbL 1.0. No imagery or satellite raster
is used in the drawing. See research/survey.md for the H3 control.
"""
import json
from pathlib import Path
from html import escape

ROOT = Path(__file__).resolve().parents[1]
proposal = json.loads((ROOT/'.cache/survey/ways.json').read_text())
paths = json.loads((ROOT/'data/routes.json').read_text())
sites = {a['id']: (a['x'], a['z']) for a in json.loads((ROOT/'data/landmarks.json').read_text())}
blue, red, ink, grey = '#226e83', '#ba4d20', '#18363e', '#748684'
paper, grid = '#fbfaf5', '#deded6'
out = ['''<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="1000" viewBox="0 0 1200 1000" role="img">
<title>Route and planting evidence near Sarpa Vasal and Adiyogi</title>
<desc>A north-up map of the reconstructed parallel path, secondary OpenStreetMap parcels, and the statistical boundary separating the shrine from the Adiyogi pivot.</desc>
<style>
text{font-family:DejaVu Sans,sans-serif;fill:#18363e;font-size:15px}
.title{font-size:29px;font-weight:bold}
.h{font-size:18px;font-weight:bold}
.small{font-size:13px}
.tag{font-size:14px;font-weight:600;paint-order:stroke;stroke:#fbfaf5;stroke-width:4px}
.mute{fill:#667875;font-size:13px}
</style>
<rect width="1200" height="1000" fill="#fbfaf5"/>''']


def label(x, y, text, style='small', anchor='start'):
    out.append(f'<text x="{x}" y="{y}" class="{style}" text-anchor="{anchor}">{escape(text)}</text>')


def line(x, y, dx, dy, color, width, dash='none'):
    out.append(f'<path d="M{x} {y}l{dx} {dy}" stroke="{color}" stroke-width="{width}" stroke-dasharray="{dash}" fill="none"/>')


def dot(x, y, color, r=4):
    out.append(f'<circle cx="{x:g}" cy="{y:g}" r="{r}" fill="{color}" stroke="{paper}" stroke-width="1.6"/>')


def draw(panel, x, y, w, h, origin, scale, bar, markers):
    out.append(f'<clipPath id="{panel}"><rect x="{x}" y="{y}" width="{w}" height="{h}"/></clipPath>')
    out.append(f'<g clip-path="url(#{panel})">')

    def pixel(a, b):
        return x+(a-origin[0])*scale, y+(b-origin[1])*scale

    def path(points, stroke, width, fill='none', dash='none'):
        coords = ' '.join('%.2f,%.2f' % pixel(*p) for p in points)
        tag = 'polyline' if fill=='none' else 'polygon'
        out.append(f'<{tag} points="{coords}" fill="{fill}" stroke="{stroke}" stroke-width="{width}" stroke-dasharray="{dash}" stroke-linecap="round" stroke-linejoin="round"/>')

    for n in range(-600, 1301, 100):
        line(pixel(n,0)[0], y, 0, h, grid, .6)
        line(x, pixel(0,n)[1], w, 0, grid, .6)
    for key, color in [('639660570','#c9dea8'),('1532382029','#82b390'),('640475151','#dbc9ab')]:
        path(proposal['polygons'][key], '#8d967b', 1, color)
    if panel=='overall':
        path(proposal['polygons']['1532382013'], '#8d967b', 1, '#e5e8da', '4,4')
    for pts in proposal['unnamedBuildingFootprints'].values():
        path(pts, '#756759', .9, '#aaa297')
    path(proposal['roads']['965900325/200973134'], '#969693', max(2,scale*5.8))
    # H3 886033b731fffff, southern edge shared with 886033b739fffff.
    path([(148.32,862.73),(605.01,593.27)], '#8c6eac', 2.5, dash='6,5')
    for row in paths:
        if row['id'] in ('sarpa-adiyogi','promenade','sarpa-nandi','nandi-devi','nandi-suryakund',
                         'nandi-spanda','chandrakund','bhiksha'):
            path(row['points'],blue,3)
    path(proposal['roads']['1532382011'][-2:], '#a97d69', 2, dash='2,4')
    alt = proposal['alternateBranchWithInferredFirstSegment']
    path(alt[:2],red,3,dash='6,4')
    path(alt[1:],red,3)
    if panel=='detail':
        for p in (alt[0],alt[-1]):
            dot(*pixel(*p),red,5)
    out.append('</g>')
    out.append(f'<rect x="{x}" y="{y}" width="{w}" height="{h}" fill="none" stroke="#c2c9c2"/>')
    for key, dx, dy, name in markers:
        a, b = pixel(*sites[key])
        dot(a,b,ink,4.5)
        if dx*dx+dy*dy>800:
            line(a,b,dx*.85,dy*.85,ink,.9)
        label(round(a+dx),round(b+dy)+5,name,'tag','start' if dx>0 else 'end')
    a,b=x+w-34,y+47
    line(a,b,0,-17,ink,2)
    label(a,b-23,'N','tag','middle')
    line(x+22,y+h-23,bar*scale,0,ink,3)
    label(x+24+bar*scale,y+h-20,f' {bar} m','tag')


label(32,44,'A second approach from Sarpa Vasal','title')
label(32,72,'Contemporary plan study   /   Isha Yoga Center, Coimbatore   /   North up at both scales','mute')
draw('overall',32,98,518,812,(-200,-502),.49,200,[
    ('bhiksha',14,-7,'Bhiksha Hall'),('spanda',21,-17,'Spanda Hall'),
    ('alayam',16,-12,'Adiyogi Alayam'),('dhyanalinga',-11,-27,'Dome'),
    ('devi',-16,8,'Devi'),('nandi',-16,38,'Nandi'),('suryakund',37,14,'Suryakund'),
    ('sarpa',-24,26,'Sarpa Vasal'),('adiyogi',33,-23,'Adiyogi'),
    ('yogeshwar',31,27,'Yogeshwar'),
])
label(120,200,'Lawn','tag')
label(325,248,'North orchard','tag')
label(173,770,'H3 boundary','tag')
label(241,828,'Unresolved','tag')
label(595,120,'The road crossing and eastern branch','h')
draw('detail',595,140,570,492,(155,108),1.25,100,[
    ('sarpa',12,-17,'Sarpa Vasal'),
])
label(824,255,'Parking','tag')
label(690,358,'Western path','tag')
line(807,352,40,-28,blue,1)
label(1021,335,'Eastern path','tag')
line(1011,331,-92,48,red,1)
label(844,565,'Shared junction','tag')
line(981,558,77,11,ink,1)
label(595,673,'How to read the lines','h')
for i,(color,dash,text) in enumerate([
    (blue,'none','Existing model routes'),
    (red,'none','Secondary OSM way 1532382011'),
    (red,'6,4','Inferred connection to the existing crossing'),
    ('#a97d69','2,4','Unresolved way end at the road centre'),
    ('#969693','none','Narasipuram Road centreline'),
    ('#8c6eac','6,5','H3 cell boundary between Adiyogi and Yogeshwar'),
]):
    y=705+29*i
    line(596,y,62,0,color,3,dash)
    label(676,y+5,text)
label(595,898,'Grey footprints have no confirmed use. Access and distances need field checks.','mute')
line(32,935,1133,0,grid,1)
label(32,960,'© OpenStreetMap contributors under ODbL 1.0, via sadhgurum. H3 geography calculated with h3-py.','small')
label(32,982,'Secondary map and model coordinates only. This is a reconstruction study. See research/survey.md for limitations.','mute')
(ROOT/'research/survey-plan.svg').write_text('\n'.join(out)+'\n</svg>\n')
