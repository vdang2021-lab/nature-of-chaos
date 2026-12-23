import { pack } from './gravity.ts'
import { Solver } from './integrator.ts'
import type { System } from '../data/systems.ts'

export const samples = 1800
export class History {
  list: Float64Array[] = []
  head = 0
  push(state: Float64Array) {
    if (this.list.length < samples * 2) this.list.push(state.slice())
    else this.list[this.head].set(state)
    this.head = (this.head + 1) % (samples * 2)
  }
  get(age: number) {
    return this.list[(this.head - 1 - age + this.list.length) % this.list.length]
  }
}

export function divergence(a: Float64Array, b: Float64Array) {
  let d = 0
  for (let i = 0; i < a.length; i += 6) for (let j = 0; j < 3; j++) d += (a[i + j] - b[i + j]) ** 2
  return Math.sqrt(d / (a.length / 6))
}

export class Simulation {
  system: System
  a: Solver
  b?: Solver
  trails = [new History(), new History()]
  tick = 0
  dt: number
  credit = 0
  error = ''
  points: { time: number; value: number }[] = []
  private stride = 6
  constructor(system: System, tolerance = 1e-11, delta?: number) {
    this.system = system
    this.a = new Solver(system.bodies, system.G, tolerance)
    this.dt = system.cycle / samples
    if (delta !== undefined) {
      const other = structuredClone(system.bodies)
      other[0].position[0] += delta
      this.b = new Solver(other, system.G, tolerance)
      this.trails[1].push(this.b.state)
      this.points.push({ time: 0, value: this.distance })
    } else if (system.history) {
      // Integrate a separate solution backwards. Only the resulting positions
      // enter the trail buffer. The live state always begins at the catalog epoch.
      const back = new Solver(system.bodies, system.G, tolerance)
      const prior = []
      for (let n = 0; n < Math.round(samples * system.history); n++) {
        back.advance(-this.dt)
        prior.push(back.state.slice())
      }
      for (const state of prior.reverse()) this.trails[0].push(state)
    }
    this.trails[0].push(this.a.state)
  }
  get time() {
    return this.tick * this.dt
  }
  get distance() {
    return this.b ? divergence(this.a.state, this.b.state) : 0
  }
  step() {
    if (this.error) return
    try {
      for (const solver of this.b ? [this.a, this.b] : [this.a]) {
        solver.advance(this.dt)
        const { energy, kinetic, potential } = solver.initial
        if (Math.abs(solver.measure().energy - energy) > 3e-5 * (kinetic - potential))
          throw Error(
            'Energy drift exceeded the safety limit. Try a tighter tolerance or a less extreme start.',
          )
      }
    } catch (e) {
      this.a.state.set(this.trails[0].get(0))
      this.b?.state.set(this.trails[1].get(0))
      this.error = (e as Error).message
      return
    }
    this.tick++
    // An unstable solution can lose periodicity while still conserving energy.
    // Never silently rewind it or force the state back onto the catalog curve.
    if (!this.b && this.system.period && this.tick % samples === 0) {
      const initial = pack(this.system.bodies)
      if (this.a.state.some((x, i) => Math.abs(x - initial[i]) > 1e-3))
        this.error =
          'This orbit has drifted from the published periodic state. Restart or tighten the tolerance.'
    }
    this.trails[0].push(this.a.state)
    if (this.b) {
      this.trails[1].push(this.b.state)
      if (this.tick % this.stride === 0) {
        this.points.push({ time: this.time, value: this.distance })
        if (this.points.length > 1200) {
          this.points = this.points.filter((_, i) => i % 2 === 0)
          this.stride *= 2
        }
      }
    }
  }
  // The accumulator retains fractional ticks. Never increase the physics step
  // because a frame was late. Excess work under sustained load slows playback.
  advance(seconds: number, speed: number) {
    const rate = this.system.rate ?? this.system.cycle / 28
    this.credit += (seconds * speed * rate) / this.dt
    const count = Math.min(Math.floor(this.credit + 1e-9), 150)
    this.credit -= count
    for (let i = 0; i < count && !this.error; i++) this.step()
  }
}
