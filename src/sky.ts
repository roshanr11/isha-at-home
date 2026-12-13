import * as T from 'three'
import { V, PI } from './forms'
import { daylight } from './daylight'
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
 float hash(vec2 p){vec3 p3=fract(vec3(p.xyx)*.1031);p3+=dot(p3,p3.yzx+33.33);return fract((p3.x+p3.y)*p3.z);}
 float n(vec2 p){vec2 a=floor(p),u=fract(p);u=u*u*(3.-2.*u);return mix(mix(hash(a),hash(a+vec2(1,0)),u.x),mix(hash(a+vec2(0,1)),hash(a+vec2(1)),u.x),u.y);}
 void main(){vec3 d=normalize(dir);float h=max(0.,d.y),v=max(0.,dot(d,light));
 vec2 p=d.xz/(.03+h)*1.8;
 float f=.5*n(p)+.25*n(p*2.3)+.15*n(p*4.8)+.07*n(p*11.)+.03*n(p*26.);
 vec3 c=mix(rim,zenith,1.-exp(-h*3.6));c=mix(c,rim*1.18,smoothstep(.43,.75,f)*smoothstep(.02,.3,h)*.86);
 gl_FragColor=vec4(c+warm*(pow(v,9.)*.38+pow(v,270.)*.84+pow(v,12000.)*3.),1.);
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
  return (hour: number, focus: T.Vector3, mist = false, wet = false, month = 12) => {
    // Representative fifteenth of the selected month. Longitude is east of Greenwich.
    // Fixed on both sides of a comparison. 82.5° E is the standard meridian for IST.
    const doy = 1 + (Date.UTC(2026, month - 1, 15) - Date.UTC(2026, 0, 1)) / 86400000
    const b = (2 * PI * (doy - 81)) / 365
    const equation = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)
    const solar = hour + (4 * (76.735 - 82.5) + equation) / 60
    const lat = (10.978 * PI) / 180,
      dec = ((23.44 * PI) / 180) * Math.sin(b),
      a = ((solar - 12) * PI) / 12
    const dir = new V(
      -Math.cos(dec) * Math.sin(a),
      Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(a),
      Math.sin(lat) * Math.cos(dec) * Math.cos(a) - Math.cos(lat) * Math.sin(dec),
    )
    const night = dir.y < -0.09
    if (night) dir.multiplyScalar(-1)
    // Draw a daytime sky at far depth after opaque geometry, before transparent
    // leaves and reflections. The sky march never runs behind a solid roof.
    sky.material = night ? moonlight : (daytime ??= daylight(uniforms.light, overcast))
    sky.renderOrder = night ? -100 : 950
    overcast.value = wet ? 1 : mist ? 0.37 : 0
    const high = T.MathUtils.clamp(dir.y * 1.6, 0, 1)
    uniforms.rim.value.set(night ? 0x19131d : 0xffdfbc).lerp(new T.Color(0xdbe8e8), night ? 0 : high * 0.85)
    if (wet && !night) uniforms.rim.value.set(0xacaead)
    uniforms.zenith.value.set(night ? 0x07050c : wet ? 0x7c8c91 : 0x4e8dc2)
    uniforms.warm.value.set(night ? 0x030201 : wet ? 0x3c3935 : 0xffcb86)
    uniforms.light.value.copy(dir)
    scene.fog!.color.copy(uniforms.rim.value)
    ;(scene.fog as T.FogExp2).density = mist ? 0.0018 : wet ? 0.00115 : 0.00024
    hemi.intensity = night ? 0.82 : 1.22 + high * 0.54
    hemi.color.set(night ? 0x91b3e6 : 0xfff8ee)
    sun.intensity = night ? 0.47 : wet ? 0.55 : 1.37 + high * 1.7
    sun.color.set(night ? 0xc1d8ff : 0xff9d54).lerp(new T.Color(0xfff1dd), night ? 0 : high)
    sun.position.copy(focus).addScaledVector(dir, 105)
    sun.target.position.copy(focus)
  }
}
