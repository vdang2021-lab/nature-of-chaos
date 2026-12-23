import { cloud, noise, random, star, surface, type Ctx } from './light.ts'

// A background plate generated once. Its density field also determines the
// distribution of fine stars, tying the pinpoints of light to the dust lanes.
function dust() {
  const c = surface(1320, 880),
    im = c.createImageData(1320, 880),
    pix = im.data,
    rand = random(722)
  for (let j = 0; j < 880; j++)
    for (let i = 0; i < 1320; i++) {
      const u = i / 1320,
        v = j / 880
      const x = u * 5 + 14.3,
        y = v * 3.4 + 21.21
      const warp = cloud(x * 1.2, y * 1.2, 4)
      const off = v - 0.97 + u * 0.85 + 0.11 * Math.sin(6 * u + 1) + 0.38 * (warp - 0.5)
      const a = cloud(x + warp, y + 0.7 * warp, 8)
      const b = cloud(3 * x + 1.5 * a, 3 * y + warp, 6)
      const band = 1 / (1 + off * off * 24),
        core = 1 / (1 + off * off * 180)
      const gas = a * 0.68 + b * 0.32
      const grain = (rand() - 0.5) * 1.9
      const strands = Math.max(0, gas - 0.31) ** 2
      const amount = (0.14 + band * 1.5 + core * 0.45) * strands * (0.68 + rand() * 0.6)
      const shade = 1 - 0.58 * Math.exp(-(((u - 0.48) * 3) ** 2 + ((v - 0.51) * 2.5) ** 2))
      const intensity = amount * shade * 1.16
      const warm = Math.max(0, Math.min(1, 1.27 - u * 2.7 + warp - 0.55))
      const haze = band * 1.8 * warp + noise(2 * x, 2 * y) * 0.64
      const fleck = rand() < 0.00045 + 0.036 * intensity ? 12 + rand() ** 3 * 99 : 0
      const idx = 4 * (j * 1320 + i)
      pix[idx] = 3 + haze + grain + intensity * (47 + 56 * warm) + fleck
      pix[idx + 1] = 5 + haze * 1.55 + grain + intensity * (86 - 13 * warm) + fleck
      pix[idx + 2] = 11 + haze * 2.9 + grain + intensity * (157 - 78 * warm) + fleck
      pix[idx + 3] = 255
    }
  c.putImageData(im, 0, 0)
  return c.canvas
}

export class Sky {
  plate = dust()
  stars: HTMLCanvasElement[] = []
  constructor() {
    const rand = random(397)
    for (let l = 0; l < 2; l++) {
      const c = surface(2350, 1550)
      for (let i = 0; i < (l === 0 ? 6100 : 700); i++) {
        const x = rand() * 2350,
          y = rand() * 1550
        const color = ['#fff4ea', '#fff9ed', '#b6d6ff', '#ffe1bc', '#d7dcff'][Math.floor(rand() * 5)]
        const r = l === 0 ? 0.24 + rand() ** 3 * 0.72 : 0.47 + rand() ** 7 * 1.89
        c.globalAlpha = 0.16 + rand() * 0.77
        if (r > 1.08) star(c, x, y, r, color)
        else {
          c.fillStyle = color
          c.fillRect(x, y, 1.45 * r, 1.45 * r)
        }
      }
      this.stars.push(c.canvas)
    }
  }
  draw(c: Ctx, w: number, h: number, az: number, el: number, intensity: number) {
    c.fillStyle = '#03050a'
    c.fillRect(0, 0, w, h)
    if (!intensity) return
    const size = Math.max(w, h * 1.51) * 1.11,
      height = size / 1.51
    const px = Math.sin(az),
      py = Math.sin(el)
    c.globalAlpha = Math.min(1, intensity)
    c.drawImage(
      this.plate,
      (w - size) / 2 + px * size * 0.012,
      (h - height) / 2 + py * height * 0.013,
      size,
      height,
    )
    for (let l = 0; l < 2; l++) {
      c.globalAlpha = Math.min(1, intensity * (l === 0 ? 0.93 : 0.88))
      c.drawImage(
        this.stars[l],
        (w - size) / 2 + px * size * (0.021 + l * 0.024),
        (h - height) / 2 + py * height * (0.02 + l * 0.024),
        size,
        height,
      )
    }
    c.globalAlpha = 1
  }
}
