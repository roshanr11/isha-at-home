/** Remove only the estimated stairwell footprints, with the same mask on
 * the thin campus surface, underlying DEM and directional shadow casters.
 */
import * as T from 'three'
import sites from '../data/landmarks.json'
import { active } from './years'
import { toYaw } from './geo'

function footprint(id: string, minX: number, maxX: number, minZ: number, maxZ: number) {
  const site = sites.find((s) => s.id === id)!
  const angle = toYaw(site.bearing!)
  return {
    center: new T.Vector4(site.x!, site.z!, Math.cos(angle), Math.sin(angle)),
    edges: new T.Vector4(minX, maxX, minZ, maxZ),
  }
}

export const chandraOpening = footprint('chandrakund', -8.55, 8.55, -10.55, 2.16)
export const suryaOpening = footprint('suryakund', -15.8, 15.8, -5.3, 17.24)

// Use exactly the same rectangles as the terrain cut-outs. Water level
// relative to the shared datum comes from tanks.ts, not from the camera.
export function localFlightFloor(d:string,x:number,z:number) {
  for(const [id,{center,edges},water] of [
    ['chandrakund',chandraOpening,-7.56],
    ['suryakund',suryaOpening,-6.7],
  ] as const) {
    const a=x-center.x,b=z-center.y
    const u=center.z*a-center.w*b, v=center.w*a+center.z*b
    if(u>edges.x && u<edges.y && v>edges.z && v<edges.w && active(d,id))return water+.21
  }
  return 1
}

export function tankOpenings(...groups: T.Object3D[]) {
  const active = new T.Vector2()
  const modified = new Set<T.Material>()
  function install(material: T.Material) {
    if (modified.has(material)) return
    modified.add(material)
    const key = material.customProgramCacheKey()
    const original = material.onBeforeCompile
    material.customProgramCacheKey = () => key + '-tank-openings'
    material.onBeforeCompile = function (shader, renderer) {
      original.call(this, shader, renderer)
      Object.assign(shader.uniforms, {
        tankEnabled: { value: active },
        chandraFrame: { value: chandraOpening.center },
        chandraBounds: { value: chandraOpening.edges },
        suryaFrame: { value: suryaOpening.center },
        suryaBounds: { value: suryaOpening.edges },
      })
      shader.vertexShader =
        'varying vec2 tankFloor;\n' +
        shader.vertexShader.replace(
          '#include <project_vertex>',
          '#include <project_vertex>\ntankFloor=(modelMatrix*vec4(transformed,1.)).xz;',
        )
      shader.fragmentShader =
        `
        varying vec2 tankFloor;
        uniform vec2 tankEnabled;
        uniform vec4 chandraFrame,suryaFrame,chandraBounds,suryaBounds;
        bool inShaft(vec4 frame,vec4 bounds) {
          vec2 p=tankFloor-frame.xy;
          vec2 q=vec2(frame.z*p.x-frame.w*p.y,frame.w*p.x+frame.z*p.y);
          return q.x>bounds.x && q.x<bounds.y && q.y>bounds.z && q.y<bounds.w;
        }
      ` +
        shader.fragmentShader.replace(
          /void\s+main\s*\(\s*\)\s*\{/,
          `$&
        if(tankEnabled.x>.5 && inShaft(chandraFrame,chandraBounds)) discard;
        if(tankEnabled.y>.5 && inShaft(suryaFrame,suryaBounds)) discard;
      `,
        )
    }
    material.needsUpdate = true
  }
  const depth = new T.MeshDepthMaterial()
  install(depth)
  for (const group of groups)
    group.traverse((o) => {
      if (!(o instanceof T.Mesh)) return
      for (const mat of Array.isArray(o.material) ? o.material : [o.material]) install(mat)
      if (o.castShadow) {
        o.customDepthMaterial ??= depth
        install(o.customDepthMaterial)
      }
    })
  return (chandrakund: boolean, suryakund: boolean) => {
    active.set(Number(chandrakund), Number(suryakund))
  }
}
