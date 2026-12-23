import type { Vec } from '../physics/gravity.ts'
import { surface, type Ctx } from './light.ts'
import type { Screen } from './camera.ts'

export function sample(x: number, y: number, positions: Vec[], masses: number[], G: number) {
  let potential = 0,
    ax = 0,
    ay = 0
  for (let i = 0; i < positions.length; i++) {
    if (!masses[i]) continue
    const p = positions[i],
      dx = p[0] - x,
      dy = p[1] - y
    const r2 = dx * dx + dy * dy + p[2] * p[2],
      v = (G * masses[i]) / Math.sqrt(r2)
    potential -= v
    ax += (v * dx) / r2
    ay += (v * dy) / r2
  }
  return [potential, ax, ay]
}

const heatmap = surface(256, 256)
export function field(
  c: Ctx,
  contours: boolean,
  pos: Vec[],
  masses: number[],
  G: number,
  origin: Vec,
  radius: number,
  project: (v: Vec) => Screen,
) {
  const side = radius * 2.85
  // A distant primary dominates the absolute potential near Earth. Use a
  // local log interval for those close-ups so the weak gradient stays visible.
  let base = (G * masses.reduce((a, b) => a + b)) / radius
  let range = 1
  const probes = []
  for (let i = 0; i < 12; i++) {
    const a = (i * Math.PI) / 6
    probes.push(
      -sample(origin[0] + radius * Math.cos(a), origin[1] + radius * Math.sin(a), pos, masses, G)[0],
    )
  }
  probes.sort((a, b) => a - b)
  if (probes[6] / base < 0.2 || probes[6] / base > 4) {
    base = probes[6]
    range = Math.min(1, Math.max(1e-9, Math.log(probes[10] / probes[1])))
  }
  const [x, y] = project([origin[0] - side, origin[1] - side, 0])
  const b = project([origin[0] + side, origin[1] - side, 0]),
    d = project([origin[0] - side, origin[1] + side, 0])
  if (contours) {
    // Isolines of log(-Phi) by cell-edge interpolation. Sampling a rasterized
    // sine wave instead creates false rings at the singularities.
    const res = heatmap.canvas.width,
      image = heatmap.createImageData(res, res),
      data = image.data
    const points = res + 1,
      values = new Float64Array(points * points)
    for (let j = 0; j <= res; j++)
      for (let i = 0; i <= res; i++) {
        const u = (2 * i) / res - 1,
          v = (2 * j) / res - 1
        const px = origin[0] + side * u,
          py = origin[1] + side * v
        let mag = 0
        for (let n = 0; n < pos.length; n++) {
          const [bx, by, bz] = pos[n]
          if (masses[n]) mag += (G * masses[n]) / Math.sqrt((bx - px) ** 2 + (by - py) ** 2 + bz * bz)
        }
        const value = Math.min(6, Math.log(mag / base) / range)
        values[j * points + i] = value
        if (i === res || j === res) continue
        const height = Math.max(0, Math.min(1, (value + 1) * 0.45))
        const fade = Math.max(0, Math.min(1, 2.63 - 3 * Math.hypot(u, v)))
        const k = 4 * (j * res + i)
        data[k] = 24 + height * 98
        data[k + 1] = 79 + height * 10
        data[k + 2] = 168
        data[k + 3] = fade * (11 + height * 76)
      }
    heatmap.putImageData(image, 0, 0)
    c.save()
    c.transform((b[0] - x) / res, (b[1] - y) / res, (d[0] - x) / res, (d[1] - y) / res, x, y)
    c.drawImage(heatmap.canvas, 0, 0)
    c.lineWidth = (1.1 * res) / Math.hypot(b[0] - x, b[1] - y)
    c.lineCap = 'round'
    const paths = Array.from({ length: 19 }, () => new Path2D())
    for (let j = 0; j < res; j++)
      for (let i = 0; i < res; i++) {
        const idx = j * points + i
        const a = values[idx],
          b = values[idx + 1],
          d = values[idx + points],
          e = values[idx + points + 1]
        const min = Math.max(0, Math.ceil(Math.min(a, b, d, e) * 5) + 5)
        const max = Math.min(paths.length - 1, Math.floor(Math.max(a, b, d, e) * 5) + 5)
        for (let l = min; l <= max; l++) {
          const level = (l - 5) / 5
          const path = paths[l]
          let started = false
          const edge = (u: number, v: number) => {
            if (started) path.lineTo(i + u, j + v)
            else path.moveTo(i + u, j + v)
            started = !started
          }
          if (a < level !== b < level) edge((level - a) / (b - a), 0)
          if (b < level !== e < level) edge(1, (level - b) / (e - b))
          if (d < level !== e < level) edge((level - d) / (e - d), 1)
          if (a < level !== d < level) edge(0, (level - a) / (d - a))
        }
      }
    paths.forEach((path, i) => {
      c.strokeStyle =
        'hsla(' + Math.min(302, 202 + i * 6) + ',82%,76%,' + Math.min(0.66, 0.17 + i * 0.04) + ')'
      c.stroke(path)
    })
    c.restore()
  } else {
    c.save()
    c.strokeStyle = '#92cdf5'
    c.lineWidth = 1.1
    const step = radius / 10
    for (let i = -24; i <= 24; i++)
      for (let j = -17; j <= 17; j++) {
        const px = origin[0] + i * step,
          py = origin[1] + j * step
        const [sx, sy] = project([px, py, 0])
        const [, ax, ay] = sample(px, py, pos, masses, G),
          a = Math.hypot(ax, ay)
        if (!a || !isFinite(a)) continue
        const l = (0.58 * step) / a
        const [ex, ey] = project([px + ax * l, py + ay * l, 0])
        const hx = (ex - sx) * 0.23,
          hy = (ey - sy) * 0.23
        c.globalAlpha = 0.16 + 0.43 * Math.min(1, Math.sqrt((a * radius) / (base * range)))
        c.beginPath()
        c.moveTo(sx, sy)
        c.lineTo(ex, ey)
        c.lineTo(ex - hx - hy * 0.65, ey - hy + hx * 0.65)
        c.moveTo(ex, ey)
        c.lineTo(ex - hx + hy * 0.65, ey - hy - hx * 0.65)
        c.stroke()
      }
    c.restore()
  }
}
