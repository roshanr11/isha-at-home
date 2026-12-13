import * as T from 'three'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'
export const PI = Math.PI,
  V = T.Vector3
export function random(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 4294967296
  }
}
const loader = new T.TextureLoader(),
  maps = new Map<string, T.Texture>()
export function texture(file: string) {
  if (!maps.has(file)) {
    const url = '/materials/' + file + '.webp'
    const t = loader.load(
      (globalThis as typeof globalThis & { localMaterials?: Record<string, string> }).localMaterials?.[
        url
      ] ?? url,
    )
    t.colorSpace = T.SRGBColorSpace
    t.wrapS = t.wrapT = T.RepeatWrapping
    t.anisotropy = 4
    maps.set(file, t)
  }
  return maps.get(file)!
}
export function surface(file: string, tint = 0xffffff, roughness = 0.88, metalness = 0) {
  return new T.MeshStandardMaterial({ map: file ? texture(file) : null, color: tint, roughness, metalness })
}
export const stone = surface('granite'),
  dark = surface('granite', 0x696661),
  bronze = surface('', 0xac7336, 0.48, 0.54),
  gold = surface('', 0xedb757, 0.36, 0.53),
  brick = surface('brick'),
  pavers = surface('pavers'),
  black = surface('granite', 0x393734, 0.54),
  bone = surface('granite', 0xfff8ea)
type M = T.Material
export function tile(g: T.BufferGeometry, u: number, v: number) {
  const uv = g.getAttribute('uv')
  for (let i = 0; i < uv.count; i++) uv.setXY(i, uv.getX(i) * u, uv.getY(i) * v)
  return g
}
export class Forms {
  group = new T.Group()
  add(g: T.BufferGeometry, m: M, x = 0, y = 0, z = 0) {
    const o = new T.Mesh(g, m)
    o.position.set(x, y, z)
    o.castShadow = true
    o.receiveShadow = true
    this.group.add(o)
    return o
  }
  box(m: M, x: number, y: number, z: number, w: number, h: number, d: number, s = 1.8) {
    const g = new T.BoxGeometry(w, h, d),
      uv = g.attributes.uv
    for (let i = 0; i < uv.count; i++) {
      const face = Math.floor(i / 8)
      uv.setXY(i, (uv.getX(i) * (face === 0 ? d : w)) / s, (uv.getY(i) * (face === 1 ? d : h)) / s)
    }
    return this.add(g, m, x, y, z)
  }
  post(m: M, x: number, y: number, z: number, r: number, h: number, top = r, n = 20) {
    return this.add(tile(new T.CylinderGeometry(top, r, h, n), Math.max(0.3, PI * r), h / 2), m, x, y, z)
  }
  ball(m: M, x: number, y: number, z: number, a: number, b = a, c = a, n = 16) {
    const o = this.add(new T.SphereGeometry(1, n, Math.round(n * 0.7)), m, x, y, z)
    o.scale.set(a, b, c)
    return o
  }
  rod(m: M, a: number[], b: number[], r: number, top = r, n = 9) {
    const A = new V(...a),
      B = new V(...b),
      v = B.clone().sub(A),
      p = A.lerp(B, 0.5)
    const o = this.post(m, p.x, p.y, p.z, r, v.length(), top, n)
    o.quaternion.setFromUnitVectors(new V(0, 1, 0), v.normalize())
    return o
  }
  rope(m: M, points: number[][], r: number) {
    return this.add(
      new T.TubeGeometry(new T.CatmullRomCurve3(points.map((a) => new V(...a))), points.length * 4, r, 7),
      m,
    )
  }
  lathe(m: M, x: number, y: number, z: number, p: number[][], segments = 40) {
    return this.add(
      new T.LatheGeometry(
        p.map(([r, h]) => new T.Vector2(r, h)),
        segments,
      ),
      m,
      x,
      y,
      z,
    )
  }
  finish() {
    const bins = new Map<M, T.BufferGeometry[]>()
    for (const o of this.group.children as T.Mesh[]) {
      const m = o.material as M
      o.updateMatrix()
      if (!bins.has(m)) bins.set(m, [])
      const g = o.geometry.index ? o.geometry.toNonIndexed() : o.geometry
      bins.get(m)!.push(g.applyMatrix4(o.matrix))
    }
    this.group.clear()
    for (const [m, gs] of bins) this.add(mergeGeometries(gs), m)
    return this.group
  }
}
export function shade(x: number, z: number, w: number, d: number, opacity = 0.5, height = 0.026) {
  const c = document.createElement('canvas')
  c.width = c.height = 64
  const ctx = c.getContext('2d')!
  const grad = ctx.createRadialGradient(32, 32, 0, 32, 32, 32)
  grad.addColorStop(0, '#050301')
  grad.addColorStop(0.57, '#05030199')
  grad.addColorStop(1, '#05030100')
  ctx.fillStyle = grad
  ctx.fillRect(0, 0, 64, 64)
  const mesh = new T.Mesh(
    new T.PlaneGeometry(w, d),
    new T.MeshBasicMaterial({ map: new T.CanvasTexture(c), transparent: true, opacity, depthWrite: false }),
  )
  mesh.position.set(x, height, z)
  mesh.rotation.x = -PI / 2
  return mesh
}
