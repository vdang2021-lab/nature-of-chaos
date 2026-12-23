import type { Vec } from '../physics/gravity.ts'
import type { System } from '../data/systems.ts'

export class Camera {
  az = 0
  el = 0
  zoom = 1
  track = -1
  auto = true
  targetZoom = 1
  targetAz = 0
  targetEl = 0
  center: Vec = [0, 0, 0]
  snap = true
  private last = 0
  reset(system: System) {
    this.zoom = this.targetZoom = 1
    this.az = this.targetAz = system.rotation ?? 0.08
    this.el = this.targetEl = system.tilt ?? (system.id === 'eight' ? 0.19 : 0.32)
    this.track = system.track ?? -1
    this.auto = true
    this.snap = true
  }
  orientation(face: 'top' | 'edge' | 'angled') {
    this.targetAz = face === 'angled' ? 0.36 : 0
    this.targetEl = face === 'top' ? 0 : face === 'edge' ? Math.PI / 2 : 0.86
  }
  magnify(factor: number) {
    this.auto = false
    this.targetZoom = Math.min(12000, Math.max(0.00001, this.targetZoom * factor))
  }
  update(now: number, focus: Vec, extent: number, reduced: boolean) {
    const dt = Math.min(0.08, (now - this.last) / 1000)
    this.last = now
    const f = reduced || this.snap ? 1 : 1 - Math.exp(-dt * 11)
    this.az += (this.targetAz - this.az) * f
    this.el += (this.targetEl - this.el) * f
    // Dampen changes in the tracked center as well as the camera orientation.
    this.center = this.center.map((val, i) => val + (focus[i] - val) * f) as Vec
    if (this.auto) this.targetZoom = 1 / Math.max(1, extent)
    this.zoom *= Math.exp(Math.log(this.targetZoom / this.zoom) * f)
    this.snap = false
  }
}

export type Screen = [number, number, number]
export function projection(camera: Camera, scale: number, cx: number, cy: number, center: Vec) {
  const c = Math.cos(camera.az),
    s = Math.sin(camera.az),
    e = Math.cos(camera.el),
    t = Math.sin(camera.el)
  return ([x, y, z]: Vec): Screen => {
    x -= center[0]
    y -= center[1]
    z -= center[2]
    const h = x * s + y * c
    return [cx + (x * c - y * s) * scale, cy - (h * e - z * t) * scale, h * t + z * e]
  }
}
