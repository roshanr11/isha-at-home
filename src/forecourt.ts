/**
 * Nandi court, present-day layer only. Local +Z points toward the dome.
 * The two pond photographs show white piers, a fine dark eave, stone
 * terraces and a recessed wall. Hidden areas are simplified exterior masses.
 * Assumed dimensions and camera comparison in research/forecourt.md.
 */
import * as T from 'three'
import { random, texture } from './forms'
import { grove } from './grove'
import { RoundedBoxGeometry } from 'three/addons/geometries/RoundedBoxGeometry.js'
import { mergeGeometries } from 'three/addons/utils/BufferGeometryUtils.js'

const row = 26,
  bay = 5.45,
  first = 6.75
const last = first + 4 * bay
const top = 6.18
const edge = last + 0.86
const inner = first - 0.79
const landing = row - 0.6
const tread = 0.258
const base = landing - 7 * tread
const returnStart = 26.54
const back = 29.42
const treeX = -3.03,
  treeZ = 19.2

/** Exterior only. The elevated platforms are scenery, not walk surfaces.
 * Retain the central route as well as the south and north approaches. */
export function forecourtBlocked(x: number, z: number) {
  if ((x - treeX) ** 2 + (z - treeZ) ** 2 < 0.87 ** 2) return true
  const side = Math.abs(x)
  if (side < inner - 0.29 || side > edge + 0.29 || z < base - 0.29 || z > back + 0.29) return false
  // The first pier returns at the entrance. The flanks finish farther back.
  if (side < 11.3 && z > returnStart + 0.29) return false
  return true
}

export function forecourt(): T.Group {
  const result = new T.Group()
  result.name = 'Nandi · colonnade'
  const geometry: T.BufferGeometry[] = []
  const rand = random(4924)
  const lime = 0xf0efed,
    ash = 0xb5b5b3,
    rail = 0x504c47,
    slate = 0x655c51
  // One material pass, with local indirect shade across the recessed bays.
  // Smaller details use plain blocks. Only the exposed pier and slab edges
  // use rounded arrises so the silhouette holds up on a close walk.
  function piece(
    x: number,
    y: number,
    z: number,
    w: number,
    h: number,
    d: number,
    tint: number,
    strength = 1,
    radius = 0,
    finish = 2.3,
  ) {
    const source = radius
      ? new RoundedBoxGeometry(w, h, d, 1, radius)
      : new T.BoxGeometry(w, h, d, 1, h > 2 ? 6 : 1)
    const g = source.index ? source.toNonIndexed() : source
    const { position, normal, uv } = g.attributes
    const c = new T.Color(tint)
    const tones = new Float32Array(position.count * 3)
    const seed = rand()
    for (let i = 0; i < position.count; i++) {
      const u = position.getX(i),
        v = position.getY(i),
        q = position.getZ(i)
      const north = Math.abs(normal.getX(i)) > 0.56
      const flat = Math.abs(normal.getY(i)) > 0.65
      uv.setXY(i, seed + (north ? q : u) / finish, (flat ? q : v) / finish)
      const contact =
        1 - 0.23 * Math.exp(-Math.abs(y + v - 1.2) * 3) - 0.29 * Math.exp(-Math.abs(y + v - 0.08) * 3)
      const depth = T.MathUtils.clamp((z + q - row) / (back - row - 0.5), 0, 1)
      const soffit = 1 - (0.32 + depth * 0.3) * Math.exp(-Math.abs(y + v - top) * 1.16)
      const shade = strength * contact * (y >= top ? 1 : soffit) * (y > top ? 1 : 1 - depth * 0.48)
      // Neutralise the warm tint of the common granite grain.
      tones.set([c.r * 3.87 * shade, c.g * 4.55 * shade, c.b * 6.24 * shade], i * 3)
    }
    g.setAttribute('color', new T.BufferAttribute(tones, 3))
    g.translate(x, y, z)
    geometry.push(g)
  }
  for (const sign of [-1, 1]) {
    const centre = (sign * (edge + inner)) / 2,
      width = edge - inner
    // The returns of the modelled approach meet the inner ends. Do not
    // close the middle with an inferred doorway or block the Devi branch.
    const wing = (sign * (edge + 11.3)) / 2
    const flank = edge - 11.3
    const middle = (returnStart + back) / 2
    const depth = back - returnStart
    piece(centre, 0.61, 25.97, width, 1.22, 1.14, ash, 0.81)
    piece(wing, 0.61, middle, flank, 1.22, depth, ash, 0.82)
    for (let i = 0; i < 7; i++) {
      const y = 0.169 * i + 0.03
      const z = base + tread * (i + 0.5)
      piece(centre, y + 0.067, z, width, 0.155, tread + 0.005, ash, 0.78 + rand() * 0.12)
      piece(centre, y + 0.158, z - 0.008, width + 0.01, 0.038, tread + 0.025, 0xc2beb3, 0.86)
    }
    // The low grey cap reads as a single continuous line over both returns.
    piece(centre, top + 0.21, 25.79, width + 0.7, 0.42, 1.5, slate, 0.93, 0.036)
    piece(wing, top + 0.21, middle + 0.04, flank + 0.7, 0.42, depth + 0.08, slate, 0.93, 0.036)
    piece(centre, top - 0.052, 25.19, width + 0.58, 0.13, 0.23, 0x453e36)
    piece(centre, top + 0.393, 25.15, width + 0.76, 0.101, 0.21, 0xa09885)
    piece(wing, (top + 1.2) / 2, back - 0.19, flank, top - 1.2, 0.36, lime, 0.59)
    piece(wing, 1.48, back - 0.43, flank, 0.55, 0.21, 0x867d6c, 0.86)
    for (let j = 0; j < 5; j++) {
      const x = sign * (first + j * bay)
      piece(x, (top + 1.22) / 2, row, 1.36, top - 1.22, 1.21, lime, 0.97 + rand() * 0.048, 0.035)
      piece(x, 1.275, row, 1.41, 0.11, 1.25, ash, 0.88)
      piece(x, top - 0.074, row, 1.39, 0.145, 1.24, 0xd3cfc3, 0.84)
      if (j === 0) continue
      const m = x - (sign * bay) / 2
      // Thin support and down-facing fixture under the eave. Small points
      // visible in the photographs do not establish a night-light schedule.
      piece(m, top - 0.125, row + 0.11, 0.032, 0.25, 0.032, rail)
      piece(m, top - 0.289, row + 0.11, 0.235, 0.079, 0.17, 0x4c4438)
      piece(m, top - 0.34, row + 0.11, 0.195, 0.035, 0.129, 0xe4d7ad)
      if (j > 1) {
        piece(m, top - 0.079, middle - 0.05, 0.132, 0.158, depth - 0.8, 0x6e6251, 0.78)
        if (j === 3) {
          piece(m, 3.49, back - 0.415, 2.28, 1.21, 0.14, 0x453d36)
          piece(m, 3.49, back - 0.5, 2.08, 1.04, 0.04, 0x8a7863)
        } else {
          piece(m, 2.64, back - 0.42, 1.28, 2.87, 0.105, 0x565049)
          piece(m, 2.59, back - 0.494, 1.106, 2.71, 0.063, 0x272522)
        }
      }
    }
    // Shallow horizontal rails flank the visible opening. The clear centre
    // stays usable even though the reference tree hides part of this area.
    for (let j = 0; j < 3; j++) {
      piece(sign * (first + 0.1 + 2.2 * j), 0.875, 24.02, 0.069, 1.75, 0.069, rail)
    }
    for (let j = 0; j < 4; j++) {
      piece(sign * (first + 2.3), 0.504 + 0.359 * j, 24.02, 4.48, 0.087, 0.071, 0x645f53)
    }
  }
  const mineral = texture('granite')
  const plaster = new T.MeshStandardMaterial({
    vertexColors: true,
    map: mineral,
    bumpMap: mineral,
    bumpScale: 0.0015,
    roughness: 0.96,
  })
  // Keep the fine mineral grain without the broad, high-contrast flecks
  // of exposed granite on the pale finish seen from the pond.
  plaster.onBeforeCompile = (shader) => {
    shader.fragmentShader = shader.fragmentShader.replace(
      '#include <map_fragment>',
      'diffuseColor.rgb *= mix(vec3(.241, .219, .175), texture2D(map, vMapUv).rgb, .33);',
    )
  }
  const mesh = new T.Mesh(mergeGeometries(geometry), plaster)
  mesh.castShadow = mesh.receiveShadow = true
  // Only the broad canopy, its offset to the right of Nandi in the photo
  // and the approximate height are observed. Leave the centreline clear.
  const tree = grove(211, [[0, 0, 14.4]])
  tree.position.set(treeX, 0.034, treeZ)
  tree.scale.set(1.37, 0.95, 1)
  result.add(mesh, tree)
  return result
}
