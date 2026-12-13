/** Single planar reflection for both OSM polygons. Project metadata and limits
 * are in research/pond.md. In pond coordinates +x is approximately north.
 */
import * as T from 'three'
import { Reflector } from 'three/addons/objects/Reflector.js'
import { PI, random } from './forms'

export const waterline = 0.09

// One RG mask for all contacts. R measures plan distance to the nearest bank,
// capped at 4 m. G darkens the surface directly around each floating leaf.
// This is a lighting aid. No water depth or bed topography has been measured.
function contacts(rings: number[][][], pads: number[][]) {
  const w = 640,
    h = 512,
    pixels = new Uint8Array(w * h * 2).fill(255)
  const u = (x: number) => (x + 40) * 8 - 0.5
  const v = (z: number) => (z + 32) * 8 - 0.5
  for (const ring of rings)
    for (let i = 1; i < ring.length; ++i) {
      const ax = u(ring[i - 1][0]),
        az = v(ring[i - 1][1])
      const bx = u(ring[i][0]),
        bz = v(ring[i][1])
      const dx = bx - ax,
        dz = bz - az,
        lengthSq = dx * dx + dz * dz
      const top = Math.max(0, Math.floor(Math.min(az, bz) - 32))
      const left = Math.max(0, Math.floor(Math.min(ax, bx) - 32))
      const right = Math.min(w - 1, Math.ceil(Math.max(ax, bx) + 32))
      const bottom = Math.min(h - 1, Math.ceil(Math.max(az, bz) + 32))
      for (let y = top; y <= bottom; y++)
        for (let x = left; x <= right; x++) {
          const f = Math.max(0, Math.min(1, ((x - ax) * dx + (y - az) * dz) / lengthSq))
          const xx = x - ax - dx * f,
            zz = y - az - dz * f,
            idx = 2 * (y * w + x)
          pixels[idx] = Math.min(pixels[idx], Math.sqrt(xx * xx + zz * zz) * 8)
        }
    }
  for (const [a, b, r] of pads) {
    const cx = u(a),
      cy = v(b),
      size = r * 8 + 0.9,
      d = Math.ceil(size * 1.5)
    for (let y = Math.floor(cy) - d; y <= cy + d; y++)
      for (let x = Math.floor(cx) - d; x <= cx + d; x++) {
        const idx = 2 * (y * w + x) + 1
        const q = ((x - cx) ** 2 + (y - cy) ** 2) / (size * size)
        pixels[idx] = Math.min(pixels[idx], Math.max(0, (q - 0.45) * 240))
      }
  }
  const tex = new T.DataTexture(pixels, w, h, T.RGFormat)
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.generateMipmaps = true
  tex.needsUpdate = true
  return tex
}

// Sample the derivatives of a periodic height field. Use integer wave counts
// and independent phases so the tile joins continuously without a grid seam.
let cachedWaves: T.DataTexture | undefined
export function ripples() {
  if (cachedWaves) return cachedWaves
  const side = 192,
    buffer = new Uint8Array(side * side * 4),
    rng = random(4917)
  const slopes = new Float32Array(side * side * 2)
  for (let j = 0; j < 24; j++) {
    const kx = 1 + Math.floor(rng() * 15),
      kz = (3 + Math.floor(rng() * 19)) * (rng() < 0.5 ? 1 : -1)
    const phi = rng() * 2 * PI,
      amp = (0.53 + rng()) / Math.hypot(kx, kz)
    for (let y = 0; y < side; y++)
      for (let x = 0; x < side; x++) {
        const p = amp * Math.cos((2 * PI * (x * kx + y * kz)) / side + phi),
          i = 2 * (x + side * y)
        slopes[i] += kx * p
        slopes[i + 1] += kz * p
      }
  }
  for (let i = 0; i < side * side; i++) {
    buffer[4 * i] = T.MathUtils.clamp(127.5 + slopes[2 * i] * 13, 0, 255)
    buffer[4 * i + 1] = T.MathUtils.clamp(127.5 + slopes[2 * i + 1] * 13, 0, 255)
    const a = (i % side) * ((2 * PI) / side),
      b = Math.floor(i / side) * ((2 * PI) / side)
    buffer[4 * i + 2] =
      128 +
      43 * Math.sin(a + 2 * b + Math.sin(3 * a - b)) +
      37 * Math.cos(3 * b - 2 * a + 0.8 * Math.sin(b)) +
      27 * Math.sin(4 * a + 5 * b)
    buffer[4 * i + 3] = 255
  }
  const tex = new T.DataTexture(buffer, side, side)
  tex.magFilter = T.LinearFilter
  tex.minFilter = T.LinearMipmapLinearFilter
  tex.wrapS = tex.wrapT = T.RepeatWrapping
  tex.generateMipmaps = true
  tex.needsUpdate = true
  cachedWaves = tex
  return tex
}

const vertexShader = `
  #include <common>
  #include <shadowmap_pars_vertex>
  uniform mat4 textureMatrix;
  varying vec4 projected;
  varying vec3 point;
  varying vec2 local;
  varying float weight;
  void main() {
    vec4 worldPosition = modelMatrix*vec4(position,1.);
    vec4 mvPosition = viewMatrix*worldPosition;
    point=worldPosition.xyz;
    local=vec2(position.x,-position.y);
    projected=textureMatrix*vec4(position,1.);
    weight=1.-smoothstep(47.,63.,distance(cameraPosition,modelMatrix[3].xyz));
    gl_Position=projectionMatrix*mvPosition;
    #include <beginnormal_vertex>
    #include <defaultnormal_vertex>
    #include <shadowmap_vertex>
  }`

const fragmentShader = `
  #include <common>
  #include <packing>
  #include <bsdfs>
  #include <lights_pars_begin>
  #include <shadowmap_pars_fragment>
  #include <shadowmask_pars_fragment>
  uniform sampler2D tDiffuse;
  uniform sampler2D ripples;
  uniform sampler2D edge;
  varying vec4 projected;
  varying vec3 point;
  varying vec2 local;
  varying float weight;
  void main() {
    vec3 eye=normalize(cameraPosition-point);
    vec2 mask=texture2D(edge,local/vec2(80.,64.)+.5).rg;
    float bank=smoothstep(.018,.255,mask.r);
    float contact=(.63+.37*bank)*(.76+.24*mask.g);
    vec3 broad = texture2D(ripples,point.xz*.037).rgb;
    vec3 fine = texture2D(ripples,point.xz*.194 + broad.xy*.051).rgb;
    vec2 shortSlope=texture2D(ripples,mat2(.344,-.295,.295,.344)*point.xz).rg-.5;
    vec2 slope = .035*(broad.xy-.5) + .084*(fine.xy-.5) + .058*shortSlope;
    slope *= (.68+.69*broad.b)*contact;
    vec3 n = normalize(vec3(slope.x,1.,slope.y));
    float cosTheta = clamp(dot(n,eye),0.,1.);
    // Schlick approximation, air to water (n approximately 1.333).
    float F = .02037 + .97963*pow(1.-cosTheta,5.);
    vec3 hemi=vec3(.2);
    #if NUM_HEMI_LIGHTS > 0
      hemi=hemisphereLights[0].skyColor;
    #endif
    vec3 incident=vec3(0.), specular=vec3(0.);
    #if NUM_DIR_LIGHTS > 0
      vec3 L=directionalLights[0].direction;
      vec3 light=directionalLights[0].color*getShadowMask();
      vec3 surfaceNormal=mat3(viewMatrix)*n;
      incident = light*max(0.,dot(surfaceNormal,L));
      float alignment=max(0.,dot(L,mat3(viewMatrix)*reflect(-eye,n)));
      specular=light*(.08*pow(alignment,53.)+.71*pow(alignment,890.));
    #endif
    // Warm silt colour near the edge, quieter olive scattering further out.
    vec3 base=mix(vec3(.123,.107,.056),vec3(.053,.064,.047),clamp(mask.r*.82+.33*broad.b,0.,1.));
    vec3 body=base*(.72+.38*broad.b+.13*fine.b)*(.19*hemi+.28*incident);
    vec3 reflected=hemi*vec3(.232,.264,.314);
    #ifndef DISTANT
      vec2 uv=projected.xy/projected.w;
      // Project the wrinkle-induced angular change into mirrored screen axes.
      vec3 delta=reflect(-eye,n)-reflect(-eye,vec3(0.,1.,0.));
      vec3 rotated=mat3(viewMatrix)*(delta*vec3(1.,-1.,1.));
      vec2 bend=vec2(-rotated.x,rotated.y)+(2.*uv-1.)*rotated.z;
      float openWater=(.22+.78*bank)*(.31+.69*mask.g);
      vec2 offset=bend*vec2(.23,.51)*openWater;
      vec2 ends=smoothstep(vec2(0.),vec2(.027),min(uv,1.-uv));
      uv += offset*min(ends.x,ends.y);
      reflected=mix(reflected,texture2D(tDiffuse,clamp(uv,.001,.999)).rgb,weight);
    #endif
    gl_FragColor = vec4(mix(body,reflected+specular,F)*contact,1.);
    #include <tonemapping_fragment>
    #include <colorspace_fragment>
  }`

export function pondWater(rings: number[][][], pads: number[][]) {
  const outlines = rings.map((ring) => new T.Shape(ring.map(([x, z]) => new T.Vector2(x, -z))))
  const geometry = new T.ShapeGeometry(outlines)
  const uniforms = {
    ...T.UniformsUtils.clone(T.UniformsLib.lights),
    color: { value: null },
    tDiffuse: { value: null },
    textureMatrix: { value: new T.Matrix4() },
    ripples: { value: ripples() },
    edge: { value: contacts(rings, pads) },
  }
  const mirror = new Reflector(geometry, {
    textureWidth: 512,
    textureHeight: 288,
    multisample: 0,
    clipBias: 0.00024,
    shader: { name: 'Lotus pond', uniforms, vertexShader, fragmentShader },
  })
  mirror.getRenderTarget().texture.type = T.UnsignedByteType
  const mat = mirror.material as T.ShaderMaterial
  mat.lights = true
  mirror.receiveShadow = true
  const distant = new T.ShaderMaterial({
    name: 'Distant pond',
    lights: true,
    uniforms,
    vertexShader,
    fragmentShader,
    defines: { DISTANT: 1 },
  })
  // UniformsUtils clones textures for Reflector. Both variants can instead
  // share one copy of the static masks and the ripple spectrum.
  mat.uniforms.ripples = uniforms.ripples
  mat.uniforms.edge = uniforms.edge
  const plain = new T.Mesh(geometry, distant)
  plain.receiveShadow = true
  const level = new T.LOD()
  // Keep the mirror one level BELOW the LOD switch. The reflected camera
  // triggers a nested LOD update. Directly attaching the Reflector would
  // re-enable it during its own draw and sample the active framebuffer.
  level.addLevel(new T.Group().add(mirror), 0).addLevel(plain, 69, 0.075)
  level.position.y = waterline
  level.rotation.x = -PI / 2
  return level
}
