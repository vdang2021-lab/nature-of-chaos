import { derivative, invariants, pack, type Particle } from './gravity.ts'

// Dormand & Prince, 1980, RK5(4)7M. The seventh stage is evaluated at
// the fifth-order solution. The embedded fourth order weights estimate error.
const stages = [
  [1 / 5],
  [3 / 40, 9 / 40],
  [44 / 45, -56 / 15, 32 / 9],
  [19372 / 6561, -25360 / 2187, 64448 / 6561, -212 / 729],
  [9017 / 3168, -355 / 33, 46732 / 5247, 49 / 176, -5103 / 18656],
  [35 / 384, 0, 500 / 1113, 125 / 192, -2187 / 6784, 11 / 84],
]
const low = [5179 / 57600, 0, 7571 / 16695, 393 / 640, -92097 / 339200, 187 / 2100, 1 / 40]
const diff = low.map((w, i) => w - (stages[5][i] ?? 0))

export class Solver {
  state: Float64Array
  masses: number[]
  G: number
  tolerance: number
  initial: ReturnType<typeof invariants>
  accepted = 0
  rejected = 0
  private h = Infinity
  private temp: Float64Array
  private k: Float64Array[]
  constructor(bodies: Particle[], G = 1, tolerance = 1e-11) {
    this.state = pack(bodies)
    this.masses = bodies.map((b) => b.mass)
    this.G = G
    this.tolerance = tolerance
    this.temp = new Float64Array(this.state.length)
    this.k = Array.from({ length: 7 }, () => new Float64Array(this.state.length))
    this.initial = this.measure()
    if (
      !Number.isFinite(this.initial.energy) ||
      this.initial.separation === 0 ||
      !this.masses.some((m) => m > 0) ||
      this.masses.some((m) => m < 0) ||
      !(G > 0)
    )
      throw Error('Use distinct positions, nonnegative masses and at least one massive body.')
  }
  measure() {
    return invariants(this.state, this.masses, this.G)
  }
  advance(dt: number) {
    const { k, temp, state: y, masses, G, tolerance } = this
    let left = Math.abs(dt),
      tries = 0
    while (left > 0) {
      const ceiling = derivative(y, k[0], masses, G)
      const h = Math.sign(dt) * Math.min(this.h, left, ceiling)
      if (++tries > 3000 || !Number.isFinite(h) || Math.abs(h) < Math.abs(dt) * 1e-13)
        throw Error(
          'Encounter too close to resolve safely. Integrator stopped at the last reliable sample.',
        )
      for (let i = 0; i < 6; i++) {
        const weights = stages[i]
        for (let d = 0; d < y.length; d++) {
          let v = 0
          for (let j = 0; j <= i; j++) v += weights[j] * k[j][d]
          temp[d] = y[d] + h * v
        }
        derivative(temp, k[i + 1], masses, G)
      }
      let error = 0
      for (let d = 0; d < y.length; d++) {
        let e = 0
        for (let j = 0; j < 7; j++) e += diff[j] * k[j][d]
        error = Math.max(
          error,
          Math.abs(e * h) / (tolerance * (0.001 + Math.max(Math.abs(y[d]), Math.abs(temp[d])))),
        )
      }
      if (!Number.isFinite(error)) throw Error('The integrator exceeded its numerical range.')
      this.h = Math.abs(h) * Math.min(5, Math.max(0.1, 0.92 * error ** -0.2))
      if (error <= 1) {
        this.accepted++
        y.set(temp)
        left -= Math.abs(h)
        if (left < Math.abs(dt) * 1e-14) left = 0
      } else this.rejected++
    }
  }
}
