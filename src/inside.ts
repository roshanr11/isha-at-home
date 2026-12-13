import * as T from 'three'
import { texture } from './forms'
import { chamberLight } from './chamber'
import { minerals } from './scans'
import response from './sanctum.glsl?raw'

// Ordinary amber light, the sparse low-light photograph and the special
// perimeter arrangement are three distinct studies. These are not dates of
// installation. Interior transport is local to the moving scene in metres.

const ids = ['shaft','brass','copper','linen','flute','water','coping','stand','relic','slab',
  'flowers','flame','leaves','ashlar','lintel','vent','niche','sill']
export function interior(m:T.MeshStandardMaterial, light:{value:number}) {
  const id=ids.indexOf(m.userData.finish)
  if(id<0)throw Error('Unknown chamber material '+m.name)
  m.customProgramCacheKey = () => 'sanctum-v1'
  m.onBeforeCompile = shader => {
    Object.assign(shader.uniforms,{
      finishId:{value:id},
      lampRows:chamberLight,
      lamp:light,
      crystal:{value:texture('gneiss')},
    })
    shader.vertexShader =
      'varying vec3 station,originalNormal,sourceEye;\n'+shader.vertexShader.replace(
        '#include <begin_vertex>',`#include <begin_vertex>
        station=position;
        originalNormal=normal;
        sourceEye=transpose(mat3(modelMatrix))*(cameraPosition-modelMatrix[3].xyz);`,
      )
    shader.fragmentShader = response+'\n'+shader.fragmentShader.replace(
      '#include <opaque_fragment>',`outgoingLight=atmosphereInHall(interiorRadiance(outgoingLight,diffuseColor.rgb),station,sourceEye);
      #include <opaque_fragment>`,
    )
    minerals(shader)
  }
}
