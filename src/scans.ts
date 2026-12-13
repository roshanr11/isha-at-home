import * as T from 'three'
import { texture } from './forms'
import mineralSource from './minerals.glsl?raw'

// Uniforms use scene-local metres. Optical studies have separate date
// bounds in world.ts and affect lighting in one physical space.
export const sparseLight = { value: 0 }
export const backLight = { value: 0 }
export const rearLight = { value: 0 }
export function minerals(shader:T.WebGLProgramParametersWithUniforms) {
  const tint=texture('mineral-tint'), detail=texture('mineral-data')
  detail.colorSpace=T.NoColorSpace
  for (const map of [tint,detail]) {
    map.wrapS=map.wrapT=T.ClampToEdgeWrapping
    map.anisotropy=1
  }
  Object.assign(shader.uniforms,{
    tintSheet:{value:tint}, reliefSheet:{value:detail},
    sparseLight, backLight, rearLight,
  })
  shader.fragmentShader=mineralSource+'\n'+shader.fragmentShader
}
