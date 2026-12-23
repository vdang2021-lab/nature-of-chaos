import { weightedMean, type Vec } from './gravity.ts'
import type { Frame } from '../data/systems.ts'

export function transform(s: Float64Array, masses: number[], frame: Frame) {
  const offset = frame.startsWith('Body') ? (Number(frame.at(-1)) - 1) * 6 : -1
  const o: Vec =
    offset >= 0
      ? [s[offset], s[offset + 1], s[offset + 2]]
      : frame === 'Inertial'
        ? [0, 0, 0]
        : weightedMean(s, masses)
  const angle = frame === 'Rotating' ? Math.atan2(s[7] - s[1], s[6] - s[0]) : 0
  const c = Math.cos(angle),
    sn = Math.sin(angle)
  return (i: number): Vec => {
    const dx = s[6 * i] - o[0],
      dy = s[6 * i + 1] - o[1]
    return [c * dx + sn * dy, c * dy - sn * dx, s[6 * i + 2] - o[2]]
  }
}

// Dimensionless collinear equilibria on the rotating barycentric x-axis.
export function libration(mu: number): Vec[] {
  const a = -mu,
    b = 1 - mu
  function root(lo: number, hi: number) {
    for (let i = 0; i < 70; i++) {
      const x = (lo + hi) / 2
      const force =
        x - ((1 - mu) * (x - a)) / Math.abs(x - a) ** 3 - (mu * (x - b)) / Math.abs(x - b) ** 3
      if (force > 0) hi = x
      else lo = x
    }
    return (lo + hi) / 2
  }
  return [
    [root(a, b), 0, 0],
    [root(b, 2), 0, 0],
    [root(-2, a), 0, 0],
    [0.5 - mu, Math.sqrt(0.75), 0],
    [0.5 - mu, -Math.sqrt(0.75), 0],
  ]
}
