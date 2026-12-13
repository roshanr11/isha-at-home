import { MathUtils, Vector3 } from 'three'
import { cameras } from '../data/terrain-horizon.json'

const rad = Math.PI / 180

/** Geometric solar centre, local east/up/south. Civil clock in hours IST. */
export function solarDirection(hour: number, month = 12, solarDate?: string) {
  // Keep the season selector on the same representative 15th for every era.
  // A dated observation can supply a separate, fixed solar calendar date.
  const utc = solarDate && /^\d{4}-\d{2}-\d{2}$/.test(solarDate) ? Date.parse(solarDate) : NaN
  if (Number.isFinite(utc) && new Date(utc).toISOString().slice(0, 10) === solarDate) {
    // Low-order apparent solar longitude and equation of time (Meeus).
    // Julian centuries from J2000.0. IST midnight is 5.5 hours earlier
    // than the same date at UTC midnight. No browser timezone or clock access.
    const t = ((utc - Date.UTC(2000, 0, 1, 12)) / 86400000 + (hour - 5.5) / 24) / 36525
    const longitude = rad * (280.46646 + t * (36000.76983 + 0.0003032 * t))
    const anomaly = rad * (357.52911 + t * (35999.05029 - 0.0001537 * t))
    const node = rad * (125.04 - 1934.136 * t)
    const obliquity = rad * (23.4392911 - 0.0130042 * t + 0.00256 * Math.cos(node))
    const eccentricity = 0.016708634 - t * (0.000042037 + 0.0000001267 * t)
    const centre =
      (1.914602 - t * (0.004817 + 0.000014 * t)) * Math.sin(anomaly) +
      (0.019993 - 0.000101 * t) * Math.sin(2 * anomaly) +
      0.000289 * Math.sin(3 * anomaly)
    const apparent = longitude + rad * (centre - 0.00569 - 0.00478 * Math.sin(node))
    const declination = Math.asin(Math.sin(obliquity) * Math.sin(apparent))
    const y = Math.tan(0.5 * obliquity) ** 2
    const eSin = eccentricity * Math.sin(anomaly)
    const equation =
      y * Math.sin(2 * longitude) -
      2 * eSin +
      4 * y * eSin * Math.cos(2 * longitude) -
      0.5 * y ** 2 * Math.sin(4 * longitude) -
      1.25 * eccentricity ** 2 * Math.sin(2 * anomaly)
    const ha = rad * (15 * (hour - 12) + 76.7351 - 82.5) + equation
    return vector(10.9778 * rad, declination, ha)
  }
  const doy = 1 + (Date.UTC(2026, month - 1, 15) - Date.UTC(2026, 0, 1)) / 86400000
  const b = (2 * Math.PI * (doy - 81)) / 365
  const equation = 9.87 * Math.sin(2 * b) - 7.53 * Math.cos(b) - 1.5 * Math.sin(b)
  const solar = hour + (4 * (76.735 - 82.5) + equation) / 60
  return vector(
    (10.978 * Math.PI) / 180,
    ((23.44 * Math.PI) / 180) * Math.sin(b),
    ((solar - 12) * Math.PI) / 12,
  )
}

function vector(lat: number, dec: number, a: number) {
  return new Vector3(
    -Math.cos(dec) * Math.sin(a),
    Math.sin(lat) * Math.sin(dec) + Math.cos(lat) * Math.cos(dec) * Math.cos(a),
    Math.sin(lat) * Math.cos(dec) * Math.cos(a) - Math.cos(lat) * Math.sin(dec),
  )
}

/** Approximate local direct-beam visibility at the shadow-map focus.
 * This changes neither the sun vector nor the sky above the mountains. */
export function valleySun(sun: Vector3, focus: Vector3) {
  if (sun.y >= 0.34) return 1
  const bearing = (Math.atan2(sun.x, -sun.z) / rad + 360) % 360
  const i = Math.floor(bearing)
  const crest = (profile: number[][]) =>
    MathUtils.lerp(profile[i][1], profile[(i + 1) % 360][1], bearing - i)
  const { dhyanalinga: a, adiyogi: b } = cameras
  const dx = b.xyz[0] - a.xyz[0],
    dz = b.xyz[2] - a.xyz[2]
  const t = ((focus.x - a.xyz[0]) * dx + (focus.z - a.xyz[2]) * dz) / (dx * dx + dz * dz)
  const horizon = Math.max(
    0,
    MathUtils.lerp(crest(a.profile), crest(b.profile), MathUtils.smoothstep(t, 0, 1)),
  )
  // Soft edge allows for refraction and unsampled local variations between
  // the two sightlines. A geometric altitude of −0.833° is nominal sunset
  // at a flat horizon; the western ridge intercepts direct sun well before.
  const refraction = 0.57 / (1 + horizon)
  return MathUtils.smoothstep(Math.asin(sun.y) / rad + refraction - horizon, -0.59, 0.59)
}
