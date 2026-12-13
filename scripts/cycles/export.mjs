// Export the web app's actual sanctuary in its own metre frame. The light
// sprites and custom onBeforeCompile shader are replaced by Cycles transport.
import {createServer} from 'vite'
import {open} from '../browser.mjs'
import {writeFileSync,mkdirSync,readFileSync,renameSync} from 'node:fs'
import {createHash} from 'node:crypto'

const out = '.cache/cycles'
mkdirSync(out,{recursive:true})
const server = await createServer({
  cacheDir: out+'/vite',
  server: {host:'127.0.0.1', port:5329, hmr:false, watch:null},
  optimizeDeps:{noDiscovery:true,include:['three','three/addons/utils/BufferGeometryUtils.js']},
  logLevel:'warn'
})
await server.listen()
const {instance,page,errors} = await open(1000,600)
try {
  await page.route('**/cycles-capture',r=>r.fulfill({contentType:'text/html',body:'<link rel="icon" href="data:,"><title>Geometry export</title>'}))
  await page.goto(server.resolvedUrls.local[0]+'cycles-capture')
  const result=await page.evaluate(async()=>{
    const {sanctuary}=await import('/src/dhyanalinga.ts')
    const scene=sanctuary()
    scene.updateMatrixWorld(true)
    const meshes=[]
    const textures=new Set()
    scene.traverse(obj=>{
      if(!obj.isMesh || !obj.visible || obj.material.transparent) return
      const mat=obj.material
      const geo=obj.geometry.index ? obj.geometry.toNonIndexed() : obj.geometry.clone()
      geo.applyMatrix4(obj.matrixWorld)
      if (mat.map) textures.add(mat.map)
      meshes.push({geo,mat,stage:obj.userData.era || (mat.userData.finish?"drum":"fixed")})
    })
    const pending=[...textures]
    for(let i=0;i<500 && pending.some(t=>!t.image);i++)await new Promise(r=>setTimeout(r,20))
    await Promise.all(pending.map(t=>t.image.decode()))
    const encode=a=>{
      const bytes=new Uint8Array(a.buffer,a.byteOffset,a.byteLength)
      let raw=''
      for(let i=0;i<bytes.length;i+=32768)raw+=String.fromCharCode(...bytes.subarray(i,i+32768))
      return btoa(raw)
    }
    return meshes.map(({geo,mat,stage})=>{
      const pos=geo.attributes.position,normal=geo.attributes.normal,uv=geo.attributes.uv
      if (!pos || !normal || !uv || !pos.count || pos.count%3!==0 || normal.count!==pos.count || uv.count!==pos.count)
        throw Error('Expected UV, normal and triangle arrays')
      if (![pos,normal,uv].every(a=>a.array instanceof Float32Array && a.array.every(Number.isFinite)))
        throw Error('Expected finite float32 geometry values')
      const tex=mat.map?.image?.src?.split('/').pop()??null
      if (mat.map && !tex) throw Error('Missing source texture')
      return {stage,finish:mat.userData.finish??null,texture:tex,albedo:mat.color.toArray(),roughness:mat.roughness??1,metalness:mat.metalness??0,
        unlit:!!mat.isMeshBasicMaterial,back:mat.side===1,emissive:mat.emissive?.toArray()??[0,0,0],
        triangles:pos.count/3,positions:encode(pos.array),normals:encode(normal.array),uv:encode(uv.array)}
    })
  })
  if(errors.length || !result.length) throw Error(errors.join('; ')||'Empty scene')
  const sha = name=>createHash('sha256').update(readFileSync(name)).digest('hex')
  const files=['src/dhyanalinga.ts','src/forms.ts','src/masonry.ts','src/portal.ts','src/basin.ts','src/alcoves.ts','src/cords.ts','data/barrier-fit.json','src/gallery-profile.ts','data/gallery-fit.json','data/chamber-fit.json','src/relief.b64',...new Set(result.flatMap(m=>m.texture?['public/materials/'+m.texture]:[]))]
  const hashes=Object.fromEntries(files.map(file=>[file,sha(file)]))
  const meshDigest=createHash('sha256').update(JSON.stringify(result)).digest('hex')
  console.log('Geometry and material SHA-256',meshDigest)
  const tmp = out+'/sanctuary-'+process.pid+'.json'
  writeFileSync(tmp,JSON.stringify({hashes,meshDigest,meshes:result}))
  renameSync(tmp,out+'/sanctuary.json')
  console.log(result.length,'meshes',result.reduce((n,m)=>n+m.triangles,0),'triangles')
  console.log(hashes)
  console.table(result.map(m=>({material:m.texture,albedo:m.albedo.map(c=>c.toFixed(3)).join(' '),tris:m.triangles})))
} finally {
  await instance.close()
  await server.close()
}
