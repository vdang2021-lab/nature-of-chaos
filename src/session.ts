import { chaotic, defaultSystem, type Frame, type System } from './data/systems.ts'
import { Simulation } from './physics/simulation.ts'
import { Camera } from './render/camera.ts'

export const modes = ['Observatory', 'Atlas', 'Laboratory', 'Chaos'] as const
export const layers = ['Celestial', 'Trajectory', 'Potential', 'Field'] as const
export type Mode = (typeof modes)[number]
export type Layer = (typeof layers)[number]
export type Panel =
  | 'details'
  | 'settings'
  | 'camera'
  | 'speed'
  | 'diagnostics'
  | 'help'
  | 'trails'
  | 'switch'
  | 'experiment'
  | null

export class Session {
  mode: Mode = 'Observatory'
  panel: Panel = null
  system = defaultSystem
  sim = new Simulation(defaultSystem)
  camera = new Camera()
  speed = 1
  playing = true
  hidden = false
  layer: Layer = 'Celestial'
  frame: Frame = 'Barycentric'
  trail = 1
  quality: 'High' | 'Balanced' | 'Eco' = 'High'
  enhanced = true
  stars = 1
  labels = false
  tolerance = 1e-11
  comparison: 'Split' | 'Overlay' = 'Split'
  delta = 0.001
  reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  notice = ''
  atlasCategory = 'All'
  private stored?: {
    sim: Simulation
    playing: boolean
    speed: number
    camera: Camera
    frame: Frame
    layer: Layer
    enhanced: boolean
  }
  private timer = 0
  refresh = () => {}
  canvas?: HTMLCanvasElement
  constructor() {
    this.camera.reset(defaultSystem)
    this.playing = !this.reduced
  }
  show(text: string) {
    clearTimeout(this.timer)
    this.notice = text
    this.refresh()
    this.timer = window.setTimeout(() => {
      this.notice = ''
      this.refresh()
    }, 3400)
  }
  toggle(panel: Panel) {
    this.panel = this.panel === panel ? null : panel
    this.refresh()
  }
  reset(play = this.playing) {
    try {
      this.sim = new Simulation(
        this.system,
        this.tolerance,
        this.mode === 'Chaos' ? this.delta : undefined,
      )
    } catch (e) {
      this.playing = false
      this.system = this.sim.system
      this.camera.reset(this.system)
      this.frame = this.system.frame ?? 'Barycentric'
      this.show((e as Error).message)
      return
    }
    this.playing = play
    this.refresh()
  }
  changeMode(mode: Mode) {
    this.notice = ''
    this.panel = null
    this.hidden = false
    if (mode === this.mode) {
      this.refresh()
      return
    }
    if (this.mode === 'Chaos' && this.stored) {
      Object.assign(this, this.stored)
      this.system = this.sim.system
      this.stored = undefined
      this.tolerance = this.sim.a.tolerance
    }
    if (mode === 'Chaos') {
      const { sim, playing, speed, camera, frame, layer } = this
      this.stored = { sim, playing, speed, camera, frame, layer, enhanced: this.enhanced }
      this.camera = new Camera()
      this.mode = mode
      this.select(chaotic, true)
      return
    }
    this.mode = mode
    this.refresh()
  }
  select(s: System, compare = false) {
    this.notice = ''
    if (!compare && this.mode === 'Chaos') this.changeMode('Observatory')
    this.panel = null
    this.mode = compare ? 'Chaos' : 'Observatory'
    this.system = s
    this.speed = 1
    this.layer = 'Celestial'
    this.enhanced = true
    this.frame = s.frame ?? 'Barycentric'
    this.camera.reset(s)
    this.reset(!this.reduced)
    if (!this.reduced)
      this.canvas?.animate([{ opacity: 0.12 }, { opacity: 1 }], { duration: 550, easing: 'ease-out' })
  }
  setFrame(f: Frame) {
    this.frame = f
    this.camera.track = -1
    this.camera.auto = false
    this.camera.targetZoom =
      this.system.radius / (f === this.system.frame ? this.system.radius : this.system.scale)
    if (f === this.system.frame) this.camera.track = this.system.track ?? -1
    this.refresh()
  }
  overview() {
    this.frame = this.system.id === 'webb' ? 'Rotating' : 'Barycentric'
    this.camera.track = -1
    this.camera.auto = false
    this.camera.targetZoom = this.system.radius / this.system.scale
    this.camera.orientation('top')
    this.refresh()
  }
  pause() {
    if (this.sim.error) this.reset(true)
    else this.playing = !this.playing
    this.refresh()
  }
  capture() {
    const canvas = this.canvas
    if (!canvas) return
    const name = this.system.id + '-' + this.sim.time.toFixed(3) + '.png'
    canvas.toBlob((blob) => {
      if (!blob) {
        this.show('Unable to capture this frame.')
        return
      }
      download(blob, name)
      this.show('Observatory image saved')
    })
  }
}
export function download(blob: Blob, filename: string) {
  const url = URL.createObjectURL(blob),
    a = document.createElement('a')
  a.href = url
  a.download = filename
  a.click()
  setTimeout(() => URL.revokeObjectURL(url), 2000)
}
