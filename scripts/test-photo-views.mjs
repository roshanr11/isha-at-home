// Exercise the same selection code on both portrait and landscape layouts
// without starting a separate GPU context for every station. Render-specific
// occlusion and copying tests live in test-lamp-era and test-experience.
import { open } from './browser.mjs'
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createServer } from 'vite'
const photos=JSON.parse(readFileSync('data/photo-views.json','utf8'))
const end=JSON.parse(readFileSync('data/versions.json','utf8')).at(-1).from
const server=process.env.SITE?null:await createServer({
  cacheDir:'.cache/vite-photos',
  server:{hmr:false,port:5193,host:'127.0.0.1',watch:{ignored:['**/.cache/**']}},
})
await server?.listen()
const site=process.env.SITE||server.resolvedUrls.local[0]
const {page,errors,instance}=await open(390,844)
page.setDefaultTimeout(90000)
const value=k=>new URL(page.url()).searchParams.get(k)
const camera=()=>value('cam').split(',').map(Number)
async function timeline(day) {
  await page.locator('#timeline').evaluate((e,d)=>{
    e.value=(Date.parse(d)-Date.parse('1993-01-01'))/86400000
    e.dispatchEvent(new Event('input'))
  },day)
  await page.waitForFunction(day=>new URL(location.href).searchParams.get('date')===day,day)
}
async function ready(){
  await page.waitForFunction(()=>document.body.dataset.ready==='true')
}
try{
  await page.goto(site+'?map=1&changes=1&rain=1&mist=1&festival=1&compare=.45&solarDate=2026-02-03')
  await ready()
  for (const p of photos){
    // A field note must return to the matching pose even after scrubbing to
    // a date before any of today's architecture is represented.
    await page.evaluate(view=>{
      document.querySelector('#settings').click()
      const picker=document.querySelector('#view')
      picker.value=String(view)
      picker.dispatchEvent(new Event('change'))
      document.querySelector('#place').click()
    },p.view)
    const entry=page.locator('[data-match="'+p.view+'"]')
    assert.equal(await entry.count(),1,p.source)
    const link=entry.locator('..').locator('a').first()
    assert.match(await link.getAttribute('href'),/^https:\/\//)
    await entry.evaluate(e=>e.click())
    await page.waitForFunction(v=>{
      const u=new URL(location.href).searchParams
      return u.get('frame')==='1' && Number(u.get('v'))===v
    },p.view)
    assert.equal(value('date'),p.date??end,p.source)
    assert.equal(value('solarDate'),p.basis==='clock'?p.date:null,p.source)
    for (const k of ['changes','mist','rain','festival','compare'])assert.equal(value(k),'0',k)
    if(p.clock){
      const [h,m,s]=p.clock.split(':').map(Number)
      assert.ok(Math.abs(Number(value('hour'))-(p.lightHour??h+m/60+s/3600))<.00002,p.source)
    }
    const previous=value('cam')
    const vfov=camera()[5]
    assert(vfov<175&&vfov>10,p.source)
    await timeline('1995-01-01')
    assert.equal(value('cam'),previous)
    assert.equal(value('frame'),'1')
    if (p.view===25 || p.view===27) {
      assert(await page.locator('#safe').isVisible())
      await page.locator('#move').evaluate(e=>e.click())
      await page.waitForFunction(()=>document.querySelector('#safe').hidden)
      await page.waitForFunction(()=>new URL(location.href).searchParams.get('frame')===null)
      assert(camera()[1]>1 && camera()[1]<3)
    }
    await timeline(end)
  }
  const portrait=camera()
  const shared=page.url()
  await page.setViewportSize({width:1366,height:768})
  await page.goto(shared)
  await ready()
  const landscape=camera()
  assert.deepEqual(portrait.slice(0,5),landscape.slice(0,5))
  function imageSlope(fov,w,h){
    const [x,y]=photos.at(-1).size
    return Math.tan(Math.PI*fov/360)*Math.min(1,w*y/(h*x))
  }
  assert.ok(Math.abs(imageSlope(portrait[5],390,844)-imageSlope(landscape[5],1366,768))<1e-8)
  await page.locator('#plus').evaluate(e=>e.click())
  await page.waitForFunction(()=>!new URL(location.href).searchParams.has('frame'))
  assert.deepEqual(errors,[])
  console.log('Checked',photos.length,'photographic links, dates, clocks, same rays after resize, and both below-grade warnings.')
}finally{
  await instance.close()
  await server?.close()
}
