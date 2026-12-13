import timeline from '../data/timeline.json'
import versions from '../data/versions.json'
export const start = '1993-01-01',
  end = versions.at(-1)!.from
export function iso(d: string) {
  return (d + '-01-01').slice(0, 10)
}
export const events = [
  ...timeline,
  {
    id: 'present',
    date: end,
    title: 'Present study',
    description:
      'This layer adds public routes, ponds, trees and undated buildings for context. The date is the project endpoint in India, not the date of a survey.',
    uncertainty: 'The landscape combines observations from several years.',
    sources: ['osm-campus', 'dh-campus-aerial', 'dem-velliangiri'],
    status: 'illustrative',
    confidence: 'illustrative',
    leads: [],
    precision: 'snapshot',
    type: 'snapshot',
  },
]
export function active(date: string, id: string) {
  const v = versions.find((v) => v.id === id)!
  return date >= v.from && (!v.until || date < v.until)
}
export const milestone = (date: string) => events.filter((e) => iso(e.date) <= date).at(-1) ?? events[0]
export const asYear = (date: string) => Number(date.slice(0, 4))
export function visible(date: string, id: string) {
  if (id === 'dhyanalinga') return active(date, 'core')
  if (id === 'adiyogi' || id === 'yogeshwar') return active(date, 'adiyogi')
  if (id === 'alayam' || id === 'spanda') return active(date, 'halls')
  if (id === 'devi') return active(date, 'devi')
  return active(date, 'context')
}
export function phase(date: string) {
  return versions.filter((v) => active(date, v.id)).at(-1) ?? versions[0]
}
