// Build two aligned material atlases from redistributable CC0 surface maps.
// Source identifiers and the evidence for each credit are in
// data/surface-sources.json and research/scan-survey.md. No site imagery.
import { createHash } from 'node:crypto'
import { execFileSync } from 'node:child_process'
import { mkdirSync, readFileSync, existsSync, writeFileSync } from 'node:fs'
import { dirname, resolve } from 'node:path'
import { fileURLToPath } from 'node:url'
import assert from 'node:assert/strict'
import sharp from 'sharp'

const home = fileURLToPath(new URL('../../', import.meta.url))
const out = resolve(home, process.env.MATERIAL_OUTPUT ?? 'public/materials')
const catalog = JSON.parse(readFileSync(new URL('catalog.json', import.meta.url)))
const W = 1536, side = W/2, bleed = 16
const tint = Buffer.alloc(3 * W * W)
const material = Buffer.alloc(3 * W * W)
const digest = b => createHash('sha256').update(b).digest('hex')
const write = (name,bytes) => {
  const path = resolve(out,name+'.webp')
  if (process.argv.includes('--check')) assert.equal(digest(bytes),digest(readFileSync(path)),name)
  else writeFileSync(path,bytes)
  console.log(name,bytes.length,digest(bytes))
}
const byte = x => Math.round(Math.max(0,Math.min(255,x)))
const get = ({path,url,bytes,sha256}) => {
  assert.equal(new URL(url).origin,'https://raw.githubusercontent.com')
  const cache = resolve(home,'.cache/scans')
  const file = resolve(cache,path)
  assert(file.startsWith(cache+'/repos/'))
  const local = existsSync(file)
  const b = local ? readFileSync(file) : execFileSync('curl',
    ['-fsS','--retry','2','--max-time','90','--proto','=https',url], {maxBuffer:bytes+1})
  assert.equal(b.length,bytes,path)
  assert.equal(digest(b),sha256,path)
  if (!local) {
    mkdirSync(dirname(file),{recursive:true})
    writeFileSync(file,b)
  }
  return b
}
mkdirSync(out,{recursive:true})
const square = {width:W, height:W, channels:3}
assert.deepEqual(catalog.map(s=>s.slug),
  ['rock_surface','granite_tile','sandstone_blocks_05','red_plaster_weathered'])
for(const [idx,item] of catalog.entries()){
  assert.equal(item.rights,'CC0-1.0')
  const [albedo,normal,roughness]=item.files.map(get)
  const { width, height } = await sharp(albedo).metadata()
  assert.equal(width,height)
  for(const b of [normal,roughness]) {
    const meta = await sharp(b).metadata()
    assert.equal(meta.width,width)
    assert.equal(meta.height,height)
  }
  // Replace the old generic macrograin with the complete continuous rock
  // texture. Retain the mean and variation of the shader's wear mask.
  if(idx===0) {
    const flat = await sharp(albedo).raw().toBuffer()
    for(let k=0;k<flat.length;k+=3){
      const r=flat[k],g=flat[k+1],b=flat[k+2]
      const d=.28*(r-110.7)+.55*(g-96.2)+.17*(b-81.3)
      flat[k]=byte(144+2.68*d+.41*(r-110.7-d))
      flat[k+1]=byte(141+2.74*d)
      flat[k+2]=byte(135+2.7*d+.44*(b-81.3-d))
    }
    write('gneiss',await sharp(flat,{raw:{width,height,channels:3}}).webp({quality:93,effort:5}).toBuffer())
  }
  // Individual slabs exclude mortar so scale and bond follow our meshes.
  // Split-face rectangles use coordinates from a 384 px inspection thumbnail.
  const granite = [[0,0],[3,3],[1,2],[3,1]].map(([u,v])=>
    [u/5+.006,v/5+.006,(u+1)/5-.006,(v+1)/5-.006])
  const split = [[118,69,289,116],[168,332,309,375],[245,187,340,232],[92,10,153,57]]
    .map(a=>a.map(k=>k/384))
  const crops = idx===1 ? granite : idx===2 ? split : [[0,0,1,1]]
  const size = side/Math.sqrt(crops.length), inner=size-2*bleed, wrap = crops.length===1
  const channel=item.files[2].path.includes('_arm_')?1:0
  for(const [j,bounds] of crops.entries()){
    const [left,top,right,bottom] = bounds.map(t=>Math.round(t*width))
    const roi = {left,top,width:right-left,height:bottom-top}
    const raster = bytes=>sharp(bytes).extract(roi)
      .resize(inner,inner,{fit:'fill',kernel:'lanczos3'}).removeAlpha().toColourspace('srgb')
      .raw().toBuffer({resolveWithObject:true})
    const images=await Promise.all([albedo,normal,roughness].map(raster))
    for(const p of images)assert.equal(p.data.length,3*inner*inner)
    const [colour,norm,rough]=images.map(p=>p.data)
    const x0=(idx%2)*side + (j%2)*size
    const y0=(idx>>1)*side + (j>>1)*size
    const border = k=>wrap?(k+inner-bleed)%inner:Math.min(inner-1,Math.max(k-bleed,0))
    for(let y=0;y<size;y++) for(let x=0;x<size;x++){
      const src=3*(border(y)*inner+border(x)),dest=3*((y0+y)*W+x0+x)
      for(let c=0;c<3;c++)tint[dest+c]=colour[src+c]
      // One JPEG is biased. A flat portion has mean XY near 156/255.
      // Applying an estimated power of 1.4 centers it within one code value.
      let nx=norm[src],ny=norm[src+1]
      if(idx===2) {
        const value = q=>2*Math.pow(q/255,1.4)-1
        const xx=value(nx), yy=value(ny), zz=value(norm[src+2])
        const n=Math.max(Math.hypot(xx,yy,zz),.01)
        nx=127.5*(1+xx/n)
        ny=127.5*(1+yy/n)
      }
      material[dest]=byte(nx)
      material[dest+1]=byte(ny)
      material[dest+2]=rough[src+channel]
    }
  }
}
// Chroma subsampling of normal data would leave false directional highlights.
write('mineral-tint',await sharp(tint,{raw:square}).webp({quality:92,effort:5}).toBuffer())
write('mineral-data',await sharp(material,{raw:square}).webp({lossless:true,effort:5}).toBuffer())
