import { photographicState, photoAt, plate, type Photograph } from './photographs'
import { localFlightFloor } from './tank-openings'
import daily from '../data/daily.json'
import { Ambience } from './sound'
import '@fontsource/libre-caslon-display/latin-400.css'
import './style.css'
import * as T from 'three'
import {
  Compass,
  BookOpenText,
  Volume2,
  VolumeX,
  Focus,
  Sun,
  Moon,
  Expand,
  Minimize,
  Settings2,
  Play,
  Pause,
  ChevronLeft,
  ChevronRight,
  ChevronDown,
  ChevronsLeftRight,
  ArrowUpRight,
  Columns2,
  Info,
  X,
  MapPinned,
  Bookmark,
  Share2,
  EyeOff,
  Footprints,
  LocateFixed,
  Clock3,
  RotateCcw,
  MoveUpRight,
  Plus,
  Minus,
} from 'lucide'
import { views, site, studyFor, studies } from './views'
import { create, height, blocked } from './world'
import { events, iso, start, end, milestone, sitePhase, phase, active, asYear, label } from './years'
import { record, directory, book, eventPanel, dateFields, human, credits, icon, mapSVG } from './panels'
const $ = <E extends HTMLElement = HTMLElement>(id: string) => document.getElementById(id)! as E
const clamp = T.MathUtils.clamp
const q = new URLSearchParams(location.search)
const num = (k: string, n: number, lo: number, hi: number) =>
  q.has(k) && Number.isFinite(Number(q.get(k))) ? clamp(Number(q.get(k)), lo, hi) : n
const day = (s: string | null, def: string) =>
  s &&
  /^\d{4}-\d\d-\d\d$/.test(s) &&
  s >= start &&
  s <= end &&
  isFinite(Date.parse(s)) &&
  new Date(s).toISOString().slice(0, 10) === s
    ? s
    : def
const linkDate = (key: string, fallback: string) => {
  const s = q.get(key)
  return day(s && /^\d{4}$/.test(s) ? iso(s) : s, fallback)
}
let date = linkDate('date', end),
  past = linkDate('past', '1995-01-01'),
  idx = Math.round(num('v', 0, 0, views.length - 1))
let borders=q.has('border') ? q.get('border')==='1' : idx===32
let lightingStudy=studyFor(idx,q.get('study'))
let photograph=q.get('frame')==='1' ? photoAt(idx) : undefined
let solarDate=day(q.get('solarDate'),'')
let month = solarDate ? Number(solarDate.slice(5,7)) : Math.round(num('month', 12, 1, 12)),
  rain = q.get('rain') === '1'
const reduce = matchMedia('(prefers-reduced-motion: reduce)')
let showerTimer = 0
let hour = num('hour', views[idx].hour, 0, 23.99),
  wipe = num('compare', 0, 0, 0.97),
  speed = 1
let panel = '',
  playTimer = 0,
  mist = q.get('mist') === '1',
  highlight = q.get('changes') === '1',
  quiet = false,
  wide = (idx >= 6 && idx <= 8) || idx===28 || idx===32
let mode = views[idx].fly ? 'fly' : 'walk',
  selected = views[idx].id,
  festival = q.get('festival') === '1'
const canvas = $<HTMLCanvasElement>('world')
const noGL =
  q.get('map') === '1' ||
  !canvas.getContext('webgl2', { antialias: true, preserveDrawingBuffer: true, alpha: false })
if (noGL) wipe = 0
const w = noGL ? null : create(canvas, true)
const ambience = new Ambience()
const cam = w?.cam ?? new T.PerspectiveCamera()
cam.rotation.order = 'YXZ'
let pivot = views[idx].aim.clone()
function setPose(i: number) {
  const v = views[i]
  idx = i
  selected = v.id
  cam.position.copy(v.eye)
  cam.lookAt(v.aim)
  cam.rotation.set(cam.rotation.x, cam.rotation.y, 0, 'YXZ')
  pivot.copy(v.aim)
  cam.fov =
    v.fov +
    (innerWidth / innerHeight < 0.74 && !v.fly && i!==32 ? Math.min(35, (0.95 - innerWidth / innerHeight) * 58) : 0)
  cam.updateProjectionMatrix()
  mode = v.fly ? 'fly' : 'walk'
}
setPose(idx)
const custom = q.get('cam')?.split(',').map(Number)
if (custom?.length === 6 && custom.every((x) => isFinite(x) && Math.abs(x) < 10000)) {
  cam.position.fromArray(custom)
  cam.rotation.set(clamp(custom[3], -1.55, 1.55), custom[4], 0, 'YXZ')
  cam.fov = clamp(custom[5], 12, 165)
  cam.updateProjectionMatrix()
}
if (['walk', 'orbit', 'fly'].includes(q.get('mode')!)) mode = q.get('mode')!
const first = Date.parse(start),
  last = Date.parse(end),
  days = (d: string) => (Date.parse(d) - first) / 86400000,
  total = days(end)
const mark = (d: string) => (days(d) / total) * 100
const button = (id: string, i: typeof X, title: string, text = '') =>
  `<button id="${id}" title="${title}" aria-label="${title}">${icon(i)}${text ? '<span>' + text + '</span>' : ''}</button>`
const logo = `<svg viewBox="0 0 60 54" width="52" height="46" fill="none" stroke="currentColor" stroke-width="1.6"><path d="M30 43C19 33 19 19 30 5C41 19 41 33 30 43ZM30 43Q11 41 9 15Q29 20 30 43ZM30 43Q49 41 51 15Q31 20 30 43ZM30 43Q13 48 2 28Q22 28 30 43ZM30 43Q47 48 58 28Q38 28 30 43M12 49Q30 46 48 49"/><circle cx="30" cy="25" r="2" fill="currentColor"/></svg>`
const ticks = ['1993-01-01', '1999-06-24', '2005-01-01', '2010-01-30', '2017-02-24', '2021-01-01', end]
$('ui').innerHTML = `
<div id="frame" aria-hidden="true" hidden></div><div id="fallback" hidden></div><div class="vignette"></div>
<header><button id="home" aria-label="Home viewpoint">${logo}<span>Isha Yoga Center<small>THROUGH TIME</small></span></button>
<nav>${button('map', Compass, 'Explore places', 'Explore')}${button('sound', VolumeX, 'Ambient sound')}${button('sun', Sun, 'Light and atmosphere')}${button('settings', Settings2, 'Viewing controls')}${button('full', Expand, 'Fullscreen')}</nav></header>
<div id="divider" hidden><button id="drag" role="slider" aria-label="Comparison divider" aria-valuemin="3" aria-valuemax="97">${icon(ChevronsLeftRight)}</button></div>
<div id="pair" hidden><button id="then"></button><button id="now"></button></div>
<div id="safe" hidden><span id="overlap">New geometry overlaps this position.</span> <button id="move">Move to safety</button></div>
<div id="festival" hidden></div>
<div id="tools">${button('center', LocateFixed, 'Reset camera')}${button('plus', Plus, 'Zoom in')}${button('minus', Minus, 'Zoom out')}</div>
<section id="bottom">
<div class="caption"><div><button id="tag"></button><button id="place" title="Open field notes"><span></span>${icon(Info)}</button></div>
<div class="actions">${button('history', BookOpenText, 'Open historical chapters', 'History')}${button('compare', Columns2, 'Compare dates', 'Compare')}</div></div>
<div class="timeline">
<button id="year" title="Choose a date"></button><div class="play">${button('back', ChevronLeft, 'Previous change')}${button('play', Play, 'Play timeline')}${button('next', ChevronRight, 'Next change')}</div>
<div class="track"><div id="ruler"></div><div id="progress"></div>
${events.map((e) => `<i style="left:${mark(iso(e.date))}%"></i>`).join('')}
<input id="timeline" type="range" min="0" max="${total}" aria-label="Historical timeline">
${ticks.map((d, i) => `<button style="left:${mark(d)}%" class="tick t${i}" data-jump="${d}">${asYear(d)}</button>`).join('')}</div>
</div></section>
<div id="toast" role="status" hidden></div>
<div id="scrim" hidden></div><section role="dialog" aria-modal="true" aria-label="Explore" id="drawer" hidden><button id="close" aria-label="Close">${icon(X)}</button><div id="content"></div></section>
${button('restore', Focus, 'Show controls')}
`
const slider = $<HTMLInputElement>('timeline')
function framePhoto(){
  const mask=$('frame')
  mask.hidden=!photograph || noGL
  if(!photograph)return
  const {w,h,fov}=plate(photograph,innerWidth,innerHeight)
  mask.style.width=w+'px'
  mask.style.height=h+'px'
  cam.fov=fov
  cam.updateProjectionMatrix()
}
function freeCamera(){
  if(!photograph)return
  photograph=undefined
  $('frame').hidden=true
}
framePhoto()
let toastTimer = 0
function notify(s: string) {
  $('toast').textContent = s
  $('toast').hidden = false
  clearTimeout(toastTimer)
  toastTimer = window.setTimeout(() => ($('toast').hidden = true), 3400)
}
function pose() {
  return [...cam.position.toArray(), cam.rotation.x, cam.rotation.y, cam.fov].join(',')
}
function address() {
  const link = new URL(location.href)
  link.search = ''
  link.hash = ''
  for (const [k, v] of Object.entries({
    date,
    v: idx,
    study: lightingStudy,
    border:+borders,
    cam: pose(),
    hour,
    mode,
    compare: wipe,
    past,
    changes: +highlight,
    mist: +mist,
    festival: +festival,
    month,
    rain: +rain,
  }))
    link.searchParams.set(k, String(v))
  if(photograph)link.searchParams.set('frame','1')
  if(solarDate)link.searchParams.set('solarDate',solarDate)
  if (noGL) link.searchParams.set('map', '1')
  return link.href
}
const heading = () => (-cam.rotation.y * 180) / Math.PI
let lastFrame = ''
let pending = false,
  isMoving = false,
  settle = 0
function paint() {
  pending = false
  ambience.update(cam, date, hour)
  const frame = [
    phase(date).id,
    solarDate,
    lightingStudy,
    borders,
    hour,
    month,
    rain,
    wipe,
    phase(past).id,
    mist,
    isMoving,
    highlight,
    pose(),
    innerWidth,
    innerHeight,
    festival,
    date === '2017-02-24',
    past === '2017-02-24',
  ].join('/')
  if (frame !== lastFrame || rain)
    w?.draw(date, hour, wipe, past, mist, isMoving, highlight, festival, month, rain, lightingStudy, solarDate, borders)
  clearTimeout(showerTimer)
  if (rain && !reduce.matches && !noGL && !document.hidden)
    showerTimer = window.setTimeout(() => draw(), 55)
  lastFrame = frame
  if (noGL) {
    $('fallback').hidden = false
    $('fallback').innerHTML =
      mapSVG(date, cam.position.x, cam.position.z, heading(), wide) +
      '<div>Map mode · <a href="https://www.openstreetmap.org/copyright">© OpenStreetMap contributors</a></div>'
  }
  if (!isMoving && location.protocol !== 'file:' && location.href !== address())
    history.replaceState(null, '', address())
  document.body.dataset.ready = 'true'
}
function draw(moving = false) {
  if (moving) {
    isMoving = true
    clearTimeout(settle)
    settle = window.setTimeout(() => {
      isMoving = false
      draw()
    }, 240)
  }
  if (!pending) {
    pending = true
    requestAnimationFrame(paint)
  }
}
function caption() {
  const v = views[idx]
  if (idx === 18) return ['Velliangiri foothills', 'Terrain study · Illustrative']
  const layer = sitePhase(date, selected)
  if (!layer) return ['Velliangiri foothills', 'Illustrative · Layout unknown']
  if (layer.id === 'workshop') return ['Stone carving', 'Illustrative · Location unknown']
  const name = label(date, selected, site(selected).name)
  if (layer.id === 'core') return [name, 'Central form · Illustrative']
  if (layer.id === 'temple') return [name, 'Dome · Illustrative']
  if (layer.id === 'basin') return [name, 'Dome and water surround · Illustrative']
  if (layer.id === 'pillar') return [name, 'Dome and entrance pillar · Illustrative']
  if (idx === 19) {
    const lit=lightingStudy==='lamps' && active(date,'lampRecord') && (hour<6 || hour>=18)
    return [name, (lit ? v.name : 'Inside the dome') + ' · Illustrative']
  }
  const view = idx===32 && date!==end ? 'Long view' : idx===31 && date!==end ? 'Garden study · layout unknown' : idx===23 && date!=='2009-09-04' ? 'Reverse view' :
    idx===28 && date!=='2024-01-05' ? 'Plaza facing west' :
    v.name === 'The unveiling' && date !== '2017-02-24' ? 'Front view' : v.name
  if (['suryakund','chandrakund'].includes(selected) && date < '2013-09-04') return [name, 'Camera record · Name uncertain']
  const study = layer.id === 'devi' || layer.id === 'halls' || date !== end
  return [name, view + (study ? ' · Illustrative' : ' · Reconstruction')]
}
function update() {
  const [place, tag] = caption(),
    e = milestone(date),
    current = date === end
  $('place').querySelector('span')!.textContent = place
  $('tag').textContent = tag
  $('tag').title =
    phase(date).id === 'land' ? 'Timeline · ' + e.title + ' · ' + human(e.date) : 'Open field notes'
  $('year').innerHTML = asYear(date) + ' ' + icon(ChevronDown)
  $('year').ariaLabel = 'Choose date, ' + human(date)
  slider.value = String(days(date))
  slider.ariaValueText = human(date)
  $('progress').style.width = mark(date) + '%'
  $('back').toggleAttribute('disabled', date === start)
  $('next').toggleAttribute('disabled', current)
  $('sun').innerHTML = icon(hour >= 18 || hour < 6 ? Moon : Sun)
  $('compare').setAttribute('aria-pressed', String(!!wipe))
  $('pair').hidden = $('divider').hidden = !wipe
  const sameYear = asYear(past) === asYear(date)
  $('then').textContent = sameYear
    ? human(past)
    : asYear(past) + (past < '1999-06-24' ? ' · Illustrative' : '')
  $('now').textContent = sameYear ? human(date) : String(asYear(date))
  $('then').title = $('then').ariaLabel = 'Comparison date, ' + human(past)
  $('now').title = $('now').ariaLabel = 'Scene date, ' + human(date)
  $('divider').style.left = wipe * 100 + '%'
  $('drag').ariaValueNow = String(Math.round(wipe * 100))
  const {x,y,z}=cam.position
  const underground=y<0 && (localFlightFloor(date,x,z)>0 || !!wipe && localFlightFloor(past,x,z)>0)
  $('safe').hidden = !underground && (mode !== 'walk' || !blocked(date,x,z,borders))
  $('overlap').textContent=underground ?
    'This camera is below grade on a date without a recorded tank.' : 'New geometry overlaps this position.'
  $('festival').hidden =
    !festival || !(date.startsWith('1995') || date === '2017-02-24' || date === '2026-02-15')
  $('festival').textContent =
    e.id === 'msr-1995'
      ? '1995 gathering · Location unverified'
      : e.id === 'adiyogi'
        ? 'Mahashivratri · Unveiling, 24 Feb 2017'
        : 'Mahashivratri · Announced for 18:00 IST'
  $('ui').classList.toggle('flat', noGL)
  $('ui').classList.toggle('plaza', selected === 'adiyogi')
}
function close() {
  $('drawer').hidden = $('scrim').hidden = true
  panel = ''
  $('bottom').inert = $('tools').inert = document.querySelector('header')!.inert = false
}
function visit(i: number, match?:Photograph) {
  $('toast').hidden = true
  setPose(i)
  hour = views[i].hour
  borders=i===32
  lightingStudy=studyFor(i)
  photograph=match
  if(match){
    const settings=photographicState(match)
    date=settings.date
    hour=settings.hour
    month=settings.month
    solarDate=settings.solarDate
  }
  framePhoto()
  wide = (i >= 6 && i <= 8) || i===28 || i===32
  close()
  update()
  draw()
  if (idx !== 18 && !sitePhase(date, selected))
    notify('Site only at this date. Open History for the next change.')
}
function change(d: string) {
  $('toast').hidden = true
  date = day(d, date)
  update()
  draw()
  if (panel === 'map') open('map')
}
function stop() {
  clearInterval(playTimer)
  playTimer = 0
  $('play').innerHTML = icon(Play)
  $('play').ariaLabel = 'Play timeline'
}
function step(dir: number) {
  const ds = events.map((e) => iso(e.date))
  const next = dir > 0 ? ds.find((t) => t > date) : ds.reverse().find((t) => t < date)
  if (next) change(next)
  else stop()
}
function play() {
  if (playTimer) {
    stop()
    return
  }
  if (date === end) change(start)
  $('play').innerHTML = icon(Pause)
  $('play').ariaLabel = 'Pause timeline'
  playTimer = window.setInterval(() => {
    step(1)
    if (date === end) stop()
  }, 3600 / speed)
}
function bookmark() {
  try {
    return localStorage.getItem('isha-view')
  } catch {
    return null
  }
}
function settings() {
  return `<div class="kicker">Navigation</div><h2>Viewing controls</h2>
 <div class="options">${['walk', 'orbit', 'fly'].map((m) => `<button data-mode="${m}" aria-pressed="${mode === m}">${m}</button>`).join('')}</div>
 <p>Drag to look around. Tap a building for its record or tap open ground to move. Use the arrow keys or WASD to travel. Hold Shift to move faster. In fly mode, use Q and E to go down and up. Scroll to zoom.</p>
 <h3>Viewpoints</h3>${date === end ? '' : '<small>Camera names follow the present-day campus. Travel keeps your selected date.</small>'}
 <select id="view" aria-label="Choose camera">${views.map((v, i) => `<option value="${i}" ${i === idx ? 'selected' : ''}>${site(v.id).name} · ${v.name}</option>`).join('')}</select>
 <button class="line" id="share">${icon(Share2)}Copy view link</button>
 <button class="line" id="save">${icon(Bookmark)}Save this view</button>
 ${bookmark() ? '<button id="load" class="line">Restore bookmark</button>' : ''}
 <button class="line" id="hide">${icon(EyeOff)}Quiet mode · H</button>
 <label class="row"><input type="checkbox" id="border" ${borders ? 'checked' : ''}>South promenade · flower borders and rails</label>
 <small>Undated photo study · present only</small>
 <label class="row"><input type="checkbox" id="highlight" ${highlight ? 'checked' : ''}>Tint additions since ${human(past)}</label>
 <label class="row"><input type="checkbox" id="fest" ${festival ? 'checked' : ''}>Festival layer · select a festival date</label>
 <button class="line" data-panel="credits">Evidence & credits ${icon(ChevronRight)}</button>`
}
function clock(h: number) {
  const value = Math.round(h * 60)
  return [Math.floor(value / 60), value % 60].map((n) => String(n).padStart(2, '0')).join(':')
}
function dayTour() {
  return `<div class="kicker">September 2026 · IST</div><h2>A day at Isha</h2>
 <p>Choose a time from the Isha Day timetable. Each stop pairs the present landscape with September light. The schedule may vary. Ceremonies and attendance are unmodeled.</p>
 ${daily
   .map(
     (
       v,
       i,
     ) => `<button class="line" data-moment="${i}"><small>${clock(v.hour)}</small><span>${v.title}</span>${icon(ChevronRight)}</button>
 <details class="ref"><summary>About this time</summary><p>${v.description}</p><a target="_blank" rel="noopener" href="${v.url}">${v.period} ${icon(ArrowUpRight)}</a></details>`,
   )
   .join('')}
 <button class="line" data-panel="sun">Light and atmosphere ${icon(ChevronRight)}</button>`
}
function sunPanel() {
  return `<div class="kicker">India standard time</div><h2>Light & atmosphere</h2><p>${clock(hour)} IST · Sun position in Coimbatore uses ${solarDate?human(solarDate):'the middle of the selected month'}. Light and weather stay fixed across the timeline.</p>
 <div class="options">${[6, 9, 12, 16, 18, 20].map((h, i) => `<button data-hour="${h}" aria-pressed="${h === hour}">${['Dawn', 'Morning', 'Noon', 'Afternoon', 'Dusk', 'Night'][i]}</button>`).join('')}</div>
 <label>Solar month<select id="season">${Array.from({ length: 12 }, (_, i) => `<option value="${i + 1}" ${month === i + 1 ? 'selected' : ''}>${new Date(Date.UTC(2026, i, 15)).toLocaleDateString('en-GB', { month: 'long', timeZone: 'UTC' })}</option>`).join('')}</select></label>
 <label>Chamber lighting<select id="study">${Object.entries(studies).map(([id,name]) =>
  `<option value="${id}" ${id===lightingStudy?'selected':''}>${name}</option>`).join('')}</select></label>
 <p>Special arrangements appear only in supported periods and light. An archive date gives the latest possible date of a photo, not a daily schedule.</p>
 <label class="row"><input id="rain" type="checkbox" ${rain ? 'checked' : ''}>Passing shower</label>
 <label class="row"><input id="mist" type="checkbox" ${mist ? 'checked' : ''}>Foothill mist</label>
 <button class="line" data-panel="daily">A day at Isha · 10 stops ${icon(ChevronRight)}</button>
 <h3>March 2026</h3><p>The March 2026 schedule at Kalabhairava Sthanam lists arati at 6 am, noon and 6 pm. Use these light settings from any viewpoint.</p>
 <button class="line" data-date="2026-03-05">See the schedule and source ${icon(ArrowUpRight)}</button>`
}
function open(id: string, recordDate = date) {
  stop()
  panel = id
  $('drawer').hidden = $('scrim').hidden = false
  $('bottom').inert = $('tools').inert = document.querySelector('header')!.inert = true
  const pos = cam.position
  $('content').innerHTML =
    id === 'map'
      ? directory(date, pos.x, pos.z, heading(), wide)
      : id === 'history'
        ? book()
        : id === 'event'
          ? eventPanel(milestone(date), date)
          : id === 'settings'
            ? settings()
            : id === 'sun'
              ? sunPanel()
              : id === 'date'
                ? dateFields(date, noGL ? null : past, speed)
                : id === 'credits'
                  ? credits()
                  : id === 'daily'
                    ? dayTour()
                    : record(id, recordDate)
  $('drawer').scrollTop = 0
  $('close').focus({ preventScroll: true })
  if (id === 'map') {
    $('scale').onclick = () => {
      wide = !wide
      open('map')
      if (noGL) draw()
    }
    $<HTMLInputElement>('find').oninput = () => {
      const query = $<HTMLInputElement>('find').value.trim().toLowerCase()
      const other = $<HTMLDetailsElement>('other-places')
      if (other) other.open = !!query
      document
        .querySelectorAll<HTMLElement>('[data-name]')
        .forEach((el) => (el.hidden = !el.dataset.name!.includes(query)))
    }
  }
  if (id === 'date') {
    $<HTMLInputElement>('exact').onchange = (e) => change((e.target as HTMLInputElement).value)
    if (!noGL)
      $<HTMLInputElement>('past').onchange = (e) => {
        past = day((e.target as HTMLInputElement).value, past)
        wipe = wipe || 0.5
        update()
        draw()
      }
    $('speed').onchange = (e) => (speed = Number((e.target as HTMLSelectElement).value))
  }
  if (id === 'sun') {
    $('mist').onchange = () => {
      mist = !mist
      draw()
    }
    $('rain').onchange = () => {
      rain = !rain
      draw()
    }
    $('study').onchange = (e) => {
      lightingStudy=studyFor(idx,(e.target as HTMLSelectElement).value)
      update()
      draw()
    }
    $('season').onchange = (e) => {
      month = +(e.target as HTMLSelectElement).value
      solarDate=''
      open('sun')
      draw()
    }
  }
  if (id === 'settings') {
    $('view').onchange = (e) => visit(Number((e.target as HTMLSelectElement).value))
    $('share').onclick = async () => {
      try {
        await navigator.clipboard.writeText(address())
        notify('View link copied')
      } catch {
        const t = document.createElement('input')
        t.value = address()
        $('share').after(t)
        t.select()
      }
    }
    $('hide').onclick = toggleQuiet
    $('save').onclick = () => {
      try {
        localStorage.setItem('isha-view', address())
        open('settings')
        notify('View saved on this device')
      } catch {
        notify('Local storage unavailable')
      }
    }
    if (bookmark())
      $('load').onclick = () => {
        const url = new URL(bookmark()!)
        if (
          url.origin === location.origin &&
          url.pathname === location.pathname &&
          url.protocol === location.protocol
        )
          location.assign(url.href)
      }
    $('border').onchange = () => {
      borders=!borders
      update()
      draw()
    }
    $('highlight').onchange = () => {
      highlight = !highlight
      draw()
    }
    $('fest').onchange = () => {
      festival = !festival
      update()
      draw()
      if (festival) open('history')
    }
  }
}
$('content').onclick = (ev) => {
  const b = (ev.target as Element).closest('button')
  if (!b) return
  const a = b.dataset
  if (a.moment) {
    const entry = daily[+a.moment]
    date = end
    wipe = 0
    month = 9
    solarDate=''
    visit(views.findIndex((v) => v.id === entry.placeId))
    hour = entry.hour
    update()
    draw()
    notify(clock(hour) + ' IST · ' + entry.title + ' · Sep 2026')
  }
  if (a.match) {
    const photo=photoAt(+a.match)
    if(!photo)return
    wipe=0
    mist=rain=highlight=festival=false
    visit(photo.view,photo)
  }
  if (a.go) visit(+a.go)
  if (a.date) {
    change(a.date)
    open('event')
  }
  if (a.panel) open(a.panel)
  if (a.record) open(a.record)
  if (a.hour) {
    hour = +a.hour
    update()
    draw()
    close()
  }
  if (a.mode) {
    freeCamera()
    mode = a.mode
    if (mode === 'walk') cam.position.y = 1.69 + height(date, cam.position.x, cam.position.z)
    if (mode === 'orbit') pivot = views[idx].aim.clone()
    close()
    update()
    draw()
    notify(mode[0].toUpperCase() + mode.slice(1) + ' mode')
  }
}
for (const id of ['history', 'settings', 'map', 'sun']) $(id).onclick = () => open(id)
$('place').onclick = () => open(idx === 18 ? 'credits' : selected)
$('tag').onclick = () => (phase(date).id === 'land' ? open('event') : $('place').click())
$('close').onclick = $('scrim').onclick = close
$('year').onclick = $('then').onclick = $('now').onclick = () => open('date')
$('center').onclick = () => {
  setPose(idx)
  framePhoto()
  update()
  draw()
}
$('home').onclick = () => {
  date = end
  wipe = 0
  visit(0)
}
$('compare').onclick = () => {
  wipe = wipe ? 0 : 0.5
  if (wipe && past === date) past = date === end ? '1995-01-01' : end
  update()
  draw()
}
$('back').onclick = () => {
  stop()
  step(-1)
}
$('next').onclick = () => {
  stop()
  step(1)
}
$('play').onclick = play
slider.oninput = () => {
  stop()
  change(new Date(first + Number(slider.value) * 86400000).toISOString().slice(0, 10))
}
document.querySelectorAll<HTMLElement>('[data-jump]').forEach(
  (b) =>
    (b.onclick = () => {
      stop()
      change(b.dataset.jump!)
    }),
)
$('full').onclick = async () => {
  try {
    if (!document.fullscreenElement) await document.documentElement.requestFullscreen()
    else await document.exitFullscreen()
  } catch {
    notify('Fullscreen is unavailable here')
  }
}
document.onfullscreenchange = () =>
  ($('full').innerHTML = icon(document.fullscreenElement ? Minimize : Expand))
if (!document.fullscreenEnabled) $('full').hidden = true
function toggleQuiet() {
  close()
  quiet = !quiet
  document.body.classList.toggle('quiet', quiet)
}
$('restore').onclick = toggleQuiet
$('sound').onclick = async () => {
  ambience.update(cam, date, hour)
  const on = await ambience.toggle()
  $('sound').innerHTML = icon(on ? Volume2 : VolumeX)
  $('sound').setAttribute('aria-pressed', String(on))
}
$('drag').onpointerdown = (e) => $('drag').setPointerCapture(e.pointerId)
function split(value: number) {
  wipe = clamp(value, 0.03, 0.97)
  update()
  draw(true)
}
$('drag').onpointermove = (e) => {
  if ($('drag').hasPointerCapture(e.pointerId)) split(e.clientX / innerWidth)
}
$('drag').onkeydown = (e) => {
  if (e.key.startsWith('Arrow')) {
    e.preventDefault()
    split(wipe + (e.key === 'ArrowLeft' ? -0.05 : 0.05))
  }
}
function zoom(delta: number) {
  freeCamera()
  cam.fov = clamp(cam.fov + delta, 12, Math.max(cam.fov, 105))
  cam.updateProjectionMatrix()
  draw(true)
}
$('plus').onclick = () => zoom(-6)
$('minus').onclick = () => zoom(6)
canvas.onwheel = (e) => {
  e.preventDefault()
  zoom(e.deltaY * 0.034)
}
function travel(delta: T.Vector3) {
  freeCamera()
  if (mode === 'fly') {
    const p=cam.position
    const before=localFlightFloor(date,p.x,p.z)
    const next=localFlightFloor(date,p.x+delta.x,p.z+delta.z)
    if(p.y>=1 || next<1 || before>=1){
      p.x+=delta.x
      p.z+=delta.z
    }
    p.y=clamp(p.y+delta.y,localFlightFloor(date,p.x,p.z),350)
    cam.position.x = clamp(cam.position.x, -160, 900)
    cam.position.z = clamp(cam.position.z, -510, 1250)
  } else {
    const p = cam.position
    const steps = Math.max(1, Math.ceil(delta.length() / 0.16))
    for (let i = 0; i < steps; i++) {
      const dx = delta.x / steps,
        dz = delta.z / steps
      if (!blocked(date, p.x + dx, p.z,borders)) p.x += dx
      if (!blocked(date, p.x, p.z + dz,borders)) p.z += dz
    }
    p.y = 1.69 + height(date, p.x, p.z)
  }
  update()
  draw(true)
}
$('move').onclick = () => {
  freeCamera()
  const p = cam.position
  if(p.y<0){
    p.y=1.69+height(date,p.x,p.z)
    update()
    draw()
    return
  }
  for (let r = 0.5; r < 100; r += 0.5)
    for (let j = 0; j < 36; j++) {
      const x = p.x + r * Math.cos((j * Math.PI) / 18),
        z = p.z + r * Math.sin((j * Math.PI) / 18)
      if (!blocked(date, x, z,borders)) {
        p.set(x, height(date, x, z) + 1.69, z)
        update()
        draw()
        return
      }
    }
}
let drag: number[] | undefined
canvas.onpointerdown = (e) => {
  canvas.setPointerCapture(e.pointerId)
  drag = [e.clientX, e.clientY, 0]
}
canvas.onpointermove = (e) => {
  if (!drag) return
  const dx = e.clientX - drag[0],
    dy = e.clientY - drag[1]
  if (dx || dy) freeCamera()
  drag = [e.clientX, e.clientY, drag[2] + Math.abs(dx) + Math.abs(dy)]
  if (mode === 'orbit') {
    const s = new T.Spherical().setFromVector3(cam.position.clone().sub(pivot))
    s.theta -= dx * 0.006
    s.phi = clamp(s.phi - dy * 0.006, 0.06, 1.58)
    cam.position.setFromSpherical(s).add(pivot)
    cam.position.y = Math.max(1.48, cam.position.y)
    cam.lookAt(pivot)
  } else {
    cam.rotation.y += dx * 0.0032
    cam.rotation.x = clamp(cam.rotation.x + dy * 0.0032, -1.43, 1.43)
  }
  draw(true)
}
canvas.onpointercancel = () => (drag = undefined)
canvas.onpointerup = (e) => {
  const click = drag && drag[2] < 6
  drag = undefined
  if (!click || quiet) return
  const target = w?.pick(e.clientX, e.clientY)
  if (target && 'id' in target) {
    // A cached geometry frame can span several exact dates. Read the date
    // from the current side of the wipe even if no redraw was necessary.
    if (site(target.id)) open(target.id, e.clientX < innerWidth * wipe ? past : date)
    return
  }
  if (target) {
    const delta = target.sub(cam.position)
    delta.y = 0
    travel(delta.clampLength(0, 18))
  }
}
const keys = new Set<string>()
function walk(dt: number) {
  const forward = cam.getWorldDirection(new T.Vector3()),
    side = new T.Vector3().crossVectors(forward, cam.up).normalize()
  if (mode !== 'fly') forward.setY(0).normalize()
  const hit = (...k: string[]) => +k.some((s) => keys.has(s))
  const delta = forward
    .multiplyScalar(hit('w', 'arrowup') - hit('s', 'arrowdown'))
    .addScaledVector(side, hit('d', 'arrowright') - hit('a', 'arrowleft'))
  if (mode === 'fly') delta.y += hit('e') - hit('q')
  travel(delta.normalize().multiplyScalar((mode === 'fly' ? 14 : 1.65) * (hit('shift') ? 4 : 1) * dt))
}
let walking = false,
  previous = 0
function loop(t: number) {
  if (!keys.size || panel) {
    walking = false
    keys.clear()
    return
  }
  walk(clamp((t - previous) / 1000, 0.014, 0.13))
  previous = t
  requestAnimationFrame(loop)
}
window.onkeydown = (e) => {
  if (e.key === 'Escape') {
    if (quiet) toggleQuiet()
    else close()
    return
  }
  if (panel || e.target instanceof HTMLInputElement || e.defaultPrevented) return
  const k = e.key.toLowerCase()
  if (k === 'h') toggleQuiet()
  if (k === 'm') open('map')
  if (k === 'r') $('center').click()
  if (
    !['w', 'a', 's', 'd', 'arrowup', 'arrowleft', 'arrowdown', 'arrowright', 'q', 'e', 'shift'].includes(k)
  )
    return
  e.preventDefault()
  keys.add(k)
  if (!walking) {
    previous = performance.now()
    walking = true
    loop(previous + 45)
  }
}
window.onkeyup = (e) => keys.delete(e.key.toLowerCase())
window.onblur = () => keys.clear()
document.addEventListener('visibilitychange', () => {
  if (!document.hidden) draw()
})
reduce.addEventListener('change', () => draw())
window.onresize = () => {
  framePhoto()
  w?.resize()
  draw()
}
update()
if (noGL) draw()
else
  T.DefaultLoadingManager.onLoad = () => {
    lastFrame = ''
    draw()
  }
