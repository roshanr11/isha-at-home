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
const inPeriod = (date: string, v: (typeof versions)[number]) =>
  date >= v.from && (!v.until || date < v.until)
export const active = (date: string, id: string) => inPeriod(date, versions.find((v) => v.id === id)!)
export const milestone = (date: string) => events.filter((e) => iso(e.date) <= date).at(-1) ?? events[0]
export const asYear = (date: string) => Number(date.slice(0, 4))

// A milestone elsewhere on campus must not relabel a place. Read the latest
// represented layer for this site independently of the global timeline.
const layers: Record<string, string[]> = {
  dhyanalinga: ['workshop', 'core', 'temple', 'basin', 'pillar', 'gallery'],
  adiyogi: ['adiyogi','shrine'],
  yogeshwar: ['adiyogi','shrine'],
  alayam: ['halls'],
  spanda: ['halls'],
  devi: ['devi'],
  nandi: ['nandi'],
  chandrakund: ['chandrakund'],
  suryakund: ['suryakund'],
}
export function siteLayers(id: string) {
  const ids = layers[id] ?? ['context']
  return versions.filter((v) => ids.includes(v.id))
}
export function sitePhase(date: string, id: string) {
  return siteLayers(id)
    .filter((v) => inPeriod(date, v))
    .at(-1)
}
export function visible(date: string, id: string) {
  const layer = sitePhase(date, id)
  return !!layer && layer.id !== 'workshop'
}
// A later caption identifies the 2009 tank. Both modern names occur in
// the dated visitor's account. Avoid retroactive labels on the earlier views.
export function label(date: string, id: string, name: string) {
  if (date < '2013-09-04' && id === 'chandrakund') return 'Stone tank'
  if (date < '2013-09-04' && id === 'suryakund') return 'Eastern tank'
  return name
}
export function phase(date: string) {
  return versions.filter((v) => inPeriod(date, v)).at(-1) ?? versions[0]
}
