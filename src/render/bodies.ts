import { surface, random, rgb, cloud, glow, tau, noise, type Ctx } from './light.ts'
import type { Body } from '../data/systems.ts'

// Inverse orthographic ray–sphere intersection. Sample on the visible surface,
// using its 3D normal for stellar limb darkening or planetary illumination.
const textures = new Map<string, HTMLCanvasElement>()
function sphere(body: Body, phase: number, light: number) {
  const planet = body.kind === 'planet' || body.kind === 'moon'
  const size = 112,
    c = surface(size),
    img = c.createImageData(size, size),
    pix = img.data
  const base = rgb(body.color),
    cs = Math.cos(light),
    sn = Math.sin(light)
  for (let i = 0; i < size * size; i++) {
    const x = (((i % size) + 0.5) * 2) / size - 1,
      y = ((Math.floor(i / size) + 0.5) * 2) / size - 1
    if (x * x + y * y >= 1) continue
    const z = Math.sqrt(1 - x * x - y * y)
    const rx = x * Math.cos(phase) + z * Math.sin(phase),
      rz = z * Math.cos(phase) - x * Math.sin(phase)
    const f = cloud(rx * 6 + 12 + rz * 0.9, y * 6 + rz * 1.2, 5)
    const grains = noise(rx * 27 + rz * 12, 27 * y)
    const heat = (f - 0.5) * 0.8 + (grains - 0.5) * 0.34
    const daylight = Math.max(0.046, (x * cs + y * sn) * 0.78 + z * 0.61)
    for (let ch = 0; ch < 3; ch++) {
      const tint = base[ch]
      pix[4 * i + ch] = planet
        ? (tint * (0.69 + heat) + 24) * daylight + Math.pow(1 - z, 4) * tint * 0.35
        : tint * (0.9 + heat * 0.34) + (268 - tint) * (0.07 + 0.91 * z ** 0.67 + heat) + z * 13
    }
    pix[4 * i + 3] = Math.min(255, z * 1900)
  }
  c.putImageData(img, 0, 0)
  return c.canvas
}

function corona(col: string) {
  const c = surface(640),
    r = random(parseInt(col.slice(1), 16)),
    q = 320
  c.translate(q, q)
  glow(c, 0, 0, 320, col, [
    [0, 0.68],
    [0.065, 0.42],
    [0.11, 0.235],
    [0.22, 0.12],
    [0.42, 0.045],
    [0.74, 0.012],
    [1, 0],
  ])
  c.globalCompositeOperation = 'lighter'
  for (let n = 0; n < 520; n++) {
    const a = r() * tau,
      s = 19 + r() ** 4 * 29 + (n % 18 === 0 ? r() * 58 : 0)
    c.rotate(a)
    c.fillStyle = col
    c.globalAlpha = 0.008 + r() * 0.055
    c.beginPath()
    c.moveTo(11, -0.25 - r() * 1.45)
    c.lineTo(s, 0)
    c.lineTo(12, 0.7)
    c.fill()
    c.rotate(-a)
  }
  c.globalAlpha = 1
  glow(c, 0, 0, 84, col, [
    [0, 0.7],
    [0.2, 0.4],
    [0.27, 0.18],
    [0.47, 0.055],
    [1, 0],
  ])
  for (let n = 0; n < 4; n++) {
    c.rotate(Math.PI / 2)
    const len = n % 2 === 0 ? 62 : 164
    const g = c.createLinearGradient(0, 0, len, 0)
    g.addColorStop(0, col + '91')
    g.addColorStop(0.24, col + '21')
    g.addColorStop(1, col + '00')
    c.fillStyle = g
    c.beginPath()
    c.moveTo(0, -1.7)
    c.lineTo(len, 0)
    c.lineTo(0, 1.7)
    c.fill()
  }
  return c.canvas
}

function cached(key: string, draw: () => HTMLCanvasElement) {
  if (!textures.has(key)) {
    if (textures.size > 160) textures.delete(textures.keys().next().value!)
    textures.set(key, draw())
  }
  return textures.get(key)!
}

export function drawBody(
  c: Ctx,
  b: Body,
  x: number,
  y: number,
  r: number,
  phase: number,
  light: number,
  enhanced: boolean,
) {
  const col = b.color
  const luminous = (!b.kind || b.kind === 'star') && enhanced
  if (!(r > 0)) return
  if (luminous) {
    c.save()
    c.globalCompositeOperation = 'lighter'
    const halo = cached(col, () => corona(col))
    c.drawImage(halo, x - 16 * r, y - 16 * r, r * 32, r * 32)
    c.translate(x, y)
    c.rotate(phase * 0.32)
    c.globalAlpha = 0.6
    glow(c, 0, 0, 2.7 * r, col, [
      [0, 1],
      [0.36, 0.51],
      [0.51, 0.085],
      [1, 0],
    ])
    for (let a = 0; a < tau; a += 0.024) {
      c.fillStyle = col
      c.globalAlpha = 0.05 + 0.37 * noise(a * 6, phase)
      const q = r * (1 + noise(a * 14, phase) * 0.074)
      c.fillRect(Math.cos(a) * q, Math.sin(a) * q, r * 0.068, r * 0.069)
    }
    c.restore()
  } else if (enhanced)
    glow(c, x, y, r * 2.6, col, [
      [0, 0.34],
      [0.4, 0.105],
      [0.75, 0.02],
      [1, 0],
    ])
  if (b.kind === 'probe') {
    c.strokeStyle = col
    c.lineWidth = 1.7
    c.beginPath()
    c.moveTo(x, y - r)
    c.lineTo(x + r, y)
    c.lineTo(x, y + r)
    c.lineTo(x - r, y)
    c.closePath()
    c.stroke()
    c.fillStyle = 'white'
    c.fillRect(x - 1.5, y - 1.5, 3, 3)
  } else {
    const a = Math.floor((phase * 16) / tau) % 16,
      l = b.kind === 'planet' || b.kind === 'moon' ? Math.round(light * 8) : 0
    const img = cached([b.kind, col, a, l].join(), () => sphere(b, (a * tau) / 16, l / 8))
    c.drawImage(img, x - r, y - r, 2 * r, 2 * r)
    if (luminous) {
      c.lineWidth = Math.min(1.3, r * 0.13)
      c.strokeStyle = col + 'da'
      c.beginPath()
      c.arc(x, y, r, 0, tau)
      c.stroke()
    }
  }
}
