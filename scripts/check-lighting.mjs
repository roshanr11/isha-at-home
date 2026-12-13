// Run after export.mjs. A stage may keep its vertex counts while changing
// position or ordering, so batch sizes alone cannot certify the baked lighting.
import fs from 'node:fs'
import { createHash } from 'node:crypto'
import assert from 'node:assert/strict'
const exported = JSON.parse(fs.readFileSync('.cache/cycles/sanctuary.json', 'utf8'))
const baked = JSON.parse(fs.readFileSync('src/lighting.json', 'utf8'))
const sha = (b) => createHash('sha256').update(b).digest('hex')
assert.equal(sha(JSON.stringify(exported.meshes)), exported.meshDigest)
assert.equal(exported.meshDigest, baked.geometry, 'Rebake the light maps from this export')
assert.deepEqual(
  baked.counts,
  exported.meshes.map((m) => 3 * m.triangles),
)
for (const [path, digest] of Object.entries(exported.hashes))
  assert.equal(sha(fs.readFileSync(path)), digest, path + ' changed since export')
const size = (name) => {
  const b = fs.readFileSync('public/materials/' + name + '.webp')
  assert.equal(b.toString('ascii', 12, 16), 'VP8L', 'Lighting requires lossless WebP')
  const dims = b.readUInt32LE(21)
  return [(dims & 0x3fff) + 1, ((dims >>> 14) & 0x3fff) + 1]
}
const n = baked.counts.reduce((a, b) => a + b, 0)
assert.deepEqual(size('bounce'), [1024, Math.ceil(n / 1024)])
assert.deepEqual(size('court'), [832, 768])
assert.equal(Buffer.from(fs.readFileSync('src/relief.b64', 'utf8'), 'base64').length, 6 * 80 * 60)
console.log(n + ' vertex records, 6 relief grids, lossless light maps and mesh digest agree')
const chamber=JSON.parse(fs.readFileSync('data/chamber-light.json','utf8'))
assert.equal(chamber.geometry,exported.meshDigest,'Rebake the chamber from this export')
assert.deepEqual(size('hall'),[chamber.chartSize*2,chamber.chartSize*2])
assert.deepEqual(size('offerings'),[chamber.chartSize,chamber.chartSize*2])
for (const [key,field] of Object.entries(chamber.check)) {
  assert(field.samples>100000, key+' chart is missing surfaces')
  assert(field.mean.every(n=>n>.08 && n<.999),key+' visibility failed')
}
for (const id of ['slab','shaft','cord','post','vessel','linen','stand','coping','water','copper'])
  assert(exported.meshes.some(m=>m.finish===id && m.stage==='basin'),id)
for (const id of ['leaves','flowers'])
  assert(exported.meshes.filter(m=>m.finish===id).every(m=>m.stage===(id==='leaves'?'festoon':'offerings')),id)
console.log('Chamber visibility, separate temporary objects and support dimensions agree')
