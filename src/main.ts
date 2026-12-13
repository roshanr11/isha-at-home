import {at,create} from './world'
import * as T from 'three'
const w=create(document.querySelector('canvas')!)
const q=new URLSearchParams(location.search)
function paint(){
 w.cam.position.copy(at('dhyanalinga',Number(q.get('x')),1.85,31.6))
 w.cam.lookAt(at('dhyanalinga',1.37,1.71,0))
 w.draw(q.get('date')||'2026-12-14',Number(q.get('hour')||'20'),Number(q.get('compare')))
 document.body.dataset.ready='true'
}
T.DefaultLoadingManager.onLoad=paint
