import { Vector3 } from 'three'
import landmarks from '../data/landmarks.json'
import { toYaw } from './geo'
import fit from '../data/gallery-fit.json'
import seated from '../data/seated-check.json'
import rear from '../data/rear-check.json'
import chamber from '../data/chamber-fit.json'
const overhead = chamber['prem-inner']
const side = chamber['sojourn-side']
const reverse = chamber['dh-reverse09']
export const site = (id: string) => landmarks.find((p) => p.id === id)!
export function at(id: string, x: number, y: number, z: number) {
  const l = site(id)
  return new Vector3(x, y, z)
    .applyAxisAngle(new Vector3(0, 1, 0), toYaw(l.bearing ?? 180))
    .add(new Vector3(l.x!, 0, l.z!))
}
export function local(id: string, x: number, z: number) {
  const p = site(id),
    a = toYaw(p.bearing ?? 180),
    dx = x - p.x!,
    dz = z - p.z!
  return [dx * Math.cos(a) - dz * Math.sin(a), dz * Math.cos(a) + dx * Math.sin(a)] as const
}
function view(id: string, name: string, eye: number[], aim: number[], fov = 53, hour = 9, fly = false) {
  const point = ([x, y, z]: number[]) => at(id, x, y, z)
  return { id, name, eye: point(eye), aim: point(aim), fov, hour, fly }
}
export const views = [
  view('dhyanalinga', 'Axial approach', fit.eye, fit.aim, fit.vfov, 20),
  view('dhyanalinga', 'Along the colonnade', [fit.eye[0]+1.9, fit.eye[1], fit.eye[2]], fit.aim, fit.vfov, 15),
  view('dhyanalinga', 'Stone threshold', [-0.09458, 1.52, 16.10996], [0.0573, 0.61, 0], 38.1631, 19),
  view('dhyanalinga', 'Above the dome', [20, 21, 43], [0, 3, 5], 49, 9, true),
  view('devi', 'The forecourt', [3, 1.65, 30], [0, 2.6, 14], 53, 9),
  view('devi', 'Triangular plan', [5, 51, 24], [0, 0, 1], 54, 15, true),
  view('adiyogi', 'The unveiling', [0, 1.65, 49.1], [0.35, 13.99, 0], 44.41, 10),
  view('adiyogi', 'Across the plaza', [34, 1.65, 47], [0, 13, 1], 46, 16),
  view('adiyogi', 'In profile', [57, 6, 4], [0, 14, 0], 49, 8, true),
  view('nandi', 'Facing the dome', [6, 1.68, 11], [0, 2.24, 0], 48, 10),
  view('ponds', 'Lotus ponds', [-22.66, 1.7, -4.11], [0.154, 1.2, -1.215], 55, 8),
  view('sarpa', 'Sarpa Vasal', [-.095, 1.60, 12.348], [-.118, 4.167, 1.67],52.175),
  view('suryakund', 'Suryakund', [5, 22, 65], [0, 2, 0], 50, 10, true),
  view('spanda', 'Spanda Hall', [20, 14, 78], [0, 5, 0], 54, 10, true),
  view('alayam', 'Adiyogi Alayam', [36, 22, 100], [0, 5, 0], 55, 9, true),
  view('chandrakund', 'Chandrakund', [14, 12, 30], [0, 2, 0], 55, 10, true),
  view('bhiksha', 'Bhiksha Hall', [25, 16, 104], [0, 4, 0], 55, 10, true),
  view('sadhana', 'Sadhana halls', [20, 22, 44], [0, 4, 0], 55, 10, true),
  view('dhyanalinga', 'Velliangiri foothills', [55, 87, 340], [0, 60, -220], 56, 8, true),
  // Archive study inside the ordinary walk boundary. Fly mode never
  // changes the visitor path or implies access to the photo position.
  view('dhyanalinga', 'Chamber lamps', [0, 1.25533712, 11.07878651], [0, 4.7347103, 0], 64.00345087, 20, true),
  view('dhyanalinga','Above the water', overhead.eye,overhead.aim,overhead.vfov,20,true),
  view('dhyanalinga','Copper coils',side.eye,side.aim,side.vfov,20,true),
  view('nandi','From the palm grove',[-10.15,1.554,13.536],[.917,2.326,0],24.81480851,8.6925),
  view('dhyanalinga','September 2009', reverse.eye,reverse.aim,reverse.vfov,23.2275,true),
  view('dhyanalinga','Sarva Dharma pillar',[4.039,1.741,40.317],[0,2.168,37.984],65.967,16.8796),
  view('chandrakund','Stone courses',[-2.11018,-6.05718,-2.4446],[-4.76828,-7.50536,-8.75628],47.638,10,true),
  view('suryakund','Falling water',[14.2523,4.80715,.59777],[8.67273,.73289,1.72418],44.133,12.62,true),
  view('suryakund','Pool and steps',[12.59734,-.15,14.99206],[9.01835,-1.16145,9.06182],55.15,10,true),
  view('adiyogi','January twilight',[.4127,2.1678,46.0506],[-.6752,19.3822,0],54.2407,18.45,true),
  view('dhyanalinga','From the cells',seated.eye,seated.aim,seated.vfov,20,true),
  view('dhyanalinga','Rear silhouette',rear.pose.eye,rear.pose.aim,rear.pose.vfov,10,true),
  view('spanda','Garden shelters',[-3.7394,1.4001,40.6717],[-23,2.4519,47.8535],18.8137,10),
  view('adiyogi','South promenade',[-5.7,1.65,400.56884816547],[2.22169197397,32.31589633199,0],17.93392768305,11),
]

// These settings remain independent of the eye point and apply to both dates.
// A source's first verified archive date only gates its optional depiction.
export const studies = {
  ordinary: 'Ordinary light',
  sparse: 'Single lamp · night',
  lamps: 'Perimeter lamps · night · pictured by Jul 2014',
  haze: 'Diffuse backlight · day · pictured by May 2022',
  rays: 'Amber shafts · night · present study',
} as const
export type Study = keyof typeof studies
export function studyFor(i: number, value?: string | null): Study {
  if (value && Object.hasOwn(studies, value)) return value as Study
  return i === 19 ? 'lamps' : i === 21 ? 'rays' : i === 23 ? 'sparse' : i === 30 ? 'haze' : 'ordinary'
}
