import * as T from 'three'

export const specular = { value: null as T.Texture | null }
export const viewSize = { value: new T.Vector2() }
export const strength = { value: 0 }

// The walking camera is upright (YXZ yaw, pitch, no roll). Negating the pitch
// about the horizontal paving plane mirrors its vertical screen coordinate.
// Keep the floor and context renderers off layer 3 to prevent recursion.
export function reflection(
  renderer: T.WebGLRenderer,
  scene: T.Scene,
  building: T.Group,
  cam: T.PerspectiveCamera,
) {
  const image = new T.WebGLRenderTarget(384, 240, {
    minFilter: T.LinearMipmapLinearFilter,
    generateMipmaps: true,
    type: renderer.extensions.has('EXT_color_buffer_float') ? T.HalfFloatType : T.UnsignedByteType,
  })
  const eye = new T.PerspectiveCamera()
  eye.layers.set(3)
  scene.traverse((o) => {
    if (o instanceof T.Light) o.layers.enable(3)
  })
  building.traverse((o) => {
    if (!(o instanceof T.Mesh)) return
    const g = o.geometry
    if (!g.boundingBox) g.computeBoundingBox()
    if (g.boundingBox!.max.y > 0.29) o.layers.enable(3)
  })
  return function update(visible: boolean, wet: boolean) {
    specular.value = null
    strength.value = 0
    if (!visible || cam.position.y <= 0.04) return { calls: 0, triangles: 0 }
    eye.position.copy(cam.position)
    eye.position.y = 0.04 - cam.position.y
    eye.rotation.set(-cam.rotation.x, cam.rotation.y, 0, 'YXZ')
    eye.projectionMatrix.copy(cam.projectionMatrix)
    eye.projectionMatrixInverse.copy(cam.projectionMatrixInverse)
    renderer.getDrawingBufferSize(viewSize.value)
    const shadows = renderer.shadowMap.enabled
    const target = renderer.getRenderTarget()
    // The real camera drives the shadow map. Defer its refresh until the main
    // draw, and avoid reading a previous era's shadow map in the reflection.
    renderer.shadowMap.enabled = false
    renderer.setRenderTarget(image)
    renderer.render(scene, eye)
    const count = { calls: renderer.info.render.calls, triangles: renderer.info.render.triangles }
    renderer.setRenderTarget(target)
    renderer.shadowMap.enabled = shadows
    specular.value = image.texture
    strength.value = wet ? 0.49 : 0.232
    return count
  }
}
