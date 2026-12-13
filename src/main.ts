import {create} from './world'
import {views} from './views'
import * as T from 'three'
const w=create(document.querySelector('canvas')!)
const q=new URLSearchParams(location.search)
const v=views[Number(q.get('v'))||0]
function paint(){
 w.cam.position.copy(v.eye)
 w.cam.lookAt(v.aim);w.cam.fov=v.fov;w.cam.updateProjectionMatrix()
 w.draw(q.get('date')||'2026-12-14',Number(q.get('hour')||v.hour),Number(q.get('compare')))
 document.body.dataset.ready='true'
}
T.DefaultLoadingManager.onLoad=paint
