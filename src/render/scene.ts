import type { Session } from '../session.ts'
import { libration, transform } from '../physics/frames.ts'
import type { Vec } from '../physics/gravity.ts'
import { samples } from '../physics/simulation.ts'
import { projection, type Screen } from './camera.ts'
import { drawBody } from './bodies.ts'
import { Sky } from './sky.ts'
import { trail } from './trails.ts'
import { field } from './fields.ts'
import { tau, type Ctx } from './light.ts'
import { l2x } from '../data/systems.ts'

function focus(p: Vec[], target: number, m: number[]): Vec {
  if (target >= 0) return p[target]
  if (target === -2) return p[0].map((x, i) => (x * m[0] + p[1][i] * m[1]) / (m[0] + m[1])) as Vec
  if (target === -3) return [p[1][0] + (l2x - 1 + m[1] / (m[0] + m[1])) * 0.57, 0, 0]
  return [0, 0, 0]
}
const offset = (a: Vec, b: Vec) => Math.hypot(a[0] - b[0], a[1] - b[1], a[2] - b[2])

export class Scene {
  ctx: Ctx
  sky = new Sky()
  hit: { x: number; y: number; r: number; i: number }[] = []
  constructor(canvas: HTMLCanvasElement) {
    this.ctx = canvas.getContext('2d', { alpha: false })!
  }
  draw(app: Session, now: number) {
    const { ctx: c } = this
    const { sim, system, camera: cam, layer, quality } = app
    const w = c.canvas.clientWidth,
      h = c.canvas.clientHeight
    const dpr = Math.min(quality === 'Eco' ? 1 : quality === 'Balanced' ? 1.4 : 2, devicePixelRatio)
    if (c.canvas.width !== Math.round(w * dpr) || c.canvas.height !== Math.round(h * dpr)) {
      c.canvas.width = Math.round(w * dpr)
      c.canvas.height = Math.round(h * dpr)
    }
    c.setTransform(dpr, 0, 0, dpr, 0, 0)
    const split = sim.b && app.comparison === 'Split',
      compact = w <= 760
    const stack = compact && split,
      lab = app.mode === 'Laboratory' && !app.hidden
    const vx = lab && !compact ? 365 : 0,
      vy = stack ? h * 0.22 : 0
    const vw = split && !stack ? w / 2 : w - vx,
      vh = stack ? h * 0.262 : h
    const narrow = compact && !split
    const masses = sim.a.masses
    const positions = (state: Float64Array) => {
      const calc = transform(state, masses, app.frame)
      return masses.map((_, i) => calc(i))
    }
    const pos = positions(sim.a.state),
      second = sim.b ? positions(sim.b.state) : []
    const center = focus(pos, cam.track, masses)
    const extent =
      cam.track === -1 && !['moon', 'alpha', 'webb'].includes(system.id)
        ? Math.max(...[...pos, ...second].map((p) => offset(p, center))) / system.radius
        : 1
    cam.update(now, center, extent, app.reduced)
    this.sky.draw(c, w, h, cam.az, cam.el, app.stars)
    if (app.mode === 'Atlas') return
    this.hit = []
    const eight = system.id === 'eight'
    let size = Math.min(
      vw * (narrow ? 0.413 : split ? 0.404 : lab ? 0.365 : 0.343),
      vh * (eight ? 0.56 : split ? 0.255 : 0.313),
    )
    if (lab && compact) size = Math.min(size, h * (eight ? 0.237 : 0.148))
    if (sim.b && !split) size = Math.min(size, h * 0.242)
    if (stack) size = Math.min(vw * 0.36, vh * 0.44)
    if (compact && !lab && !sim.b && !eight) size = Math.min(size, h * 0.184)
    const scale = (size * cam.zoom) / system.radius
    const dim = layer !== 'Celestial'
    const inset = split ? 1 : 0
    const scenes = sim.b ? 2 : 1
    for (let scene = 0; scene < scenes; scene++) {
      const sx = vx + (stack ? 0 : scene * vw * inset),
        sy = vy + (stack ? scene * vh : 0)
      const cx = sx + vw * (narrow || split || lab || app.hidden ? 0.5 : w < 1250 ? 0.537 : 0.523)
      const cy =
        sy +
        vh * (stack ? 0.5 : sim.b ? 0.472 : app.hidden ? 0.5 : compact ? (lab ? 0.626 : 0.546) : 0.532)
      const project = projection(cam, scale, cx, cy, cam.center)
      const coords = scene === 0 ? pos : second
      const screen = coords.map(project)
      c.save()
      c.beginPath()
      c.rect(sx, sy, vw, vh)
      c.clip()
      if ((layer === 'Potential' || layer === 'Field') && (!scene || split))
        field(c, layer === 'Potential', coords, masses, system.G, cam.center, size / scale, project)
      let length = app.trail * (system.history ?? 0.75)
      if (layer === 'Trajectory' && length) length = Math.max(length, app.trail)
      const history = sim.trails[scene],
        count = Math.min(history.list.length - 1, Math.round(samples * length))
      const stride = Math.max(
        1,
        Math.ceil(count / (quality === 'Eco' ? 310 : quality === 'Balanced' ? 620 : 1150)),
      )
      const paths: Screen[][] = masses.map(() => [])
      if (count) {
        for (let age = 0; age <= count; age += stride) {
          const convert = transform(history.get(age), masses, app.frame)
          for (let i = 0; i < masses.length; i++) paths[i].push(project(convert(i)))
        }
      }
      const color = (i: number) => (sim.b ? (scene ? '#80c9ff' : '#ffb367') : system.bodies[i].color)
      for (let i = 0; i < masses.length; i++)
        trail(
          c,
          paths[i],
          color(i),
          quality !== 'Eco',
          dim || !!sim.b,
          sim.tick,
          stride,
          layer === 'Field' || layer === 'Potential' ? 0.6 : 1,
        )
      if (system.id === 'webb' && app.frame === 'Rotating') {
        const pts = libration(masses[1] / (masses[0] + masses[1]))
        pts.forEach((p, i) => {
          const [x, y] = project(p)
          c.strokeStyle = '#f9dfaa'
          c.lineWidth = 1
          c.beginPath()
          c.moveTo(x - 4, y)
          c.lineTo(x + 4, y)
          c.moveTo(x, y - 4)
          c.lineTo(x, y + 4)
          c.stroke()
          c.font = '12px "DM Sans", sans-serif'
          c.fillStyle = '#ffe6b7'
          c.fillText('L' + (i + 1), x + 7, y - 6)
        })
      }
      const order = masses.map((_, i) => i).sort((a, b) => screen[a][2] - screen[b][2])
      for (const i of order) {
        const b = system.bodies[i],
          [x, y, z] = screen[i]
        const base = Math.min(21, Math.max(11, Math.min(w / 78, h / 46)))
        let r = dim
          ? layer === 'Trajectory'
            ? 3.6
            : 6
          : base *
            Math.min(2.4, Math.max(0.64, cam.zoom ** 0.24)) *
            (b.kind === 'planet' ? 0.59 : b.kind === 'moon' || b.kind === 'probe' ? 0.37 : 1) *
            (sim.b ? 0.57 : 1) *
            (1 + Math.min(0.18, Math.max(-0.16, (z / system.radius) * 0.16)))
        if (!app.enhanced && b.radius && !dim) r = b.radius * scale
        if (x < sx - 16 * r || x > sx + vw + 16 * r || y < sy - 16 * r || y > sy + vh + 16 * r) continue
        this.hit.push({ x, y, r: Math.max(17, r), i })
        const col = color(i)
        if (dim) {
          c.fillStyle = col
          c.shadowColor = col
          c.shadowBlur = 12
          c.beginPath()
          c.arc(x, y, r, 0, tau)
          c.fill()
          c.shadowBlur = 0
        } else
          drawBody(
            c,
            { ...b, color: col },
            x,
            y,
            r,
            sim.tick * 0.003 + i,
            Math.atan2(screen[0][1] - y, screen[0][0] - x),
            app.enhanced,
          )
        if (app.labels || cam.track === i) {
          c.font = '500 12px "DM Sans", sans-serif'
          c.fillStyle = '#eeedf6'
          c.textAlign = 'center'
          c.fillText(b.name, x, y + r + 23)
          c.textAlign = 'start'
        }
      }
      c.restore()
    }
    if (split) {
      c.strokeStyle = '#c7d6ff33'
      c.lineWidth = 1
      c.beginPath()
      if (stack) {
        c.moveTo(w * 0.08, vy + vh)
        c.lineTo(w * 0.92, vy + vh)
      } else {
        c.moveTo(w / 2, h * 0.25)
        c.lineTo(w / 2, h * 0.71)
      }
      c.stroke()
    }
  }
}
