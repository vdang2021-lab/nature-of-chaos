import { barycentric, type Vec } from '../physics/gravity.ts'
import { palette, solarG, type System } from './systems.ts'

const key = 'the-nature-of-chaos.v1'
export function custom(input: System, name: string): System {
  const bodies = input.bodies
  if (
    !Array.isArray(bodies) ||
    bodies.length !== 3 ||
    !bodies.some((b) => b.mass > 0) ||
    !bodies.every(
      (b) =>
        Number.isFinite(b.mass) &&
        b.mass >= 0 &&
        b.mass <= 1e8 &&
        [b.position, b.velocity].every(
          (v) =>
            Array.isArray(v) &&
            v.length === 3 &&
            v.every((x) => Number.isFinite(x) && Math.abs(x) <= 1e8),
        ),
    )
  )
    throw Error(
      'Enter three finite 3D states and nonnegative masses. At least one mass must be positive.',
    )
  if (
    ![1, solarG].includes(input.G) ||
    !(input.cycle > 0 && input.cycle < 1e8) ||
    !Number.isFinite(input.cycle)
  )
    throw Error('Unsupported units or time scale.')
  for (let i = 0; i < 3; i++)
    for (let j = 0; j < i; j++)
      if (Math.hypot(...bodies[i].position.map((x, d) => x - bodies[j].position[d])) < 1e-10)
        throw Error('Separate the bodies before starting the simulation.')
  const scale = Math.max(...barycentric(bodies).map((b) => Math.hypot(...b.position)), 1e-8) * 1.15
  return {
    id: 'custom',
    name: name.trim().slice(0, 54) || 'Untitled system',
    category: 'Custom system',
    summary: 'An experiment from your laboratory.',
    details:
      'Edit any initial position, mass or velocity in the Laboratory. Reset returns to the last applied values.',
    model:
      'User-defined Cartesian initial conditions. Unverified motion, with point masses and no softening.',
    cycle: input.cycle,
    G: input.G,
    radius: scale,
    scale,
    sources: [],
    bodies: bodies.map((b, i) => ({
      name: typeof b.name === 'string' ? b.name.slice(0, 32) : 'Body ' + 'ABC'[i],
      mass: b.mass,
      position: [...b.position],
      velocity: [...b.velocity],
      color: palette[i],
    })),
  }
}
export function randomSystem(seed: string): System {
  let state = 2166136261
  for (const c of seed) state = Math.imul(state ^ c.charCodeAt(0), 16777619)
  const rnd = () => (state = (Math.imul(1664525, state) + 1013904223) >>> 0) / 4294967296
  const bodies = palette.map((color, i) => {
    const theta = (i * 2 * Math.PI) / 3 + rnd() * 0.7,
      r = 0.6 + rnd() * 0.6,
      v = 0.4 + 0.5 * rnd()
    return {
      name: 'Body ' + 'ABC'[i],
      color,
      mass: 0.3 + 1.3 * rnd(),
      position: [r * Math.cos(theta), r * Math.sin(theta), rnd() * 0.5 - 0.25] as Vec,
      velocity: [-v * Math.sin(theta), v * Math.cos(theta), rnd() * 0.4 - 0.2] as Vec,
    }
  })
  return custom({ bodies: barycentric(bodies), G: 1, cycle: 8 } as System, 'Seed ' + seed)
}
export function saved(): System[] {
  try {
    return JSON.parse(localStorage.getItem(key) || '[]').map((s: System) => custom(s, s.name))
  } catch {
    return []
  }
}
export function save(s: System) {
  localStorage.setItem(key, JSON.stringify([...saved().filter((o) => o.name !== s.name), s]))
}
export function forget(name: string) {
  localStorage.setItem(key, JSON.stringify(saved().filter((o) => o.name !== name)))
}
