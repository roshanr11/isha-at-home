// Turn the tested single-entry Vite production bundle into an offline file.
// Retain third party notices and embed the internal evidence documents.
import fs from 'node:fs'
import assert from 'node:assert/strict'
const read = (p) => fs.readFileSync('dist/' + p, 'utf8')
let html = read('index.html').replace(
  'url(/arrival.jpg)',
  'url(data:image/jpeg;base64,' + fs.readFileSync('dist/arrival.jpg').toString('base64') + ')',
)
const js = html.match(/<script .*?src="\/(.*?)"><\/script>/),
  css = html.match(/<link rel="stylesheet".*?href="\/(.*?)">/)
assert(js && css)
const styles = read(css[1]).replaceAll(
  /url\(\/(assets\/[^)]+)\)/g,
  (_, p) =>
    'url(data:font/' +
    p.split('.').at(-1) +
    ';base64,' +
    fs.readFileSync('dist/' + p).toString('base64') +
    ')',
)
const materials = Object.fromEntries(
  fs
    .readdirSync('dist/materials')
    .map((n) => [
      '/materials/' + n,
      'data:image/webp;base64,' + fs.readFileSync('dist/materials/' + n).toString('base64'),
    ]),
)
const docs = Object.fromEntries(
  [
    'SPEC.md',
    ...fs.readdirSync('dist/research').map((n) => 'research/' + n),
    ...fs.readdirSync('dist/data').map((n) => 'data/' + n),
    ...fs.readdirSync('dist/licenses').map((n) => 'licenses/' + n),
  ].map((f) => [f, read(f)]),
)
const safe = (s) => s.replace(/<\/script/gi, '<\\/script')
const setup = `globalThis.localMaterials=${JSON.stringify(materials)};
const textFiles=${JSON.stringify(docs)};
document.addEventListener('click',event=>{
 const a=event.target.closest('a')
 if(!a || !textFiles[a.getAttribute('href')])return
 event.preventDefault()
 const url=URL.createObjectURL(new Blob([textFiles[a.getAttribute('href')]],{type:'text/plain;charset=utf-8'}))
 window.open(url,'_blank','noopener')
 setTimeout(()=>URL.revokeObjectURL(url),60000)
});`
assert(!read(js[1]).includes('import('), 'Portable build requires one JS bundle')
html = html
  .replace(
    js[0],
    () => '<script>' + safe(setup) + '</script><script type="module">' + safe(read(js[1])) + '</script>',
  )
  .replace(css[0], () => '<style>' + styles + '</style>')
fs.mkdirSync('release', { recursive: true })
fs.writeFileSync('release/Isha-through-time.html', html)
