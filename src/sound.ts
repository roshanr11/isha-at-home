/** Optional, illustrative soundscape. All samples are synthesized here.
 * No field recordings or claims about the sounds of a particular year. */
import { Quaternion, Vector3, type PerspectiveCamera } from 'three'
import { local } from './views'
import { active } from './years'

const rate = 18000,
  tau = 2 * Math.PI
const clamp = (x: number) => Math.max(0, Math.min(1, x))

function samples(ctx: AudioContext) {
  let seed = 8159
  const random = () => (seed = (Math.imul(1664525, seed) + 1013904223) >>> 0) / 4294967296

  // Soft stereo wind. Removing the slow average keeps sub-bass out.
  const wind = ctx.createBuffer(2, rate * 14, rate)
  for (let c = 0; c < 2; c++) {
    const out = wind.getChannelData(c)
    let low = 0,
      mean = 0
    for (let i = 0; i < out.length; i++) {
      const noise = 2 * random() - 1
      low += 0.11 * (noise - low)
      mean += 0.026 * (low - mean)
      const t = (tau * i) / out.length
      const wave = 0.43 + 0.11 * Math.sin(t * 2) + 0.08 * Math.sin(t * 5 + c) + 0.05 * Math.sin(t * 9)
      const seam = clamp(Math.min(i, out.length - 1 - i) / (rate * 0.06))
      out[i] = (low - mean) * wave * seam
    }
  }

  // Uneven, short frequency sweeps for birds and pulsed calls for insects.
  // Different loop lengths keep the two sides from repeating in lockstep.
  function calls(night: boolean, side: number) {
    const out = ctx.createBuffer(1, rate * (night ? 17 + side * 6 : 23 + side * 8), rate)
    const mono = out.getChannelData(0)
    let when = (night ? 0.28 : 1.35) + side * 2.6
    while (when < out.duration - 1.7) {
      const count = night ? 5 + Math.floor(random() * 7) : 1 + Math.floor(random() * 3)
      const base = night ? 3630 + random() * 550 : 1470 + random() * 990
      for (let i = 0; i < count; i++) {
        const start = Math.floor(when * rate)
        const duration = night ? 0.024 + 0.009 * random() : 0.065 + 0.089 * random()
        const n = Math.ceil(rate * duration)
        const freq = base * (1 + (random() - 0.5) * (night ? 0.013 : 0.21))
        const slope = night ? 63 : (random() - 0.35) * 1100
        const amp = (night ? 0.145 : 0.23) * (0.58 + 0.42 * random())
        let phase = 0
        for (let j = 0; j < n; j++) {
          const t = j / n
          const arc = Math.sin(Math.PI * t)
          phase += (tau * (freq + slope * t + arc * (night ? 26 : 295) + random() * 24)) / rate
          mono[start + j] = amp * arc * arc * (Math.sin(phase) + 0.108 * Math.sin(2 * phase))
        }
        when += duration + (night ? 0.036 + random() * 0.009 : 0.05 + random() * 0.16)
      }
      when += night ? 0.48 + random() * 2.6 : 4 + random() * 7.5
    }
    return out
  }
  return { wind, calls }
}

function build(ctx: AudioContext) {
  const { wind, calls } = samples(ctx)
  const master = ctx.createGain()
  master.gain.value = 0
  master.connect(ctx.destination)
  const shelter = ctx.createBiquadFilter()
  shelter.type = 'lowpass'
  shelter.Q.value = -3
  shelter.connect(master)
  function loop(buffer: AudioBuffer, to: AudioNode) {
    const source = ctx.createBufferSource()
    source.buffer = buffer
    source.loop = true
    source.connect(to)
    source.start()
  }
  loop(wind, shelter)

  // Each source occupies one of four offset grids, in local site metres.
  // Fade to silence before a source wraps across its grid boundary.
  const sources = [
    [41, -43, 5],
    [65, -9, 7],
    [38, -14, 1],
    [72, -41, 1],
  ].map(([x, z, y], i) => {
    const night = i >= 2
    const gain = ctx.createGain()
    gain.gain.value = 0
    const pan = ctx.createPanner()
    pan.panningModel = 'equalpower'
    pan.distanceModel = 'inverse'
    pan.refDistance = 13
    pan.rolloffFactor = 0.86
    gain.connect(pan).connect(shelter)
    loop(calls(night, i % 2), gain)
    return { x, y, z, night, gain, pan }
  })
  return { master, shelter, sources }
}

export class Ambience {
  private ctx?: AudioContext
  private graph?: ReturnType<typeof build>
  private enabled = false
  private position = new Vector3()
  private inverse = new Quaternion()
  private offset = new Vector3()
  private hour = 12
  private date = ''

  /** Invoke directly from a user gesture. The graph remains fixed in size
   * across toggles. Suspending stops the audio clock and all rendering. */
  async toggle(): Promise<boolean> {
    if (typeof AudioContext === 'undefined') return false
    try {
      if (!this.ctx || this.ctx.state === 'closed') {
        this.ctx = new AudioContext()
        this.graph = build(this.ctx)
      }
      const ctx = this.ctx
      const volume = this.graph!.master.gain
      this.enabled = !this.enabled
      if (this.enabled) {
        await ctx.resume()
        if (this.enabled) this.apply()
      } else {
        volume.cancelScheduledValues(ctx.currentTime)
        volume.value = 0
        await ctx.suspend()
      }
      return this.enabled && ctx.state === 'running'
    } catch {
      const ctx = this.ctx
      this.enabled = false
      this.graph = undefined
      this.ctx = undefined
      if (ctx && ctx.state !== 'closed') await ctx.close().catch(() => {})
      return false
    }
  }

  update(camera: PerspectiveCamera, date: string, hour: number): void {
    this.position.copy(camera.position)
    this.inverse.copy(camera.quaternion).invert()
    this.date = date
    this.hour = hour
    if (this.enabled) this.apply()
  }

  private apply() {
    if (!this.ctx || !this.graph) return
    const { master, shelter, sources } = this.graph
    const now = this.ctx.currentTime
    const ease = (param: AudioParam, value: number) => {
      param.cancelScheduledValues(now)
      param.setTargetAtTime(value, now, 0.055)
    }
    const { x, y, z } = this.position
    const [u, v] = local('dhyanalinga', x, z),
      [a, b] = local('devi', x, z)
    const covered =
      (active(this.date, 'gallery') && Math.abs(u) < 8.6 && v > 10 && v < 33 && y < 3.6) ||
      (active(this.date, 'devi') && Math.abs(a) < 8.5 && b > 0 && b < 16.5 && y < 5.4)
    ease(shelter.frequency, covered ? 1720 : 7600)
    ease(master.gain, covered ? 0.29 : 0.54)
    const day = clamp(Math.min(this.hour - 5.5, 18.8 - this.hour))
    const dawn = clamp(1 - Math.abs(this.hour - 7) / 4)
    const relative = (delta: number) => delta - 92 * Math.round(delta / 92)
    for (const s of sources) {
      const p = this.offset.set(relative(s.x - x), s.y - y, relative(s.z - z))
      const fade = clamp((46 - Math.max(Math.abs(p.x), Math.abs(p.z))) / 12)
      ease(s.gain.gain, fade * (s.night ? (1 - day) * 0.39 : day * (0.52 + 0.36 * dawn)))
      // Move sources into the listener's frame, including pitch in flight.
      // The shared AudioListener itself stays at the default origin.
      p.applyQuaternion(this.inverse)
      ease(s.pan.positionX, p.x)
      ease(s.pan.positionY, p.y)
      ease(s.pan.positionZ, p.z)
    }
  }
}
