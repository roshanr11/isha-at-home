// Build an offline comparison straight from browser captures. Never resample or crop.
import { readFileSync, mkdirSync, writeFileSync } from 'node:fs'
import assert from 'node:assert/strict'

const plaza = 'adiyogi/2026-12-14/registration'
const views = [
  ['approach', 'Approach', 'registration/ashlar-aisle', 'registration/rake-aisle'],
  ['lateral', 'Lateral', 'registration/taper-lateral', 'registration/rake-lateral'],
  ['threshold', 'Threshold', 'registration/ashlar-through', 'registration/rake-through'],
  ['chamber', 'Chamber', 'realism/wide-before', 'registration/ashlar-wide'],
  ['opening', 'Opening · 1999', 'realism/opening-before', 'realism/opening-after'],
  ['devi', 'Devi', 'devi-detail/front-before.jpg', 'devi-detail/front-after.jpg'],
  ['south', 'South walk', 'registration/south-before', 'registration/south-first'],
  ['adiyogi', 'Adiyogi', plaza + '/live-before', plaza + '/live-after'],
]

function capture(path) {
  if (path.endsWith('.jpg')) {
    const image = readFileSync(new URL('../renders/' + path, import.meta.url))
    const marker = image.indexOf(Buffer.from([0xff, 0xc0]))
    assert.ok(marker >= 0, 'Expected baseline JPEG')
    return {w:image.readUInt16BE(marker+7), h:image.readUInt16BE(marker+5), type:'jpeg', data:image.toString('base64')}
  }
  const image = readFileSync(new URL('../renders/' + path + '.png', import.meta.url))
  assert.equal(image.toString('hex', 0, 8), '89504e470d0a1a0a', path + ' must be a PNG')
  return { w: image.readUInt32BE(16), h: image.readUInt32BE(20), data: image.toString('base64') }
}

function pair([id, title, before, after], index) {
  const old = capture(before)
  const fresh = capture(after)
  assert.equal(old.w * fresh.h, old.h * fresh.w, title + ' aspect ratios differ')
  return `<figure id="${id}" style="--ratio:${old.w / old.h}">
    <figcaption>
      <button data-end="100" aria-label="Show previous ${title.toLowerCase()} capture" aria-pressed="false">Previous</button>
      <h2><small>0${index + 1}</small>${title}</h2>
      <button data-end="0" aria-label="Show revised ${title.toLowerCase()} capture" aria-pressed="false">Revised</button>
    </figcaption>
    <div class="frame">
      <img width="${fresh.w}" height="${fresh.h}" src="data:image/${fresh.type || 'png'};base64,${fresh.data}" alt="${title} · revised browser capture">
      <img class="earlier" width="${old.w}" height="${old.h}" src="data:image/${old.type || 'png'};base64,${old.data}" alt="${title} · previous browser capture">
      <input type="range" min="0" max="100" value="42" step="1"
        aria-label="${title} · previous image coverage" aria-describedby="help">
      <span class="divider" aria-hidden="true">
        <svg viewBox="0 0 40 40" width="40" height="40">
          <path d="M16 15l-5 5 5 5M24 15l5 5-5 5" fill="none" stroke="currentColor" stroke-width="1.7" stroke-linecap="round" stroke-linejoin="round"/>
        </svg>
      </span>
    </div>
  </figure>`
}

const html = `<!doctype html>
<html lang="en">
<head>
<meta charset="utf-8">
<meta name="viewport" content="width=device-width, initial-scale=1">
<title>Isha Yoga Center · Compare browser renders</title>
<style>
* { box-sizing:border-box }
:root { color-scheme:dark; --gold:#e9bd84; --ash:#c8bfb0; --edge:clamp(14px,4vw,58px) }
body { margin:0; background:#171614; color:#fff6e7; font:15px/1.4 system-ui,sans-serif }
main { margin:auto; padding:0 var(--edge) 50px; max-width:calc(1344px + 2 * var(--edge)) }
header { display:flex; align-items:center; justify-content:space-between; gap:10px 30px; padding:24px 0 18px; border-bottom:1px solid #ffffff26 }
h1,h2 { margin:0; font:normal clamp(34px,3vw,48px)/1.1 Georgia,serif }
h2 { font-size:clamp(21px,2.1vw,30px); display:flex; align-items:center; gap:12px }
small { display:block; font:500 10px/1.4 system-ui,sans-serif; letter-spacing:.18em; color:var(--gold); text-transform:uppercase }
header small { margin-bottom:4px }
p { margin:0; color:var(--ash); font-size:13px }
kbd { font:inherit; color:var(--gold); font-size:16px }
figure { width:min(100%,calc((100svh - 186px) * var(--ratio))); margin:0 auto 28px; --split:42% }
figcaption { display:grid; grid-template-columns:1fr auto 1fr; align-items:center; min-height:68px }
button { cursor:pointer; border:0; font:inherit; font-size:14px; min-height:44px; background:none; color:var(--ash); padding:0 10px; justify-self:start; margin-left:-10px }
button:last-child { justify-self:end; margin-right:-10px }
button:hover,button[aria-pressed=true] { color:var(--gold); text-decoration:underline; text-underline-offset:5px }
button:focus-visible, .frame:has(input:focus-visible) { outline:2px solid var(--gold); outline-offset:4px }
.frame { position:relative; overflow:hidden; line-height:0; user-select:none; aspect-ratio:var(--ratio); background:#0e0d0c }
img,input { display:block; margin:0; position:absolute; inset:0; width:100%; height:100%; border:0; padding:0 }
img { pointer-events:none; object-fit:contain }
.earlier { clip-path:inset(0 calc(100% - var(--split)) 0 0) }
input { cursor:ew-resize; opacity:0; appearance:none; -webkit-appearance:none; touch-action:pan-y; background:transparent }
input::-webkit-slider-thumb { -webkit-appearance:none; width:1px; height:100% }
input::-moz-range-thumb { width:1px; height:100%; border:none }
.divider { position:absolute; top:0; left:var(--split); height:100%; width:2px; transform:translateX(-1px); box-shadow:0 0 5px #30180e80; background:#fff3da; pointer-events:none }
svg { position:absolute; left:50%; top:72%; transform:translate(-50%,-50%); background:#fff3da; color:#261c13; border-radius:50%; box-shadow:0 1px 8px #170b0866 }
figure.full .divider { visibility:hidden }
@media (max-width:620px) {
 header { flex-wrap:wrap; padding:22px 0 14px }
 h1 { font-size:34px }
 p { font-size:12px }
 h2 { gap:6px; font-size:20px }
 h2 small { font-size:9px }
 button { font-size:13px }
 figcaption { min-height:57px }
 figure { margin-bottom:8px }
 svg { width:32px; height:32px }
}
@media (max-width:360px) {
 h2 { font-size:18px }
 h2 small { display:none }
}
@media (max-height:500px) {
 header { padding:12px 0 }
 h1 { font-size:25px }
 figcaption { min-height:48px }
 figure { width:min(100%,calc(max(170px,100svh - 56px) * var(--ratio))) }
}
</style>
</head>
<body>
<main>
  <header>
    <div><small>Dhyanalinga · Devi · Adiyogi</small><h1>Isha Yoga Center</h1></div>
    <div>
      <p>Model revisions from the browser. Some camera fits changed.</p>
      <p id="help">Drag the divider or use <kbd>←</kbd> <kbd>→</kbd> to compare.</p>
    </div>
  </header>
  ${views.map(pair).join('\n')}
</main>
<script>
for (const pair of document.querySelectorAll('figure')) {
  const slider = pair.querySelector('input')
  const controls = pair.querySelectorAll('button')
  let last = slider.value
  function split() {
    const value = slider.valueAsNumber
    if (value > 0 && value < 100) last = slider.value
    pair.style.setProperty('--split', value + '%')
    pair.classList.toggle('full', value === 0 || value === 100)
    slider.setAttribute('aria-valuetext', value + '% previous, ' + (100 - value) + '% revised')
    for (const button of controls) button.setAttribute('aria-pressed', slider.value === button.dataset.end)
  }
  for (const button of controls) button.addEventListener('click', () => {
    slider.value = slider.value === button.dataset.end ? last : button.dataset.end
    split()
  })
  slider.addEventListener('input', split)
  split()
}
</script>
</body>
</html>`

const out = new URL('../release/', import.meta.url)
mkdirSync(out, { recursive: true })
writeFileSync(new URL('Compare.html', out), html)
console.log('Wrote release/Compare.html with', views.length * 2, 'original browser captures.')
