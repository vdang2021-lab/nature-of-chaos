import { barycentric, type Particle, type Vec } from '../physics/gravity.ts'
import { Solver } from '../physics/integrator.ts'

export type Body = Particle & {
  name: string
  color: string
  radius?: number
  kind?: 'star' | 'planet' | 'moon' | 'probe'
}
export type Frame = 'Inertial' | 'Barycentric' | 'Rotating' | 'Body 1' | 'Body 2' | 'Body 3'
export type System = {
  id: string
  name: string
  category:
    | 'Mathematical solution'
    | 'Astronomical system'
    | 'Spaceflight application'
    | 'Numerical experiment'
    | 'Custom system'
  summary: string
  details: string
  model: string
  sources: [string, string][]
  bodies: Body[]
  cycle: number
  period?: number
  radius: number
  G: number
  scale: number
  rate?: number
  frame?: Frame
  track?: number
  tilt?: number
  rotation?: number
  history?: number
}
const TAU = Math.PI * 2
const amber = '#ffa451',
  ice = '#72bcff',
  lilac = '#bf92ff'
export const palette = [amber, ice, lilac]
const li: [string, string] = ['Li & Liao · initial conditions, 2017', 'https://arxiv.org/pdf/1705.00527']
const families: [string, string] = [
  'Šuvakov & Dmitrašinović · orbit families, 2013',
  'https://arxiv.org/abs/1303.0181',
]
const jpl: [string, string] = [
  'JPL · astrodynamic parameters',
  'https://ssd.jpl.nasa.gov/astro_par.html',
]
function body(
  name: string,
  mass: number,
  color: string,
  position: Vec,
  velocity: Vec,
  radius?: number,
  kind: Body['kind'] = 'star',
): Body {
  return { name, mass, color, position, velocity, radius, kind }
}
function orbit(
  id: string,
  name: string,
  x: number,
  y: number,
  period: number,
  radius: number,
  summary: string,
  details: string,
  rotation = 0,
): System {
  return {
    id,
    name,
    category: 'Mathematical solution',
    summary,
    details,
    period,
    cycle: period,
    radius,
    G: 1,
    scale: 1,
    rotation,
    history: id === 'eight' ? 0.43 : 1,
    model:
      'Planar, equal unit masses. Positions start at −1, +1 and 0 along x. The outer pair share a velocity, and the middle mass moves twice as fast in the opposite direction. Finite precision can eventually disrupt unstable orbits.',
    sources:
      id === 'eight'
        ? [
            ['Moore · numerical discovery, 1993', 'https://doi.org/10.1103/PhysRevLett.70.3675'],
            ['Chenciner & Montgomery · proof, 2000', 'https://arxiv.org/abs/math/0011268'],
            li,
          ]
        : [families, li],
    bodies: [
      body('Body A', 1, amber, [-1, 0, 0], [x, y, 0]),
      body('Body B', 1, ice, [1, 0, 0], [x, y, 0]),
      body('Body C', 1, lilac, [0, 0, 0], [-2 * x, -2 * y, 0]),
    ],
  }
}
const triangle = Math.sqrt(3) ** -0.5
const math: System[] = [
  orbit(
    'eight',
    'Figure Eight',
    0.3471168881,
    0.5327249454,
    6.3259139829,
    1.09,
    'Three equal masses chase one another along a single figure-eight path.',
    'Each body arrives at the same place a third of a period after its neighbor. When one passes through the crossing, the other two are on opposite sides. Watch the direction of motion reverse from one lobe to the next. The total angular momentum is zero.\nCris Moore found the orbit numerically. In 2000, Alain Chenciner and Richard Montgomery proved that such a collision-free path exists by minimizing the action.',
    0.055,
  ),
  {
    id: 'triangle',
    name: 'Lagrange Triangle',
    category: 'Mathematical solution',
    G: 1,
    radius: 1.16,
    scale: 1,
    tilt: 0.6,
    cycle: TAU / triangle,
    period: TAU / triangle,
    history: 0.42,
    summary: 'An equilateral triangle turns without changing its shape.',
    details:
      'At each vertex, the pulls from the other two bodies add to an inward acceleration. The right sideways velocity keeps the distance between every pair constant. Switch to the rotating frame and the three bodies appear to stand still.',
    model:
      'Exact circular starting condition with three unit masses on a unit circle. Angular speed squared is G times total mass divided by the side length cubed. This equal-mass configuration is unstable to perturbations, including accumulated roundoff.',
    sources: [
      [
        'Moeckel · central configurations',
        'https://www.scholarpedia.org/article/Central_configurations',
      ],
    ],
    bodies: palette.map((color, i) => {
      const a = (TAU * i) / 3 + 0.2,
        x = Math.cos(a),
        y = Math.sin(a)
      return body('Body ' + 'ABC'[i], 1, color, [x, y, 0], [-triangle * y, triangle * x, 0])
    }),
  },
  orbit(
    'butterfly',
    'Butterfly I',
    0.3068934205,
    0.125506567,
    6.2346748391,
    1.19,
    'Tight turns fold three paths into a pair of wings.',
    'Watch the speeds near the center. During a close pass, gravitational potential energy becomes kinetic energy and the two bodies turn sharply. Shorter integration steps resolve those turns. The result is one of the periodic families reported in 2013.',
    0.24,
  ),
  orbit(
    'yin',
    'Yin–Yang I b',
    0.2827020949,
    0.3272089716,
    10.9633031497,
    1.25,
    'Sweeping arcs give way to exceptionally close encounters.',
    'The label identifies one member of a family with similar topology. Two paths can cross in space without the bodies occupying the crossing at the same time. Look at the nearest separation in Diagnostics as each pair swings by.',
    -0.16,
  ),
  orbit(
    'goggles',
    'Goggles',
    0.0833000718,
    0.1278892555,
    10.4648495256,
    1.12,
    'A pair of narrow loops emerges from a nearly radial fall.',
    'All three masses start in a straight line. Their small sideways velocities prevent a head-on collapse. Follow one color through the center, then compare the shape drawn by the other bodies over a full period.',
    0.32,
  ),
  orbit(
    'moth',
    'Moth I',
    0.4644451728,
    0.3960600146,
    14.8943051743,
    1.58,
    'Three interlaced orbits form a broad, winged pattern.',
    'Periodicity belongs to the entire state. A return to the same outline is not enough. The position and velocity of every labeled body must recur together. This numerical solution takes more than twice the period of the Figure Eight in these units.',
    -0.23,
  ),
]

// AU, Julian years, solar masses. Jacobi elements are converted to
// Cartesian relative positions and velocities at an apsis, then recentered.
const AU = 149597870.7,
  solarGM = 132712440041.279419
export const solarG = (solarGM * (365.25 * 86400) ** 2) / AU ** 3
const earth = 398600.435507 / solarGM,
  moon = 4902.800118 / solarGM,
  rs = 695700 / AU
function apsis(a: number, e: number, mass: number, angle: number, inc = 0): [Vec, Vec] {
  const c = Math.cos(angle),
    s = Math.sin(angle),
    r = a * (1 - e),
    v = Math.sqrt((solarG * mass * (1 + e)) / r)
  return [
    [r * c, r * s, 0],
    [-v * s * Math.cos(inc), v * c * Math.cos(inc), v * Math.sin(inc)],
  ]
}
function binary(first: Body, second: Body, a: number, e: number, angle: number, inc = 0) {
  ;[second.position, second.velocity] = apsis(a, e, first.mass + second.mass, angle, inc)
  return barycentric([first, second])
}
const star = (name: string, m: number, col: string, r: number) =>
  body(name, m, col, [0, 0, 0], [0, 0, 0], r * rs)
const inner = binary(
  star('Earth', earth, ice, 6371 / 695700),
  star('Moon', moon, '#d0d4e7', 1737.4 / 695700),
  384400 / AU,
  0.0549,
  0.68,
  0.0898,
)
inner[0].kind = 'planet'
inner[1].kind = 'moon'
const sun = star('Sun', 1, amber, 1)
const earthSystem = barycentric([
  sun,
  ...inner.map((p) => ({
    ...p,
    position: [p.position[0] + 1, p.position[1], p.position[2]] as Vec,
    velocity: [
      p.velocity[0],
      p.velocity[1] + Math.sqrt(solarG * (1 + earth + moon)),
      p.velocity[2],
    ] as Vec,
  })),
])
const ab = binary(
  star('Alpha Cen A', 1.1055, '#ffe0a6', 1.2234),
  star('Alpha Cen B', 0.9373, '#ffa16a', 0.8632),
  23.545,
  0.5208,
  0.45,
)
const kepler = binary(
  star('Kepler-16 A', 0.6897, amber, 0.6489),
  star('Kepler-16 B', 0.20255, '#ff7452', 0.22623),
  0.22431,
  0.15944,
  -0.45,
)
const mu = earth / (1 + earth),
  n = Math.sqrt(solarG * (1 + earth)),
  probeX = 1.011206508807145
export const l2x = 1.01003411642221
const astronomy: System[] = [
  {
    id: 'moon',
    name: 'Sun · Earth · Moon',
    category: 'Astronomical system',
    G: solarG,
    cycle: 27.32 / 365.25,
    radius: 0.0032,
    scale: 1.003,
    frame: 'Body 2',
    history: 1,
    summary: 'The Sun pulls a little differently on Earth and on the Moon.',
    details:
      'This difference in acceleration perturbs the lunar ellipse. In the Earth-centered view the Sun is far outside the frame. Select the whole system in Camera to see the scale of the trip around the Sun.',
    model:
      'Idealized, epoch-free start. The Earth–Moon barycenter starts on a circular orbit at 1 AU. The Moon starts at perigee with a = 384,400 km, e = 0.0549, inclination 5.145°. All three gravitate.',
    sources: [
      jpl,
      ['NASA · Moon fact sheet', 'https://nssdc.gsfc.nasa.gov/planetary/factsheet/moonfact.html'],
    ],
    bodies: earthSystem,
  },
  {
    id: 'kepler',
    name: 'Kepler-16',
    category: 'Astronomical system',
    G: solarG,
    cycle: 0.627,
    radius: 0.83,
    scale: 0.83,
    history: 0.94,
    tilt: 0.85,
    summary: 'A planet circles two stars, carrying two suns across its sky.',
    details:
      'Kepler-16 b follows a circumbinary orbit. During one trip around the pair, the stars complete more than five revolutions about each other. A distant planet feels their combined pull and a smaller changing tug as they revolve.',
    model:
      'Idealized coplanar periapses, without an observing epoch. Inner a = 0.22431 AU, e = 0.15944. Outer a = 0.7048 AU, e = 0.00685. The planet has about 0.333 Jupiter masses.',
    sources: [
      ['Doyle et al. · Kepler-16, 2011', 'https://arxiv.org/abs/1109.3432'],
      ['Georgakarakos & Eggl · orbital elements', 'https://doi.org/10.1088/0004-637X/802/2/94'],
    ],
    bodies: barycentric([
      ...kepler,
      body(
        'Kepler-16 b',
        0.000318,
        ice,
        ...apsis(0.7048, 0.00685, 0.6897 + 0.20255 + 0.000318, 1.1),
        (0.7538 * 71492) / AU,
        'planet',
      ),
    ]),
  },
  {
    id: 'alpha',
    name: 'Alpha Centauri',
    category: 'Astronomical system',
    G: solarG,
    cycle: 79.93,
    radius: 25,
    scale: 13400,
    history: 0.93,
    track: -2,
    summary: 'A close binary and a distant red dwarf form a hierarchical triple.',
    details:
      'Alpha Centauri A and B take about 80 years to orbit each other. Proxima takes roughly half a million years to travel around the pair. Switch to the whole system in Camera to see why it barely moves on the inner binary’s clock.',
    model:
      'Illustrative orientation and phases. The inner pair starts at periapsis with a = 23.545 AU, e = 0.5208. Proxima starts at apoapsis with a ≈ 8,700 AU, e ≈ 0.5 and a 30° relative inclination. The outer elements have substantial observational uncertainties.',
    sources: [
      ['Kervella et al. · inner binary', 'https://www.aanda.org/articles/aa/pdf/2016/10/aa29201-16.pdf'],
      ['Kervella et al. · Proxima’s orbit', 'https://arxiv.org/abs/1611.03495'],
    ],
    bodies: barycentric([
      ...ab,
      body('Proxima', 0.1221, '#ff735a', ...apsis(8700, -0.5, 2.1649, 2.9, Math.PI / 6), 0.1542 * rs),
    ]),
  },
  {
    id: 'webb',
    name: 'Webb & Sun–Earth L2',
    category: 'Spaceflight application',
    G: solarG,
    cycle: 3.10032095152968 / n,
    radius: 0.0087,
    scale: 1.1,
    frame: 'Rotating',
    track: -3,
    tilt: 0.85,
    history: 0.96,
    summary: 'Follow an unpowered test flight around the Sun–Earth L2 region.',
    details:
      'Webb orbits the Sun near L2, roughly 1.5 million kilometers beyond Earth. L2 has no mass. It marks a balance in the rotating frame, where solar and terrestrial gravity supply the acceleration needed to keep pace with Earth.\nThis example halo is unstable. Small errors grow, and the real mission makes course corrections. Zoom out for all five equilibrium points.',
    model:
      'Circular restricted model. The third body has zero mass. Its illustrative halo was found by numerical shooting, with no station-keeping, Moon or radiation pressure. It is not Webb’s ephemeris.',
    sources: [
      jpl,
      ['NASA · Webb’s orbit', 'https://science.nasa.gov/mission/webb/orbit/'],
      ['JPL · restricted model', 'https://ssd.jpl.nasa.gov/tools/periodic_orbits.html'],
    ],
    bodies: [
      body('Sun', 1, amber, [-mu, 0, 0], [0, -n * mu, 0], rs),
      body('Earth', earth, ice, [1 - mu, 0, 0], [0, n * (1 - mu), 0], 6371 / AU, 'planet'),
      body(
        'Test probe',
        0,
        lilac,
        [probeX, 0, 0.0015],
        [0, n * (probeX - 0.0092445560990953), 0],
        undefined,
        'probe',
      ),
    ],
  },
]

function encounter() {
  const w = Math.sqrt(1.02)
  const start = barycentric([
    body('Primary', 1, amber, [0, 0, 0], [0, 0, 0]),
    body('Companion', 0.02, ice, [1, 0, 0], [0, w, 0]),
    body('Traveler', 0, lilac, [1, -0.05, 0], [1.46, w, 0], undefined, 'probe'),
  ])
  const solver = new Solver(start, 1, 1e-13)
  solver.advance(-0.72)
  return start.map((b, i) => ({
    ...b,
    position: Array.from(solver.state.slice(6 * i, 6 * i + 3)) as Vec,
    velocity: Array.from(solver.state.slice(6 * i + 3, 6 * i + 6)) as Vec,
  }))
}

const experiments: System[] = [
  {
    id: 'burrau',
    name: 'Pythagorean Triple',
    category: 'Numerical experiment',
    G: 1,
    cycle: 12,
    rate: 1.3,
    radius: 3.9,
    scale: 3.9,
    summary: 'Three bodies fall from rest toward a sequence of violent encounters.',
    details:
      'The masses are 3, 4 and 5, each opposite a side of the same length. As pairs form and break apart they exchange energy. The benchmark trajectory eventually ejects the lightest body, leaving a tight binary. Compare nearby starts in Chaos.',
    model:
      'Burrau’s planar Pythagorean problem. Point particles start from rest. Individual close encounters can amplify numerical errors, so late-time outcomes should be checked across tolerances.',
    sources: [
      [
        'Szebehely & Peters · the complete solution, 1967',
        'https://adsabs.harvard.edu/pdf/1967AJ.....72..876S',
      ],
    ],
    bodies: [
      body('Body A', 3, amber, [1, 3, 0], [0, 0, 0]),
      body('Body B', 4, ice, [-2, -1, 0], [0, 0, 0]),
      body('Body C', 5, lilac, [1, -1, 0], [0, 0, 0]),
    ],
  },
  {
    id: 'assist',
    name: 'Gravity Assist',
    category: 'Numerical experiment',
    G: 1,
    cycle: 2.4,
    rate: 0.15,
    radius: 1.45,
    scale: 1.45,
    summary: 'A light traveler swings behind a moving companion and gains orbital energy.',
    details:
      'The flyby bends the traveler’s velocity in the companion’s frame. Add the companion’s own orbital motion and that turn can give the traveler extra energy in the barycentric frame. Follow the violet probe at t ≈ 0.72. Its orbital energy increases through the encounter, then its speed falls as it climbs away from the primary.',
    model:
      'Constructed restricted flyby in unitless coordinates. A massless probe passes a companion of mass 0.02 at a distance of 0.05. Initial conditions were integrated back from the encounter.',
    sources: [
      [
        'NASA · a gravity assist primer',
        'https://science.nasa.gov/learn/basics-of-space-flight/primer/',
      ],
    ],
    bodies: encounter(),
  },
]
export const systems = [...math, ...astronomy, ...experiments]
export const defaultSystem = systems[0]
export const chaotic = experiments[0]
export const units = (s: System) => (s.G === solarG ? ['AU', 'yr', 'M☉'] : ['LU', 'TU', 'MU'])
