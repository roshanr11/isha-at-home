// The explicitly selected night study can appear from its first known archive date.
import { readFileSync } from 'node:fs'
import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { preview } from 'vite'
import { open } from './browser.mjs'

const end = JSON.parse(readFileSync('data/versions.json', 'utf8')).at(-1).from
const server = await preview({preview:{host:'127.0.0.1',port:4294}})
const {page, instance, errors} = await open(720,432)
const url = (key) => new URL(page.url()).searchParams.get(key)
const frame = async () => createHash('sha256')
  .update(await page.evaluate(()=>document.querySelector('canvas#world').toDataURL())).digest('hex')
page.setDefaultTimeout(90000)
try {
  await page.goto(server.resolvedUrls.local[0]+'?v=19&hour=20')
  await page.waitForFunction(()=>document.body.dataset.ready === 'true')
  const camera=url('cam')
  assert.equal(url('date'),end)
  assert.equal(url('mode'),'fly')
  assert.equal(await page.evaluate(()=>window.stats.chamberLamps), true)
  const first = await frame()
  for(const date of ['2018-03-01','2017-12-31','2014-07-08','2014-07-07','2013-09-03','2009-09-03','1995-01-01',end]){
    await page.evaluate((date)=>{
      const bar=document.querySelector('#timeline')
      bar.value=String((Date.parse(date)-Date.parse('1993-01-01'))/86400000)
      bar.dispatchEvent(new Event('input'))
    },date)
    await page.waitForFunction(d=>new URL(location.href).searchParams.get('date')===d,date)
    const state=await page.evaluate(()=>window.stats)
    assert.equal(state.chamberLamps,date>='2014-07-08')
    assert.equal(state.paths,date===end)
    assert.equal(state.gallery,date>='2013-09-04')
    assert.equal(state.dedication,date>='1999-11-23' && date<'2009-09-04')
    assert.equal(url('cam'),camera)
    assert.equal((await frame())===first,date===end)
  }
  await page.click('#sun')
  await page.click('[data-hour="9"]')
  await page.waitForFunction(()=>!window.stats.chamberLamps)
  assert.equal(url('cam'),camera)
  assert.deepEqual(errors,[])
  console.log('Chamber pose, night/day lights, prior eras, paths and exact return passed.')
}finally{
  await instance.close()
  await server.close()
}
