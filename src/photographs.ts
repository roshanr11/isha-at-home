import records from '../data/photo-views.json'
import { views } from './views'
import { end } from './years'

export const photographs = records
export type Photograph = (typeof records)[number]
export const photoAt = (view:number)=>records.find(p=>p.view===view)

export function photographicState(p:Photograph) {
  const [h,m,s]=p.clock?.split(':').map(Number) ?? [views[p.view].hour,0,0]
  const solarDate=p.basis==='clock' ? p.date! : ''
  return {
    date:p.date ?? end,
    hour:p.lightHour ?? h+m/60+s/3600,
    month:solarDate ? Number(solarDate.slice(5,7)) : 12,
    solarDate,
  }
}

// Preserve the calibrated ray at all four corners. If a narrow visitor
// screen needs extra vertical extent, enlarge the field around the image
// and mark the original frame. One vertical FOV cannot fit all aspects.
export function plate(p:Photograph,width:number,height:number) {
  const aspect=p.size[0]/p.size[1]
  const w=Math.min(width,height*aspect)
  const h=w/aspect
  const theta=views[p.view].fov*Math.PI/360
  return {w,h, fov:360*Math.atan(Math.tan(theta)*height/h)/Math.PI}
}
