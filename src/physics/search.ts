import { Solver } from './integrator.ts'
import type { Particle } from './gravity.ts'

export type Candidate = { bodies: Particle[]; returnTime: number; residual: number; index: number }
export function scan(seed: string, total: number, progress?: (done: number) => void) {
  let state = 2166136261
  for (const c of seed) state = Math.imul(state ^ c.charCodeAt(0), 16777619)
  const rnd = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
  const best: Candidate[] = []
  for (let index = 0; index < total; index++) {
    const x = 0.08 + 0.54 * rnd(),
      y = 0.08 + 0.51 * rnd()
    const bodies: Particle[] = [-1, 1, 0].map((q) => ({
      mass: 1,
      position: [q, 0, 0],
      velocity: q === 0 ? [-2 * x, -2 * y, 0] : [x, y, 0],
    }))
    const z = new Solver(bodies, 1, 5e-9),
      start = z.state.slice()
    let least = Infinity,
      returnTime = 0
    try {
      for (let i = 1; i <= 320; i++) {
        z.advance(0.05)
        const check = z.measure()
        if (
          check.separation < 0.002 ||
          Math.abs(check.energy - z.initial.energy) > 2e-6 ||
          z.accepted > 25000
        )
          break
        let distance = 0,
          maxR = 0
        for (let k = 0; k < 18; k++) {
          distance += (z.state[k] - start[k]) ** 2
          if (k % 6 === 0) maxR = Math.max(maxR, Math.hypot(z.state[k], z.state[k + 1]))
        }
        if (maxR > 3.5) break
        if (i >= 60 && distance < least) {
          least = distance
          returnTime = 0.05 * i
        }
        if (i === 320) {
          best.push({ bodies, returnTime, residual: Math.sqrt(least / 3), index })
          best.sort((a, b) => a.residual - b.residual)
          if (best.length > 3) best.pop()
        }
      }
    } catch {
      /* A numerically unresolved encounter excludes this trial. */
    }
    progress?.(index + 1)
  }
  return best
}
