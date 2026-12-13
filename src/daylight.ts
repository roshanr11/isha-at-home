import * as T from 'three'

// Periodic density field. Interpolate the tiny lattices on the CPU once,
// leaving just the sun-dependent lighting and slab integration to the GPU.
function cloudField() {
  const n = 64
  const values = new Float32Array(n ** 3)
  let state = 98537
  function random() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296 - 0.5
  }
  let weight = 0.65
  for (const k of [4, 8, 16, 32, 64]) {
    const grid = Float32Array.from({ length: k ** 3 }, random)
    const lo: number[] = [],
      hi: number[] = [],
      t: number[] = []
    for (let i = 0; i < n; i++) {
      const point = (i * k) / n
      const f = point % 1
      lo.push(Math.floor(point))
      hi.push((Math.floor(point) + 1) % k)
      t.push(f * f * (3 - 2 * f))
    }
    for (let z = 0; z < n; z++)
      for (let y = 0; y < n; y++) {
        const a = k * (lo[y] + k * lo[z]),
          b = k * (hi[y] + k * lo[z])
        const c = k * (lo[y] + k * hi[z]),
          d = k * (hi[y] + k * hi[z])
        const o = n * (y + n * z)
        for (let x = 0; x < n; x++) {
          const left = lo[x],
            right = hi[x]
          const v0 =
            (grid[a + left] * (1 - t[y]) + grid[b + left] * t[y]) * (1 - t[z]) +
            (grid[c + left] * (1 - t[y]) + grid[d + left] * t[y]) * t[z]
          const v1 =
            (grid[a + right] * (1 - t[y]) + grid[b + right] * t[y]) * (1 - t[z]) +
            (grid[c + right] * (1 - t[y]) + grid[d + right] * t[y]) * t[z]
          values[o + x] += (v0 * (1 - t[x]) + v1 * t[x]) * weight
        }
      }
    weight *= 0.64
  }
  const data = Uint8ClampedArray.from(values, (v) => 255 * (v + 0.5))
  const texture = new T.Data3DTexture(new Uint8Array(data.buffer), n, n, n)
  texture.format = T.RedFormat
  texture.minFilter = texture.magFilter = T.LinearFilter
  texture.wrapS = texture.wrapT = texture.wrapR = T.RepeatWrapping
  texture.needsUpdate = true
  return texture
}

let field: T.Data3DTexture | undefined

// The hill and sky shaders share one fixed, repeatable volume. The value
// does not change between historic layers or when replaying a given hour.
export function cloudVolume() {
  return (field ??= cloudField())
}

export function daylight(light: T.IUniform<T.Vector3>, wet: T.IUniform<number>) {
  return new T.ShaderMaterial({
    side: T.BackSide,
    depthWrite: false,
    uniforms: { light, wet, volume: { value: cloudVolume() } },
    vertexShader: /* glsl */ `
      varying vec3 direction;
      void main() {
        direction = position;
        vec4 clip = projectionMatrix * vec4(mat3(viewMatrix) * position, 1.);
        gl_Position = clip.xyww;
      }
    `,
    fragmentShader: /* glsl */ `
      varying vec3 direction;
      uniform vec3 light;
      uniform float wet;
      uniform highp sampler3D volume;

      // The normalized sun vector uses the same equinox, month and IST model
      // as the directional light. Henyey-Greenstein forward aerosol scattering.
      float phase(float mu, float g) {
        float den = 1. + g*g - 2.*g*mu;
        return (1.-g*g) / (den*sqrt(den));
      }
      vec3 background(vec3 dir, float mu, float h, vec3 sun) {
        float mass = inversesqrt(h*h + .0048);
        vec3 rayleigh = vec3(.039, .111, .282);
        vec3 scatter = 1. - exp(-rayleigh * mass);
        vec3 blue = scatter * (1.27 + .68 * mu*mu);
        vec3 rim = mix(vec3(1.68,.62,.31),vec3(.81,.96,1.12),smoothstep(-.08,.31,light.y));
        vec3 air = mix(blue, rim, exp(-h*7.6));
        air *= mix(vec3(.54,.45,.49),vec3(1.),smoothstep(-.09,.26,light.y));
        air += (.044*phase(mu,.76)+.012*phase(mu,.925)) * sun;
        air += (1. - smoothstep(.0038,.00525,length(dir-light))) * 22. * sun;
        return mix(air,vec3(.46,.51,.57), wet*.94);
      }

      // A few hundred metres of simulated rising cumulus, broad at the base.
      // A second, finer volume breaks up the coarser weather field at the edge.
      float density(vec3 point, float y) {
        float top = smoothstep(.27,1.,y);
        float base = 1.-smoothstep(-.02,.21,y);
        float a = textureLod(volume,point,0.).r;
        float b = textureLod(volume,point.zxy*3.7,0.).r;
        float amount = a + .304*b - .63 + .134*wet - .36*top - .29*base;
        return max(0.,amount);
      }

      void main() {
        vec3 dir = normalize(direction);
        float h = max(dir.y,0.);
        float mu = dot(light,dir);
        float sunHeight = max(0.,light.y);
        vec3 sun = exp(-vec3(.043,.104,.236) * inversesqrt(.014 + sunHeight * sunHeight));
        vec3 sky = background(dir,mu,h,sun);
        vec3 c = sky;
        if (h > .039) {
          const int STEPS = 15;
          const float layer = 700.;
          const float size = 6900.;
          vec3 start = cameraPosition + dir * (1340.-cameraPosition.y) / h;
          vec3 stepRay = dir * (layer / float(STEPS) / h);
          float dt = length(stepRay);
          float tr = 1.;
          vec3 scattered = vec3(0.);
          vec3 direct = sun * (1.-.89*wet) * (1.37 + .11 * phase(mu,.64));
          vec3 indirect = mix(vec3(.365,.456,.604),vec3(.38,.43,.49),wet);
          indirect *= mix(.49,1.,smoothstep(-.09,.29,light.y));
          // Stagger samples by a fraction of a cell. At the low view angles
          // just above the peaks, an unstaggered ray leaves horizontal combs.
          vec3 seed = fract(gl_FragCoord.xyx * .1031);
          seed += dot(seed, seed.yzx + 33.33);
          float jitter = .175 + .65 * fract((seed.x + seed.y) * seed.z);
          for(int i=0; i<STEPS; i++) {
            float f = float(i) + jitter;
            float y = f / float(STEPS);
            vec3 p = (start + stepRay*f) / size;
            float d = density(p,y);
            if(d > 0.) {
              float fine = textureLod(volume,p.yzx*17.4,0.).r - .5;
              d *= max(0.,1. + 1.32*fine);
              float above = smoothstep(.27,1.,y + light.y*(205./layer));
              float sampleSun = textureLod(volume,p + light*(205./size),0.).r;
              float cover = max(0.,sampleSun - .478 + .134*wet - .36*above);
              float lit = exp(-11.*cover - 3.47*d);
              vec3 color = indirect * (.73+.79*y) + direct * lit;
              float a = 1.-exp(-d * dt * .021);
              scattered += color * a * tr;
              tr *= 1.-a;
              if (tr < .012) break;
            }
          }
          float atmosphere = smoothstep(.039,.235,h) * (.91+.09*h);
          c = mix(sky,scattered+tr*sky,atmosphere);
        }
        gl_FragColor=vec4(c,1.);
        #include <tonemapping_fragment>
        #include <colorspace_fragment>
      }
    `,
  })
}
