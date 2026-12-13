import * as T from 'three'
import { V } from './forms'
import { solarDirection, valleySun } from './solar'
import { daylight, moonSky } from './daylight'
export function atmosphere(scene: T.Scene) {
  const hemi = new T.HemisphereLight(0xfff7ef, 0xbaa18e, 1.4),
    sun = new T.DirectionalLight(0xffebcb, 2.95)
  sun.castShadow = true
  sun.shadow.mapSize.setScalar(innerWidth < 700 ? 768 : 1536)
  Object.assign(sun.shadow.camera, { left: -37, right: 37, top: 37, bottom: -37, near: 3, far: 240 })
  sun.shadow.normalBias = 0.035
  sun.shadow.bias = -0.00017
  sun.shadow.radius = 2.3
  scene.add(sun, sun.target, hemi)
  scene.fog = new T.FogExp2(0xf3e4cf, 0.00024)
  const uniforms = {
    zenith: { value: new T.Color() },
    rim: { value: new T.Color() },
    light: { value: new V() },
    warm: { value: new T.Color() },
  }
  const sky = new T.Mesh(
    new T.SphereGeometry(15500, 36, 18),
    new T.ShaderMaterial({
      side: T.BackSide,
      depthWrite: false,
      uniforms,
      vertexShader: `varying vec3 dir;void main(){dir=position;gl_Position=projectionMatrix*viewMatrix*vec4(position+cameraPosition,1.);}`,
      fragmentShader: `varying vec3 dir; uniform vec3 zenith,rim,light,warm;
 ${moonSky}
 void main(){gl_FragColor=vec4(nightAir(normalize(dir),light,zenith,rim,warm),1.);
 #include <tonemapping_fragment>
 #include <colorspace_fragment>
 }`,
    }),
  )
  const moonlight = sky.material
  const overcast = { value: 0 }
  let daytime: T.ShaderMaterial | undefined
  sky.renderOrder = -100
  sky.frustumCulled = false
  scene.add(sky)

  const { smoothstep, clamp } = T.MathUtils
  return (hour: number, focus: T.Vector3, mist = false, wet = false, month = 12, solarDate?: string) => {
    const dir = solarDirection(hour, month, solarDate)
    const y = dir.y
    const night = y <= -0.208
    const twilight = 1 - smoothstep(y, -0.068, 0.148)
    const moon = 1 - smoothstep(y, -0.208, -0.105)
    // In civil twilight the real sun still lights upper air but its direct
    // beam has set in the valley. Hand off to the night key at zero flux.
    const beam = y < -0.105 ? dir.clone().negate() : dir
    // Draw the volumetric sky at far depth after opaque geometry. The
    // cloud integration is then skipped behind a solid roof or mountain.
    sky.material = night ? moonlight : (daytime ??= daylight(uniforms.light, overcast))
    sky.renderOrder = night ? -100 : 950
    overcast.value = wet ? 1 : mist ? 0.37 : 0
    const high = clamp(y * 1.6, 0, 1)
    uniforms.rim.value.set(0xffdfbc).lerp(new T.Color(0xdbe8e8), high * 0.85)
    if (wet) uniforms.rim.value.set(0xacaead)
    if (twilight > 0) {
      const duskRim = wet ? new T.Color(0.12, 0.129, 0.156) : new T.Color(0.227, 0.169, 0.189)
      const dim = 2 ** (Math.min(0, y + 0.068) * 24)
      uniforms.rim.value.lerp(duskRim.multiplyScalar(dim), twilight)
    }
    if (night) uniforms.rim.value.set(0x19131d)
    else if (moon > 0) uniforms.rim.value.lerp(new T.Color(0x19131d), moon)
    uniforms.zenith.value.set(0x07050c)
    uniforms.warm.value.set(0x030201)
    uniforms.light.value.copy(night ? beam : dir)
    scene.fog!.color.copy(uniforms.rim.value)
    ;(scene.fog as T.FogExp2).density = mist ? 0.0018 : wet ? 0.00115 : 0.00024
    hemi.intensity = night ? 0.82 : T.MathUtils.lerp(1.22 + high * 0.54, 0.82, twilight)
    hemi.color.set(0xfff8ee)
    if (night) hemi.color.set(0x91b3e6)
    else if (twilight > 0) hemi.color.lerp(new T.Color(0x91b3e6), twilight)
    sun.intensity = y < -0.105 ? 0.47 * moon : (wet ? 0.55 : 1.37 + high * 1.7) * valleySun(dir, focus)
    sun.color.set(y < -0.105 ? 0xc1d8ff : 0xff9d54).lerp(new T.Color(0xfff1dd), high)
    sun.position.copy(focus).addScaledVector(beam, 105)
    sun.target.position.copy(focus)
  }
}
