export type Vec = [number, number, number]
export interface Particle {
  mass: number
  position: Vec
  velocity: Vec
}

export function pack(bodies: Particle[]) {
  return new Float64Array(bodies.flatMap((b) => [...b.position, ...b.velocity]))
}

export function weightedMean(s: Float64Array, masses: number[], offset = 0): Vec {
  const a: Vec = [0, 0, 0]
  let m = 0
  masses.forEach((mass, i) => {
    m += mass
    for (let d = 0; d < 3; d++) a[d] += mass * s[6 * i + offset + d]
  })
  return [a[0] / m, a[1] / m, a[2] / m]
}

export function barycentric<T extends Particle>(bodies: T[]): T[] {
  const s = pack(bodies),
    masses = bodies.map((b) => b.mass)
  const p = weightedMean(s, masses),
    v = weightedMean(s, masses, 3)
  return bodies.map((b) => ({
    ...b,
    position: b.position.map((x, d) => x - p[d]) as Vec,
    velocity: b.velocity.map((x, d) => x - v[d]) as Vec,
  }))
}

export function invariants(s: Float64Array, m: number[], G: number) {
  const momentum: Vec = [0, 0, 0],
    angular: Vec = [0, 0, 0]
  let kinetic = 0,
    potential = 0,
    separation = Infinity
  for (let i = 0; i < m.length; i++) {
    const k = i * 6
    for (let d = 0; d < 3; d++) {
      const v = s[k + 3 + d],
        a = (d + 1) % 3,
        b = (d + 2) % 3
      kinetic += (m[i] * v * v) / 2
      momentum[d] += m[i] * v
      angular[d] += m[i] * (s[k + a] * s[k + 3 + b] - s[k + b] * s[k + 3 + a])
    }
    for (let j = 0; j < i; j++) {
      const l = 6 * j,
        r = Math.hypot(s[k] - s[l], s[k + 1] - s[l + 1], s[k + 2] - s[l + 2])
      separation = Math.min(separation, r)
      potential -= (G * m[i] * m[j]) / r
    }
  }
  return {
    energy: kinetic + potential,
    kinetic,
    potential,
    momentum,
    angular,
    separation,
    com: weightedMean(s, m),
  }
}

// The same inverse-square model applies to massless tracers. Each pair contributes
// to both accelerations, without dividing by the receiving particle's mass.
export function derivative(s: Float64Array, out: Float64Array, m: number[], G: number) {
  out.fill(0)
  let limit2 = Infinity
  for (let i = 0; i < m.length; i++) {
    const a = 6 * i
    out[a] = s[a + 3]
    out[a + 1] = s[a + 4]
    out[a + 2] = s[a + 5]
    for (let j = 0; j < i; j++) {
      if (m[i] + m[j] === 0) continue
      const b = 6 * j,
        x = s[b] - s[a],
        y = s[b + 1] - s[a + 1],
        z = s[b + 2] - s[a + 2]
      const r2 = x * x + y * y + z * z
      if (!(r2 > 0)) throw Error('Point masses coincided. Reset or separate the initial positions.')
      const f = G / (r2 * Math.sqrt(r2))
      const dx = s[b + 3] - s[a + 3],
        dy = s[b + 4] - s[a + 4],
        dz = s[b + 5] - s[a + 5]
      limit2 = Math.min(limit2, 1 / (f * (m[i] + m[j])), r2 / (dx * dx + dy * dy + dz * dz))
      const fi = f * m[j],
        fj = f * m[i]
      out[a + 3] += fi * x
      out[a + 4] += fi * y
      out[a + 5] += fi * z
      out[b + 3] -= fj * x
      out[b + 4] -= fj * y
      out[b + 5] -= fj * z
    }
  }
  return 0.16 * Math.sqrt(limit2)
}
