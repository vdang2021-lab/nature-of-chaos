import { random, type Ctx } from './light.ts'
import type { Screen } from './camera.ts'

const rnd = random(871)
const randoms = Float32Array.from({ length: 16384 }, rnd)
const fuzz = Float32Array.from({ length: 16384 }, () => rnd() + rnd() + rnd() - 1.5)

// Screen-space emissive envelope around the projected numerical samples.
// Passes share the same centerline. No spline or ideal orbit is substituted.
export function trail(
  c: Ctx,
  pts: Screen[],
  color: string,
  particles: boolean,
  fine: boolean,
  tick: number,
  step: number,
  opacity = 1,
) {
  const n = pts.length - 1
  if (n <= 0) return
  c.save()
  c.globalCompositeOperation = 'lighter'
  c.lineCap = 'round'
  c.lineJoin = 'round'
  c.strokeStyle = color
  const chunk = Math.max(3, Math.ceil(n / 44))
  const passes = fine
    ? [
        [6, 0.06],
        [1.4, 1],
      ]
    : [
        [24, 0.019],
        [12, 0.044],
        [6, 0.1],
        [3.1, 0.23],
        [1.55, 0.96],
        [0.7, 0.42],
      ]
  for (let i = n; i > 0; i -= chunk) {
    const u = Math.max(0, 1 - (i - chunk * 0.45) / n)
    const a = (0.02 + 0.98 * Math.pow(u, 0.82)) * opacity
    c.beginPath()
    c.moveTo(pts[i][0], pts[i][1])
    for (let j = i - 1; j >= Math.max(0, i - chunk); j--) c.lineTo(pts[j][0], pts[j][1])
    for (const [width, alpha] of passes) {
      c.lineWidth = width * (0.62 + 0.44 * u)
      c.globalAlpha = alpha * a
      c.stroke()
    }
  }
  if (particles && !fine) {
    c.fillStyle = color
    for (let i = 1; i <= n; i++) {
      const u = 1 - i / n
      const [x, y] = pts[i],
        dx = pts[i - 1][0] - x,
        dy = pts[i - 1][1] - y
      if (x < -80 || y < -80 || x > innerWidth + 80 || y > innerHeight + 80) continue
      const count = Math.min(10, Math.ceil((Math.abs(dx) + Math.abs(dy)) * 1.75))
      for (let j = 0; j < count; j++) {
        const ix = ((tick - i * step) * 31 + j * 997) & 16383
        const f = randoms[ix],
          soft = randoms[(ix + 50) & 16383]
        const width = (3 + (1 - u) * 10) * (soft > 0.91 ? 2.75 : 1)
        const radius = 0.39 + randoms[(ix + 111) & 16383] ** 3 * 1.25
        c.globalAlpha = (0.07 + 0.62 * soft * soft) * u ** 0.66 * opacity
        c.fillRect(
          x + dx * f + fuzz[ix] * width,
          y + dy * f + fuzz[(ix + 1053) & 16383] * width,
          radius,
          radius,
        )
      }
    }
  }
  c.restore()
}
