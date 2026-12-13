// Infer a coarse, shallow relief from the generated carving material.
// Uniform lighting from above gives a vertical slope cue. Integrate this cue
// at several scales and suppress spurious silhouettes at the rim.
import { execFileSync } from 'node:child_process'
import { writeFileSync } from 'node:fs'
const w = 80,
  h = 60
const data = execFileSync('convert', [
  'public/materials/figures.webp',
  '-resize',
  w * 3 + 'x' + h * 2 + '!',
  '-depth',
  '8',
  'gray:-',
])
const depth = Buffer.alloc(6 * w * h)
for (let n = 0; n < 6; n++) {
  const at = (x, y) =>
    data[
      (Math.min(h - 1, Math.max(0, y)) + Math.floor(n / 3) * h) * w * 3 +
        Math.min(w - 1, Math.max(0, x)) +
        (n % 3) * w
    ]
  for (let j = 0; j < h; j++)
    for (let i = 0; i < w; i++) {
      let height = 0
      for (let t = -1; t <= 1; t++) {
        for (let a = 1; a <= 10; a++)
          height += ((at(i + t, j - a) - at(i + t, j + a)) * Math.exp(-a * 0.24)) / 4.8
        height += (at(i + t, j) - 143) * 0.32
      }
      const margin = Math.min(i, w - 1 - i, j, h - 1 - j)
      depth[n * w * h + j * w + i] = Math.max(
        0,
        Math.min(255, Math.round((78 + 1.62 * height) * Math.min(1, margin / 3))),
      )
    }
}
writeFileSync('src/relief.b64', depth.toString('base64') + '\n')
