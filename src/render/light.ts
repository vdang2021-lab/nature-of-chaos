export type Ctx = CanvasRenderingContext2D
export const tau = Math.PI * 2
export function surface(w: number, h = w) {
  const canvas = document.createElement('canvas')
  canvas.width = w
  canvas.height = h
  return canvas.getContext('2d')!
}
export function random(seed: number) {
  let v = seed
  return () => (v = (Math.imul(v, 1664525) + 1013904223) >>> 0) / 4294967296
}
const rng = random(517)
const map = Float32Array.from({ length: 65536 }, rng)
export function noise(x: number, y: number) {
  const a = Math.floor(x),
    b = Math.floor(y),
    s = x - a,
    t = y - b
  const i = (a + 256 * b) & 65535,
    u = s * s * (3 - 2 * s),
    v = t * t * (3 - 2 * t)
  return (
    (map[i] * (1 - u) + map[(i + 1) & 65535] * u) * (1 - v) +
    (map[(i + 256) & 65535] * (1 - u) + map[(i + 257) & 65535] * u) * v
  )
}
export function cloud(x: number, y: number, n: number) {
  let f = 0,
    amp = 0.53
  for (let i = 0; i < n; i++) {
    f += amp * noise(x, y)
    const tx = 1.67 * x + 1.21 * y
    y = 1.67 * y - 1.21 * x + 37.3
    x = tx + 11.9
    amp *= 0.53
  }
  return f
}
export function glow(c: Ctx, x: number, y: number, r: number, color: string, stops: number[][]) {
  if (r <= 0 || !Number.isFinite(r)) return
  const g = c.createRadialGradient(x, y, 0, x, y, r)
  for (const [pos, a] of stops)
    g.addColorStop(
      pos,
      color +
        Math.round(255 * a)
          .toString(16)
          .padStart(2, '0'),
    )
  c.fillStyle = g
  c.fillRect(x - r, y - r, r * 2, r * 2)
}
export function rgb(color: string) {
  return [1, 3, 5].map((i) => parseInt(color.slice(i, i + 2), 16))
}
export function star(c: Ctx, x: number, y: number, r: number, color: string) {
  glow(c, x, y, r * 6, color, [
    [0, 0.5],
    [0.12, 0.22],
    [0.43, 0.04],
    [1, 0],
  ])
  c.fillStyle = color
  c.beginPath()
  c.arc(x, y, r, 0, tau)
  c.fill()
  if (r < 1.25) return
  c.beginPath()
  for (let i = 0; i < 8; i++) {
    const a = (i * tau) / 8,
      q = r * (i % 2 ? 0.38 : 5)
    c.lineTo(x + Math.cos(a) * q, y + Math.sin(a) * q)
  }
  c.fillStyle = color + '8a'
  c.fill()
}
