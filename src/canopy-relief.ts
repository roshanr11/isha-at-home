import * as THREE from 'three'

// A repeating 372-metre patch of illustrative broadleaf canopy. Heights
// modulate absorption and self-shadow only. The measured ridge is never moved.
export function canopyRelief() {
  const n = 512
  const surface = new Float32Array(n * n)
  const tint = new Float32Array(n * n)
  const out = new Uint8ClampedArray(n * n * 4)
  let state = 53831
  function sample() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  const index = (x: number, y: number) => (y & 511) * n + (x & 511)
  function crown(x: number, z: number, radius: number, peak: number, hue: number) {
    const radiusZ = radius * (0.66 + sample() * 0.55)
    const rise = radius * 0.92
    for (let v = Math.ceil(z - radiusZ); v <= z + radiusZ; v++)
      for (let u = Math.ceil(x - radius); u <= x + radius; u++) {
        const d = ((u - x) / radius) ** 2 + ((v - z) / radiusZ) ** 2
        if (d >= 1) continue
        const i = index(u, v)
        const h = peak - rise * (1 - Math.sqrt(1 - d)) + sample() * 1.5
        if (h > surface[i]) {
          surface[i] = h
          tint[i] = hue
        }
      }
  }
  // A main crown and a handful of outward branches with uneven terminal sprays.
  for (let t = 0; t < 2380; t++) {
    const x = sample() * n,
      z = sample() * n
    const radius = 3.8 + sample() * 8.5,
      top = 4 + radius * 0.56 + sample() * 6
    const hue = sample()
    crown(x, z, radius * 0.79, top, hue)
    const phase = sample() * Math.PI * 2
    for (let b = 0; b < 8; b++) {
      const r = radius * (0.23 + sample() * 0.57)
      const angle = phase + b * 2.4 + sample() * 0.7
      crown(
        x + r * Math.cos(angle),
        z + r * Math.sin(angle),
        radius * (0.23 + sample() * 0.25),
        top + sample() * 3.5 - r * 0.43,
        hue * 0.74 + sample() * 0.26,
      )
    }
  }
  // Lower branches and understory can show through gaps in the overstory.
  // Without them a fifth of the map has exactly zero height, making dark
  // holes in the distance and clipping the slope at their edges.
  for (let t = 0; t < 3700; t++)
    crown(sample()*n,sample()*n,2.3+sample()*5.6,5.8+sample()*4.9,.1+sample()*.68)
  for (let z = 0; z < n; z++)
    for (let x = 0; x < n; x++) {
      const i = index(x, z)
      const dx = surface[index(x + 1, z)] - surface[index(x - 1, z)]
      const dz = surface[index(x, z + 1)] - surface[index(x, z - 1)]
      const radial =
        surface[index(x + 5, z)] +
        surface[index(x - 5, z)] +
        surface[index(x, z + 5)] +
        surface[index(x, z - 5)]
      const isolation = surface[i] - radial / 4
      out[i * 4] = surface[i] * 10.7
      out[i * 4 + 1] = 128 - dx * 26
      out[i * 4 + 2] = 128 - dz * 26
      out[i * 4 + 3] = (tint[i] * 0.52 + 0.11 + sample() * 0.23 + isolation * 0.044) * 255
    }
  const texture = new THREE.DataTexture(new Uint8Array(out.buffer), n, n)
  texture.wrapS = texture.wrapT = THREE.RepeatWrapping
  texture.magFilter = THREE.LinearFilter
  texture.minFilter = THREE.LinearMipmapLinearFilter
  texture.generateMipmaps = true
  texture.anisotropy = 4
  texture.needsUpdate = true
  return texture
}

// Coordinates are in metres. Offset the two scales with broad patches of
// irregular growth to break up repetition. Sample the canopy again towards
// the sun to estimate intercepted direct light and contact shade.
export const woodland = /* glsl */ `
  vec3 sunlight = vec3(0., 1., 0.);
  #if NUM_DIR_LIGHTS > 0
    sunlight = normalize((vec4(directionalLights[0].direction, 0.) * viewMatrix).xyz);
  #endif
  vec2 p = vMapUv;
  vec4 groves = texture2D(map, mat2(.132, -.106, .106, .132) * p);
  vec2 groveOffset = (groves.ra - .5) * .019;
  vec2 crownUv = p + groveOffset;
  vec4 crown = texture2D(map, crownUv);
  vec3 ray = -(vec4(vViewPosition, 0.) * viewMatrix).xyz;
  vec3 point = cameraPosition + ray;
  // Elevations on two axes carry crown detail where the horizontal layer
  // is strongly foreshortened. Weighting uses a fixed world origin, so
  // flying past the crown leaves the pattern attached to the measured slope.
  float r = max(length(point.xz),1.);
  float east = smoothstep(.29,.86,abs(point.x)/r);
  float v = point.y + .14*r;
  vec4 west = texture2D(map, vec2(point.z,v) / 294. + groveOffset);
  vec4 north = texture2D(map, vec2(point.x,v) / 282. + groveOffset);
  vec4 side = mix(north,west,east);
  vec4 branch = texture2D(map, (vec2(.76*point.z-.65*point.x,v) / 119.) - groveOffset);
  vec3 hillside = normalize((vec4(vNormal, 0.) * viewMatrix).xyz);
  float oblique = 1. - smoothstep(.03,.67,abs(dot(hillside,normalize(point))));
  float sunward = texture2D(map, crownUv + sunlight.xz * (5.4 / 372.)).r;
  float shade = smoothstep(-.06, .24, sunward - crown.r - sunlight.y * .16);
  // The most exposed trees receive the full sun. Dark folds and short
  // sprays stay blue-green in reflected skylight.
  float layers = dot(crown.ra - .5, vec2(.82,1.03))*(1.-.60*oblique)
               + dot(branch.ra - .5, vec2(.52,1.25))
               + dot(groves.ra - .5, vec2(1.47,1.54))
               + dot(side.ra - .5, vec2(.99,1.78)) * (1. + .64*oblique);
  // Flat valley floors have a mix of cover. Preserve measured geology
  // and let fine crown detail fall away with real optical distance.
  float cover = max(smoothstep(.005,.052,1.-hillside.y),smoothstep(0.,61.,point.y));
  float detail = mix(.19,1.,cover) * (1. - .38*smoothstep(2220.,5100.,length(ray)));
  float brightness = clamp(.724 + (.082+.45*detail)*layers, .17, 1.82);
  float flush = smoothstep(.18,.88,.28*crown.a+.54*side.a+.18*groves.a);
  vec3 leaves = mix(vec3(.38,.82,1.18),vec3(1.41,1.07,.48),flush);
  leaves = mix(vec3(.85,.87,.91),leaves,detail);
  leaves.b *= (.53 + .75*side.r + .82*(groves.a-.5)*detail) * mix(.91,1.11,smoothstep(80.,290.,point.y));
  shade *= detail;
  vec3 slopeNormal = vec3(crown.g, .5, crown.b)-.5;
  vec3 sprayNormal = mix(vec3(north.g,north.b,.5),vec3(.5,west.b,west.g),east)-.5;
  vec3 crownTilt = (slopeNormal*(1.91-1.10*oblique) + sprayNormal * (1.76+.62*oblique))*detail;
  vec3 reflectedSky = mix(vec3(1.),vec3(.98,1.23,1.31),oblique);
  diffuseColor.rgb *= brightness * leaves * reflectedSky;
`

// Approximate the integrated optical distance through two altitude-dependent
// layers. Unlike view-space z, the ray length stays constant when turning.
export const valleyAir = /* glsl */ `
  #if defined(USE_FOG) && defined(FOG_EXP2)
    float dist = length(ray);
    float weather = smoothstep(.0003,.00115,fogDensity);
    float nocturnal = 1. - smoothstep(.011,.092,fogColor.r);
    vec3 nightValue = vec3(0.);
    if (nocturnal > 0.) {
      float optical = fogDensity * vFogDepth;
      nightValue = outgoingLight * .18;
      float strength = 1. - exp(-.92 * optical - .14 * optical * optical);
      nightValue = mix(nightValue, fogColor * mix(vec3(.57,.77,1.03), vec3(1.), weather), strength);
    }
    if(nocturnal<1.) {
      float h0 = max(cameraPosition.y,0.);
      float dh = max(cameraPosition.y + ray.y, 0.) - h0;
      float bank = smoothstep(.00116, .0018, fogDensity);
      float height = mix(1220., mix(372., 74., bank), weather);
      float slope = dh / height;
      float air = exp(-h0 / height) * (abs(slope)<.002 ? 1. - .5*slope : (1. - exp(-slope))/slope);
      float photons = max(0.,dot(ray / dist, sunlight));
      float glare = pow(photons, 10.);
      float wetDensity = max(0., fogDensity - .00024);
      vec3 dust = vec3(.000023 + .000012 * glare + wetDensity * .84) * air + .000067 * weather;
      vec3 gas = vec3(.000007, .000016, .000036) * exp(-(h0 + .5 * dh) / 8000.);
      vec3 t = exp(-(dust + gas) * dist);
      vec3 haze = mix(vec3(.31,.46,.71) + vec3(.5,.43,.28) * glare, mix(fogColor, vec3(.72,.78,.86), .51 * bank), weather);
      haze *= mix(vec3(1.42,.91,.64),vec3(1.),max(weather, smoothstep(.0,.44,sunlight.y)));
      // The far ridge sits beyond the valley. Suppress unresolved foliage
      // contrast there and lift the shadowed foot in the early morning.
      float ridge = smoothstep(1900., 7000., dist);
      float morning = 1. - smoothstep(.16, .63, sunlight.y);
      float floorHaze = (1.-smoothstep(12., 166., h0+dh))
                        * smoothstep(270., 805., dist) * (.35+.65*morning);
      // Coarse cloud shadow from the same field as the sky. The second
      // sample that textures sunlit cloud edges is unnecessary down here.
      float toLayer = (1550. - point.y) / max(.16, sunlight.y);
      vec3 samplePoint = (point + toLayer * sunlight) / 6900.;
      float canopy = textureLod(cloudVolume, samplePoint, 0.).r;
      float cloud = smoothstep(.42,.68,canopy);
      float mask = smoothstep(.12,.43,sunlight.y) * smoothstep(0.,250.,toLayer);
      vec3 sunlightTint = mix(vec3(1.16,1.13,1.08),vec3(.72,.84,.94),cloud);
      outgoingLight *= mix(vec3(1.), sunlightTint, mask*(1.-weather)) * (1. - ridge * .66);
      haze *= mix(vec3(1.), vec3(.75, 1., 1.18), ridge * (1. - weather));
      // Twilight retains the distance ordering of the ridges. A cool,
      // increasingly dark sky reflects off the aerosol layer after sunset.
      float dusk = 1. - smoothstep(.164,.398,fogColor.r);
      haze = mix(haze, fogColor * mix(vec3(.27,.44,.72),vec3(1.),weather), dusk);
      outgoingLight *= 1. - .43*dusk;
      outgoingLight = outgoingLight * t + haze * (1. - t);
      outgoingLight += vec3(.018,.024,.024) * floorHaze * (1. - weather) * (1.-.88*dusk);
      float lowMist = 1. - smoothstep(0., 118., point.y);
      outgoingLight = mix(outgoingLight, fogColor, lowMist * bank * smoothstep(200., 950., dist) * .82);
    }
    if(nocturnal>0.) outgoingLight=mix(outgoingLight,nightValue,nocturnal);
  #endif
`

// A 30 m DSM describes the top of a wooded slope but misses the outline of
// the individual crowns. Find near ridgelines where adjacent facets alternate
// facing at one or more points in the campus. Interpolate a low forest fringe
// along these shared edges, never across a valley or a gap in the DSM.
export function crestFringe(surface: THREE.BufferGeometry) {
  const p = surface.getAttribute('position'),
    indices = surface.index!.array
  const n = surface.getAttribute('normal'),
    color = surface.getAttribute('color'),
    uv = surface.getAttribute('uv')
  const a = new THREE.Vector3(),
    b = a.clone(),
    c = a.clone(),
    slope = a.clone()
  const faces = new Map<number, number>()
  const position: number[] = [],
    tint: number[] = [],
    normal: number[] = [],
    texture: number[] = [],
    facets: number[] = []
  const samples = [
    [0, 2, 0],
    [160, 10, -12],
    [585, 2, 645],
    [220, 90, 150],
    [90, 2, -420],
  ]
  // Coarsely reject low, hidden ridges. This affects illustrative crown
  // detail only, never the triangulated terrain or its calculated horizon.
  const skyline = new Float32Array(360)
  function bin(x: number, z: number) {
    return Math.floor(180 + (Math.atan2(z, x - 120) * 180) / Math.PI) % 360
  }
  for (let i = 0; i < p.count; i++) {
    const x = p.getX(i),
      z = p.getZ(i),
      j = bin(x, z)
    skyline[j] = Math.max(skyline[j], p.getY(i) / Math.max(1, Math.hypot(x - 120, z)))
  }
  let state = 19381
  function sample() {
    state = (Math.imul(state, 1664525) + 1013904223) >>> 0
    return state / 4294967296
  }
  function clumps(v: number, w: number) {
    a.fromBufferAttribute(p, v)
    b.fromBufferAttribute(p, w)
    const dist = Math.hypot(a.x, a.z)
    const elevation = a.y / Math.max(1, Math.hypot(a.x - 120, a.z))
    if (elevation < skyline[bin(a.x, a.z)] - 0.011) return
    const steps = Math.ceil(a.distanceTo(b) / 2.8)
    const orientation = a.x * b.z - a.z * b.x
    const angle = sample() * Math.PI * 2
    let height = 0
    for (let j = 0; j <= steps; j++) {
      const t = j / steps
      const mix = (x: number, y: number) => x + t * (y - x)
      c.lerpVectors(a, b, t)
      const length = t * steps * 2.8
      const rise =
        0.43 +
        0.15 * Math.sin(length * 0.29 + angle) +
        0.16 * Math.cos(length * 0.71 - angle) +
        0.27 * (sample() - 0.5)
      height = j > 0 && j < steps ? Math.min(5.7, dist * 0.0035) * Math.max(0, rise) : 0
      const base = position.length / 3
      const u = mix(uv.getX(v), uv.getX(w)),
        r = mix(uv.getY(v), uv.getY(w))
      for (const h of [-0.46, height]) {
        position.push(c.x, c.y + h, c.z)
        const shade = h > 0 ? 0.91 : 0.66
        tint.push(
          mix(color.getX(v), color.getX(w)) * shade,
          mix(color.getY(v), color.getY(w)) * shade,
          mix(color.getZ(v), color.getZ(w)) * shade,
        )
        normal.push(mix(n.getX(v), n.getX(w)), mix(n.getY(v), n.getY(w)), mix(n.getZ(v), n.getZ(w)))
        texture.push(u + (c.x * h) / (dist * 372), r + (c.z * h) / (dist * 372))
      }
      if (j > 0) {
        const i = base - 2
        if (orientation > 0) facets.push(i, i + 2, i + 1, i + 1, i + 2, i + 3)
        else facets.push(i, i + 1, i + 2, i + 1, i + 3, i + 2)
      }
    }
  }
  for (let i = 0; i < indices.length; i += 3) {
    a.fromBufferAttribute(p, indices[i])
    if (a.y < 153 || a.x * a.x + a.z * a.z > 3450 ** 2) continue
    b.fromBufferAttribute(p, indices[i + 1])
    c.fromBufferAttribute(p, indices[i + 2])
    slope.crossVectors(b.sub(a), c.sub(a))
    const offset = slope.dot(a)
    let mask = 0
    for (const [x, y, z] of samples)
      mask = mask * 2 + Number(x * slope.x + y * slope.y + z * slope.z > offset)
    for (let j = 0; j < 3; j++) {
      const v = indices[i + j],
        w = indices[i + ((j + 1) % 3)]
      const key = Math.min(v, w) * p.count + Math.max(v, w)
      const other = faces.get(key)
      if (other === undefined) faces.set(key, mask)
      else if (mask !== other) clumps(v, w)
    }
  }
  const result = new THREE.BufferGeometry()
  result.setAttribute('position', new THREE.Float32BufferAttribute(position, 3))
  result.setAttribute('color', new THREE.Float32BufferAttribute(tint, 3))
  result.setAttribute('normal', new THREE.Float32BufferAttribute(normal, 3))
  result.setAttribute('uv', new THREE.Float32BufferAttribute(texture, 2))
  result.setIndex(facets)
  return result
}
