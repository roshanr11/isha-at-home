import * as T from 'three'

/**
 * Low-end drag path for a fixed optical centre. Render a wider perspective
 * once, then map rays from the live camera into that view. This reprojection
 * only applies to rotations and zooms, never to a translating camera.
 *
 * Call only for a single moving view. Include the lighting, era, toggles
 * and layer visibility in the key. Leave all settled and wipe passes on
 * the ordinary scene renderer. clear() drops the cache between gestures.
 */
export function rotationPreview(renderer: T.WebGLRenderer) {
  // Preserve alpha-to-coverage on the trees. These materials need an MSAA
  // target or transparent portions of the crowns become solid rectangles.
  const samples = Math.min(4, renderer.capabilities.maxSamples)
  const supported = samples > 1 && renderer.extensions.has('EXT_color_buffer_float')
  const target = new T.WebGLRenderTarget(1, 1, {
    type: T.HalfFloatType,
    samples,
    minFilter: T.LinearFilter,
    magFilter: T.LinearFilter,
  })
  const screen = new T.Scene()
  const ortho = new T.OrthographicCamera(-1, 1, 1, -1, 0, 2)
  const transform = new T.Matrix4()
  const sourceProjection = new T.Matrix4()
  const rotation = new T.Matrix4()
  const material = new T.ShaderMaterial({
    uniforms: { image: { value: target.texture }, transform: { value: transform } },
    depthTest: false,
    depthWrite: false,
    vertexShader: /* glsl */ `
      uniform mat4 transform;
      varying vec3 projected;
      void main() {
        gl_Position = vec4(position.xy, 0., 1.);
        vec4 p = transform * vec4(position.xy, -1., 1.);
        projected = p.xyw;
      }
    `,
    fragmentShader: /* glsl */ `
      uniform sampler2D image;
      varying vec3 projected;
      void main() {
        gl_FragColor = texture2D(image, projected.xy / projected.z * .5 + .5);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
  screen.add(new T.Mesh(new T.PlaneGeometry(2, 2), material))
  const eye = new T.Vector3()
  const size = new T.Vector2()
  const corner = new T.Vector4()
  const wide = new T.PerspectiveCamera()
  let layer: string | undefined
  let previous = false
  function clear(camera?: T.PerspectiveCamera) {
    layer = undefined
    previous = !!camera
    if (camera) eye.copy(camera.position)
  }
  function project(camera: T.PerspectiveCamera) {
    rotation.makeRotationFromQuaternion(camera.quaternion)
    transform.copy(sourceProjection).multiply(rotation).multiply(camera.projectionMatrixInverse)
  }
  function covers(camera: T.PerspectiveCamera) {
    project(camera)
    for (const x of [-1, 1])
      for (const y of [-1, 1]) {
        corner.set(x, y, -1, 1).applyMatrix4(transform)
        if (corner.w <= 0 || Math.max(Math.abs(corner.x), Math.abs(corner.y)) > 0.992 * corner.w)
          return false
      }
    return true
  }
  function draw(scene: T.Scene, camera: T.PerspectiveCamera, key: string) {
    const translated = previous && !eye.equals(camera.position)
    previous = true
    eye.copy(camera.position)
    if (!supported || renderer.getScissorTest() || renderer.getRenderTarget()) {
      layer = undefined
      renderer.render(scene, camera)
      return
    }
    renderer.getDrawingBufferSize(size)
    let calls = 0,
      triangles = 0
    if (translated || key !== layer || target.width !== size.x || target.height !== size.y || !covers(camera)) {
      wide.copy(camera, false)
      // A moving eye always gets new geometry at the actual frustum.
      // Keep the same linear target and display transform so walking
      // does not compile a separate tone-mapped shader for every batch.
      if (!translated) wide.zoom /= 1.56
      wide.updateProjectionMatrix()
      wide.updateMatrixWorld()
      rotation.makeRotationFromQuaternion(wide.quaternion).transpose()
      sourceProjection.copy(wide.projectionMatrix).multiply(rotation)
      project(camera)
      target.setSize(size.x, size.y)
      renderer.setRenderTarget(target)
      try {
        renderer.render(scene, wide)
        calls = renderer.info.render.calls
        triangles = renderer.info.render.triangles
        layer = translated ? undefined : key
      } finally {
        renderer.setRenderTarget(null)
      }
    }
    renderer.render(screen, ortho)
    renderer.info.render.calls += calls
    renderer.info.render.triangles += triangles
  }
  return Object.assign(draw, { clear })
}
