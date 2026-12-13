import * as T from 'three'
import fit from '../data/gallery-fit.json'

// Metres. Keep the fitted inner posts independent of the outer wall.
// The latter turns toward the dome at an existing tile seam. See the
// constrained, symmetric estimate in scripts/fit-reliefs.py.
export const bays = Array.from({ length: 4 }, (_, i) => fit.nearZ - fit.bayStep * i)
// The projected fourth station would stand inside the dome wall. Shorten
// the final span until both pier and capital clear the outer shell.
bays[3] = 11.74
export const halfSpan = (z: number) => fit.r26 + fit.splay * (z - 26)
export const aisleEdge = (z: number) => halfSpan(z) - 0.235
export const reliefProfile = fit
export const wallInset = (z: number) => fit.outerSplay * Math.max(0, fit.outerBend - z)
// Undo just the outer taper for material tests. Keep the actual metre
// coordinates for the floor chart, source positions and the post axes.
export const galleryWallGLSL = `
  float wallInset = ${fit.outerSplay} * max(0., ${fit.outerBend} - z);
  float postAxis = ${fit.r26} + ${fit.splay} * (z-26.);
  float innerWeight = clamp((8.56-wallInset-x) / (8.31-wallInset-postAxis),0.,1.);
  float wallX = x + wallInset*(1.-innerWeight);
`
const side = (x: number) => Math.min(1, Math.max(0, (8.56 - Math.abs(x)) / (8.56 - 3.29)))
export function fitGallery(pieces: T.Object3D[]) {
  // The pattern is drawn on a 3.04 m half-span. Map the inner edge to
  // the calibrated line in world metres. Warp positions before batching,
  // and transform normals with the inverse transpose of this local map.
  const v = new T.Vector3(), n = new T.Vector3()
  const mat = new T.Matrix3()
  const inverse = new T.Matrix4()
  for (const o of pieces) {
    if (!(o instanceof T.Mesh)) continue
    const g: T.BufferGeometry = o.geometry
    o.updateMatrix()
    inverse.copy(o.matrix).invert()
    g.applyMatrix4(o.matrix)
    const { position, normal } = g.attributes
    for (let i = 0; i < position.count; i++) {
      v.fromBufferAttribute(position, i)
      const x = Math.abs(v.x)
      const wt = side(x)
      const delta = halfSpan(v.z) - 3.04
      const inset = wallInset(v.z)
      const slope = v.z < fit.outerBend ? fit.outerSplay : 0
      const ay = v.y <= .26 ? 1 : v.y <= 3.126
        ? (fit.neck - .26) / (3.126 - .26)
        : (fit.lintel - fit.neck) / (4.047 - 3.126)
      const offset = (v.y <= .26 ? 0 : v.y <= 3.126
        ? (ay-1) * (v.y-.26) : fit.neck - 3.126 + (ay-1) * (v.y - 3.126))
      const dw = x > 3.29 && x < 8.56 ? -1 / (8.56 - 3.29) : 0
      const s = Math.sign(v.x)
      // Use the same crossfall along the bearing beam and every tile.
      mat.set(1+dw*(delta+inset),0,s*(wt*fit.splay+(1-wt)*slope), s*dw*offset,1+wt*(ay-1),0, 0,0,1)
      n.fromBufferAttribute(normal,i).applyMatrix3(mat.invert().transpose()).normalize()
      position.setXYZ(i, v.x+s*(delta*wt-inset*(1-wt)), v.y+offset*wt, v.z)
      normal.setXYZ(i,n.x,n.y,n.z)
    }
    g.applyMatrix4(inverse)
  }
}
