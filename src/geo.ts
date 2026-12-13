/**
 * Linearized WGS84 at the project origin. Campus distances are in metres.
 * +X east, +Z south, +Y height relative to the model's local level.
 * See research/geo.md for limits and control point provenance.
 */
export const origin = Object.freeze({ lat: 10.9778, lon: 76.7351 })
const radian = Math.PI / 180
const equatorialRadius = 6378137
const flattening = 1 / 298.257223563
const e2 = flattening * (2 - flattening)
const latitude = origin.lat * radian
const w = Math.sqrt(1 - e2 * Math.sin(latitude) ** 2)
export const metresPerDegree = Object.freeze({
  lat: (radian * equatorialRadius * (1 - e2)) / w ** 3,
  lon: (radian * equatorialRadius * Math.cos(latitude)) / w,
})

export function toLocal(lat: number, lon: number): { x: number; z: number } {
  return { x: (lon - origin.lon) * metresPerDegree.lon, z: (origin.lat - lat) * metresPerDegree.lat }
}

export function toGeo(x: number, z: number): { lat: number; lon: number } {
  return { lat: origin.lat - z / metresPerDegree.lat, lon: origin.lon + x / metresPerDegree.lon }
}

/** Clockwise azimuth from true north, converted for Three.js groups with local +Z forward. */
export function toYaw(azimuth: number): number {
  return (180 - azimuth) * radian
}
