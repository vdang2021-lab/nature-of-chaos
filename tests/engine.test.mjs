import { test } from 'node:test'
import assert from 'node:assert/strict'
import { Solver } from '../src/physics/integrator.ts'
import { derivative, pack, barycentric } from '../src/physics/gravity.ts'
import { Simulation, samples } from '../src/physics/simulation.ts'
import { transform, libration } from '../src/physics/frames.ts'
import { systems, defaultSystem, chaotic, l2x } from '../src/data/systems.ts'
import { randomSystem, custom } from '../src/data/custom.ts'

const error = (x, y) => Math.max(...x.map((v, i) => Math.abs(v - y[i])))
const origin = { mass: 1, position: [0, 0, 0], velocity: [0, 0, 0] }
function kepler(e, tol) {
  const r = 1 + e
  const z = new Solver(
    [origin, { mass: 0, position: [r, 0, 0], velocity: [0, Math.sqrt((1 - e) / r), 0] }],
    1,
    tol,
  )
  const start = z.state.slice()
  z.advance(Math.PI)
  const peri = error(z.state.subarray(6), [-(1 - e), 0, 0, 0, -Math.sqrt((1 + e) / (1 - e)), 0])
  z.advance(Math.PI)
  return { res: error(z.state, start), peri, steps: z.accepted }
}
test('3D inverse-square pair, action and reaction, no softening', () => {
  const out = new Float64Array(12)
  derivative(pack([origin, { mass: 3, position: [2, -1, 2], velocity: [0, 0, 0] }]), out, [1, 3], 2)
  assert.ok(error(out, [0, 0, 0, 4 / 9, -2 / 9, 4 / 9, 0, 0, 0, -4 / 27, 2 / 27, -4 / 27]) < 1e-15)
})
for (const e of [0, 0.65, 0.975, 0.999])
  test('Kepler orbit, e = ' + e, () => {
    const { res, peri, steps } = kepler(e, 1e-11)
    console.log('e =', e, 'return', res, 'periapsis', peri, 'substeps', steps)
    assert.ok(res < 2e-8)
    assert.ok(peri < (e > 0.98 ? 2e-4 : e > 0.9 ? 2e-7 : 2e-9))
    if (e > 0.9) assert.ok(steps > 750)
  })
test('convergence with tighter local tolerances', () => {
  const residuals = [1e-7, 1e-9, 1e-11, 1e-13].map((t) => kepler(0.65, t).res)
  console.log('tolerance sweep', residuals)
  for (let i = 1; i < residuals.length; i++) assert.ok(residuals[i] < residuals[i - 1] * 0.15)
})
test('two finite masses on a circular orbit with center-of-mass drift', () => {
  const s = barycentric([origin, { mass: 2, position: [1, 0, 0], velocity: [0, Math.sqrt(3), 0] }])
  for (const b of s) b.velocity[2] = 0.5
  const z = new Solver(s),
    t = (2 * Math.PI) / Math.sqrt(3)
  const target = z.state.slice()
  target[2] = target[8] = t * 0.5
  z.advance(t)
  assert.ok(error(z.state, target) < 1e-9)
  assert.ok(error(z.measure().com, [0, 0, 0.5 * t]) < 1e-13)
  assert.ok(error(z.measure().momentum, [0, 0, 1.5]) < 1e-13)
})
for (const s of systems.filter((s) => s.period))
  test(s.name + ' · full-state return and invariants', () => {
    const z = new Solver(s.bodies, s.G),
      start = z.state.slice(),
      init = z.initial
    let E = 0,
      P = 0,
      L = 0,
      R = 0
    for (let j = 0; j < samples; j++) {
      z.advance(s.period / samples)
      const d = z.measure()
      E = Math.max(E, Math.abs((d.energy - init.energy) / init.energy))
      P = Math.max(P, error(d.momentum, init.momentum))
      L = Math.max(L, error(d.angular, init.angular))
      R = Math.max(R, error(d.com, init.com))
    }
    const res = error(z.state, start)
    console.log(s.name, ...[res, E, P, L, R].map((x) => x.toExponential(3)), z.accepted)
    assert.ok(res < 5e-8 && E < 1e-8 && P < 1e-10 && L < 1e-9 && R < 1e-10)
  })
test('centered, inertial and rotating transformations', () => {
  const z = new Solver(defaultSystem.bodies)
  z.advance(1)
  const body = transform(z.state, z.masses, 'Body 2'),
    rot = transform(z.state, z.masses, 'Rotating')
  assert.deepEqual(body(1), [0, 0, 0])
  assert.ok(Math.abs(rot(1)[1] - rot(0)[1]) < 1e-14)
  assert.ok(error(transform(z.state, z.masses, 'Inertial')(1), z.state.slice(6, 9)) < 1e-15)
})
test('restricted model, five equilibrium points, halo closure and zero backreaction', () => {
  const s = systems.find((s) => s.id === 'webb'),
    z = new Solver(s.bodies, s.G),
    pair = new Solver(s.bodies.slice(0, 2), s.G)
  const mu = z.masses[1] / (z.masses[0] + z.masses[1])
  const points = libration(mu)
  assert.ok(Math.abs(points[1][0] - l2x) < 1e-12)
  for (const [x, y] of points) {
    const r1 = Math.hypot(x + mu, y),
      r2 = Math.hypot(x - 1 + mu, y)
    assert.ok(
      Math.hypot(
        x - ((1 - mu) * (x + mu)) / r1 ** 3 - (mu * (x - 1 + mu)) / r2 ** 3,
        y - ((1 - mu) * y) / r1 ** 3 - (mu * y) / r2 ** 3,
      ) < 1e-12,
    )
  }
  const pos = () => transform(z.state, z.masses, 'Rotating')(2),
    start = pos()
  for (let j = 0; j < samples; j++) {
    z.advance(s.cycle / samples)
    pair.advance(s.cycle / samples)
  }
  console.log('halo position return (AU)', error(pos(), start))
  assert.ok(error(pos(), start) < 1e-10)
  assert.ok(error(pair.state, z.state) < 1e-12)
})
test('constructed flyby gains specific inertial orbital energy', () => {
  const s = systems.find((s) => s.id === 'assist'),
    z = new Solver(s.bodies)
  const energy = () => {
    const v = z.state
    return (
      0.5 * (v[15] ** 2 + v[16] ** 2) -
      z.masses
        .slice(0, 2)
        .reduce((u, m, i) => u + m / Math.hypot(v[12] - v[6 * i], v[13] - v[6 * i + 1]), 0)
    )
  }
  assert.ok(energy() < 0)
  z.advance(0.72)
  assert.ok(Math.abs(Math.hypot(z.state[12] - z.state[6], z.state[13] - z.state[7]) - 0.05) < 1e-9)
  z.advance(0.72)
  assert.ok(energy() > 0.4)
})
test('deterministic clock across 30 and 144 fps, reset and trail prehistory', () => {
  const a = new Simulation(defaultSystem),
    b = new Simulation(defaultSystem)
  assert.equal(a.time, 0)
  assert.deepEqual(a.a.state, pack(defaultSystem.bodies))
  for (let i = 0; i < 30 * 7; i++) a.advance(1 / 30, 1)
  for (let i = 0; i < 144 * 7; i++) b.advance(1 / 144, 1)
  assert.equal(a.tick, 450)
  assert.equal(a.tick, b.tick)
  assert.deepEqual(a.a.state, b.a.state)
  assert.deepEqual(a.trails[0].get(0), a.a.state)
})
test('synchronized chaos runs are identical at zero offset and diverge with perturbation', () => {
  const a = new Simulation(chaotic, 1e-11, 0),
    b = new Simulation(chaotic, 1e-11, 0.001)
  for (let i = 0; i < 6600; i++) {
    a.step()
    b.step()
  }
  console.log('Burrau RMS at time', b.time, b.distance)
  assert.equal(a.distance, 0)
  assert.equal(a.time, b.time)
  assert.equal(b.error, '')
  assert.ok(b.distance > 0.1)
  assert.deepEqual(a.a.state, b.a.state)
  assert.equal(a.trails[0].list.length, 3600)
})
test('all catalog entries initialize and advance without invalid numbers', () => {
  for (const s of systems) {
    const sim = new Simulation(s)
    for (let j = 0; j < samples; j++) sim.step()
    assert.equal(sim.error, '')
    assert.ok(sim.a.state.every(Number.isFinite))
  }
})
test('singular starts are rejected and radial collision stops at last good sample', () => {
  assert.throws(() => new Solver([origin, origin]))
  const s = structuredClone(defaultSystem)
  s.history = 0
  s.bodies = [origin, { ...origin, position: [1, 0, 0] }]
  const sim = new Simulation(s)
  for (let j = 0; j < 400 && !sim.error; j++) sim.step()
  assert.ok(sim.error)
  assert.ok(sim.a.state.every(Number.isFinite))
  assert.deepEqual(sim.a.state, sim.trails[0].get(0))
})
test('seed reproducibility and untrusted custom input', () => {
  assert.deepEqual(randomSystem('34'), randomSystem('34'))
  assert.notDeepEqual(randomSystem('34'), randomSystem('43'))
  const s = structuredClone(defaultSystem)
  s.bodies[0].mass = -1
  assert.throws(() => custom(s, 'bad'))
  assert.throws(() => custom({ bodies: [] }, 'bad'))
})
test('discovery filters and ranks reproducible candidates, then rechecks with tighter integration', async () => {
  const { scan } = await import('../src/physics/search.ts')
  const list = scan('314159', 32)
  assert.equal(list.length, 3)
  assert.deepEqual(list, scan('314159', 32))
  for (let i = 0; i < 3; i++) {
    const c = list[i],
      s = new Solver(c.bodies, 1, 1e-12)
    const y = s.state.slice()
    for (let j = 0; j < 500; j++) s.advance(c.returnTime / 500)
    const score = Math.sqrt(s.state.reduce((a, v, d) => a + (v - y[d]) ** 2, 0) / 3)
    assert.ok(Math.abs(score - c.residual) < 0.002)
    if (i) assert.ok(c.residual >= list[i - 1].residual)
  }
})
test('catalog drift guard stops a corrupted orbit instead of forcing a return', () => {
  const sim = new Simulation(defaultSystem)
  // Rotate all initial velocities. Total kinetic energy stays the same.
  for (let i = 3; i < 18; i += 6) {
    const x = sim.a.state[i],
      y = sim.a.state[i + 1]
    sim.a.state[i] = 0.8 * x - 0.6 * y
    sim.a.state[i + 1] = 0.6 * x + 0.8 * y
  }
  for (let i = 0; i < samples; i++) sim.step()
  assert.match(sim.error, /drifted/)
  assert.ok(error(sim.a.state, pack(defaultSystem.bodies)) > 0.001)
})
