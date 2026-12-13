// Verify bytes against each pinned Git object and both Poly Haven catalogues.
import { readFileSync, existsSync, mkdirSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
import { execFileSync } from 'node:child_process'
import sharp from 'sharp'
import { fileURLToPath } from 'node:url'

const home = fileURLToPath(new URL('../../', import.meta.url))
const root = resolve(home, '.cache/garden/web/repos')
const out = resolve(home, process.env.MATERIAL_OUTPUT ?? 'public/materials')
const maps = new Map()
const checking = process.argv.includes('--check')
const index = JSON.parse(readFileSync(new URL('garden.json', import.meta.url), 'utf8'))
function read(desc) {
  const url = new URL(desc.url)
  assert.equal(url.origin, 'https://raw.githubusercontent.com')
  const [, owner, repo, rev, ...files] = url.pathname.split('/')
  assert.match(rev, /^[0-9a-f]{40}$/)
  const dest = resolve(root, owner, repo, ...files)
  assert(dest.startsWith(root + '/'))
  const existing = existsSync(dest)
  const bytes = existing
    ? readFileSync(dest)
    : execFileSync('curl', ['-fsS', '--retry', '2', '--max-time', '60', '--proto', '=https', desc.url], {
        maxBuffer: 4 * 1024 * 1024,
      })
  assert.equal(bytes.length, desc.size)
  assert.equal(createHash('sha256').update(bytes).digest('hex'), desc.sha256)
  assert.equal(
    createHash('sha1')
      .update('blob ' + bytes.length + '\0')
      .update(bytes)
      .digest('hex'),
    desc.gitBlob,
  )
  if (!existing) {
    mkdirSync(dirname(dest), { recursive: true })
    writeFileSync(dest, bytes)
  }
  return bytes
}
for (const asset of index) {
  assert.equal(asset.rights, 'CC0-1.0')
  for (const archive of asset.metadata) {
    const info = JSON.parse(read(archive.info)),
      files = JSON.parse(read(archive.files))
    assert.equal(info.name, asset.title)
    assert.deepEqual(info.authors, asset.authors)
    for (const input of asset.inputs) assert.deepEqual(files[input.kind]['1k'].jpg, input.publisher)
  }
  for (const input of asset.inputs) {
    const bytes = read(input.mirror)
    assert.equal(input.publisher.size, bytes.length)
    maps.set(input.kind, sharp(bytes))
    assert.equal(input.publisher.md5, createHash('md5').update(bytes).digest('hex'))
  }
  console.log('Verified', asset.id, asset.inputs.length, 'maps', asset.metadata.length, 'metadata archives')
}

// Separate diffuse and red-channel occlusion for the palm. The green-keyed
// leaflets use diffuse colour and a small contribution from the normal Z.
const skin = maps.get('Diffuse'),
  arm = maps.get('arm')
const leaf = maps.get('leaves_diff'),
  nor = maps.get('leaves_nor_gl')
for (const [image, h] of [
  [skin, 2048],
  [arm, 2048],
  [leaf, 1024],
  [nor, 1024],
]) {
  const meta = await image.metadata()
  assert.deepEqual([meta.width, meta.height, meta.channels], [1024, h, 3])
}
mkdirSync(out, { recursive: true })
async function output(raw, w, h, name, quality = 84) {
  const c = raw.length / (w * h)
  const image = await sharp(raw, { raw: { width: w, height: h, channels: c } })
    .webp({ quality, alphaQuality: 93, effort: 6, smartSubsample: true })
    .toBuffer()
  const path = resolve(out, name + '.webp')
  if (checking) assert(image.equals(readFileSync(path)), 'Regenerate ' + path)
  else writeFileSync(path, image)
  console.log(name, w, h, c, image.length, createHash('sha256').update(image).digest('hex'))
}
const byte = (n) => Math.max(0, Math.min(255, Math.round(n)))
async function bark() {
  const w = 384,
    h = 768
  const d = await skin.resize(w, h).removeAlpha().raw().toBuffer()
  const occlusion = await arm.resize(w, h).removeAlpha().raw().toBuffer()
  let mean = 0
  for (let i = 0; i < d.length; i += 3) mean += d[i + 1] / (w * h)
  for (let i = 0; i < d.length; i += 3) {
    const scale = 0.64 + (0.36 * occlusion[i]) / 255
    const m = (d[i] + d[i + 1] + d[i + 2]) / 3
    for (let c = 0; c < 3; c++) d[i + c] = byte((0.65 * d[i + c] + 0.35 * m - mean + 151) * scale)
  }
  await output(d, w, h, 'palm-scar', 82)
}
// Rasterize supersampled projected leaflets. Preserve gaps and a narrow
// crease on each blade. All ranks and leaflet silhouettes are procedural.
let state = 127992
const rnd = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
const pi = Math.PI,
  cos = Math.cos,
  sin = Math.sin
function rgb(col, k) {
  return 'rgb(' + col.map((c) => byte(c * k)).join(',') + ')'
}
async function canvas(w, h, s, commands) {
  return sharp(
    Buffer.from(
      '<svg xmlns="http://www.w3.org/2000/svg" width="' +
        w * s +
        '" height="' +
        h * s +
        '" viewBox="0 0 ' +
        w +
        ' ' +
        h +
        '">' +
        commands.join('') +
        '</svg>',
    ),
  )
    .ensureAlpha()
    .raw()
    .toBuffer()
}
async function pack(raw, w, h, s, name) {
  const n = w * h
  const small = await sharp(raw, { raw: { width: w * s, height: h * s, channels: 4 } })
    .resize(w, h)
    .raw()
    .toBuffer()
  // Retain the nearest covered colour through the transparent margins so
  // compressed colour blocks remain green alongside thin tips.
  const seen = new Uint8Array(n),
    queue = new Uint32Array(n)
  let next = 0,
    opaque = 0
  for (let i = 0; i < n; i++) {
    const a = small[4 * i + 3]
    if (a > 48) {
      seen[i] = 1
      queue[next++] = i
    }
    opaque += a
    if (a < 8) small[4 * i + 3] = 0
  }
  for (let j = 0; j < next; j++) {
    const t = queue[j]
    for (const i of [t - 1, t + 1, t - w, t + w]) {
      if (i < 0 || i >= n || seen[i]) continue
      seen[i] = 1
      queue[next++] = i
      for (let c = 0; c < 3; c++) small[i * 4 + c] = small[t * 4 + c]
    }
  }
  console.log(name, 'coverage', (opaque / (n * 255)).toFixed(3))
  await output(small, w, h, name, 84)
}
async function frond() {
  const w = 384,
    h = 1024,
    s = 3
  const cmd = []
  for (const sign of [-1, 1]) {
    const rate = 104
    let bias = 0
    for (let i = rate - 1; i >= 0; i--) {
      const t = 0.106 + (i + 0.47 * rnd()) * 0.0081
      if (rnd() < 0.072) continue
      bias = bias * 0.67 + 0.33 * (rnd() - 0.5)
      const f = (t - 0.09) / 0.86
      const x = w / 2,
        y = h * (1 - t)
      const length =
        (0.83 + 0.17 * rnd()) * (0.23 + 0.77 * Math.pow(sin(pi * Math.min(1, f)), 0.76)) * w * 0.478
      const dx = sign * length
      const dy =
        -h * ((0.042 + 0.015 * Math.cos(t * 28)) * (1 - 0.56 * t) + bias * 0.118 + (0.5 - rnd()) * 0.015)
      const bend = length * (0.033 + 0.106 * rnd())
      const shade = 0.65 + 0.27 * t + 0.56 * rnd() + bias * 0.4
      const base = i < 8 ? [130, 109, 59] : [108 + 22 * bias, 125, 65]
      const spread = (0.72 + 0.5 * rnd()) * (2.8 + 2.31 * sin(t * pi))
      const blade = (k, j, shade) => {
        const width = spread * k
        const inner = spread * j
        cmd.push(
          '<path fill="' +
            rgb(base, shade) +
            '" d="M' +
            x +
            ' ' +
            (y + width * 0.35) +
            ' Q' +
            (x + 0.32 * dx) +
            ' ' +
            (y + 0.37 * dy - bend + width * 1.65) +
            ' ' +
            (x + dx) +
            ' ' +
            (y + dy) +
            ' Q' +
            (x + 0.32 * dx) +
            ' ' +
            (y + 0.37 * dy - bend + inner * 1.65) +
            ' ' +
            x +
            ' ' +
            (y + inner * 0.35) +
            'Z"/>',
        )
      }
      blade(-1, 0.14, shade * (0.78 + 0.1 * rnd()))
      blade(0.14, 1, shade)
      blade(-0.065, 0.08, shade * 1.22)
    }
  }
  cmd.push('<path fill="#716739" d="M182 1024L192 11L202 1024Z"/>')
  cmd.push('<path fill="#afa472" d="M185 1024L192 18L192 1024Z"/>')
  await pack(await canvas(w, h, s, cmd), w, h, s, 'coconut')
}
// Branch hierarchy and leaf rotation are authored. Small rectangles refer
// to complete leaves in Island Tree 01 at the pinned 1024 by 1024 scale.
async function spray() {
  const w = 512,
    h = 512,
    s = 3
  const boxes = [
    [17, 21, 149, 523],
    [169, 21, 345, 401],
    [370, 32, 494, 370],
    [530, 51, 665, 371],
    [711, 21, 835, 424],
    [222, 591, 363, 1024],
    [433, 617, 575, 1024],
    [18, 645, 186, 1024],
  ]
  const cmd = [],
    leaves = []
  const scale = s * w
  function line(x, y, a, b, k) {
    cmd.push(
      '<path stroke="rgb(77,70,43)" stroke-width="' +
        k +
        '" d="M' +
        x +
        ' ' +
        y +
        'L' +
        a +
        ' ' +
        b +
        '"/>',
    )
  }
  const scaffolds = []
  for (let b = 0; b < 5; b++) {
    const k = b * 1.256 + 0.48 * rnd(),
      l = w * (0.045 + 0.091 * rnd())
    const x = w * 0.5 + l * sin(k),
      y = h * 0.5 + l * cos(k)
    line(0.5 * w, 0.5 * w, x, y, 2.2)
    scaffolds.push([x, y, k])
  }
  for (let b = 0; b < 18; b++) {
    const [cx, cy, axis] = scaffolds[b % 5]
    const k = axis + (b > 14 ? pi : (Math.floor(b / 5) - 1) * 0.89 + (rnd() - 0.5) * 0.59)
    const radius = w * (0.077 + 0.158 * rnd())
    const x = cx + radius * sin(k),
      y = cy + radius * cos(k)
    line(cx, cy, x, y, 1.67)
    for (let j = 0; j < 6; j++) {
      const a = k + (rnd() - 0.5) * 3.52
      const len = w * (0.068 + 0.122 * rnd())
      const start = 0.45 + 0.55 * rnd()
      const xx = cx + (x - cx) * start,
        yy = cy + (y - cy) * start
      line(xx, yy, xx + len * sin(a), yy + len * cos(a), 1.18)
      const shade = 0.68 + 0.53 * rnd() + (0.94 * radius) / w
      const count = 5 + Math.floor(3 * rnd())
      for (let i = 0; i < count; i++) {
        const d = (len * (i + 0.7 * rnd())) / count
        const angle = a + (i % 2 ? 1 : -1) * (0.41 + rnd() * 1.2)
        const size = w * (0.025 + 0.053 * rnd())
        const x0 = xx + d * sin(a),
          y0 = yy + d * cos(a)
        const tipX = x0 + size * sin(angle),
          tipY = y0 + size * cos(angle)
        if (Math.max(Math.abs(tipX / w - 0.5), Math.abs(tipY / h - 0.5)) > 0.471) continue
        const ratio = size * (0.31 + 0.16 * rnd())
        const box = boxes[Math.floor(rnd() * boxes.length)]
        leaves.push([
          x0 * s,
          y0 * s,
          sin(angle),
          cos(angle),
          size * s,
          ratio * s,
          box,
          shade * (0.73 + 0.54 * rnd()),
        ])
      }
    }
  }
  const atlas = await leaf.raw().toBuffer()
  const relief = await nor.raw().toBuffer()
  const raw = await canvas(w, h, s, cmd)
  for (const [x, y, dx, dy, len, side, [u0, v0, u1, v1], shade] of leaves) {
    const x1 = x + len * dx,
      y1 = y + len * dy
    const a = Math.max(0, Math.floor(Math.min(x, x1) - side * 0.5)),
      b = Math.min(scale, Math.ceil(Math.max(x, x1) + side * 0.5))
    const c = Math.max(0, Math.floor(Math.min(y, y1) - side * 0.5)),
      d = Math.min(scale, Math.ceil(Math.max(y, y1) + side * 0.5))
    for (let j = c; j < d; j++)
      for (let i = a; i < b; i++) {
        const t = ((i - x) * dx + (j - y) * dy) / len,
          u = 0.5 + ((j - y) * dx - (i - x) * dy) / side
        if (u < 0 || u >= 1 || t < 0 || t >= 1) continue
        const at = 3 * (Math.floor(v1 - 1 - (v1 - v0 - 1) * t) * 1024 + Math.floor(u0 + (u1 - u0) * u))
        if (atlas[at + 1] < 29) continue
        const f = shade * (0.81 + (0.19 * relief[at + 2]) / 255)
        const p = 4 * (j * scale + i)
        raw[p] = byte(atlas[at] * f * 0.86)
        raw[p + 1] = byte(atlas[at + 1] * f)
        raw[p + 2] = byte((atlas[at + 2] * 0.78 + atlas[at + 1] * 0.283) * f)
        raw[p + 3] = 255
      }
  }
  await pack(raw, w, h, s, 'twig')
}
await bark()
await frond()
await spray()
