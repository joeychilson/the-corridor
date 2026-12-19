import { clamp, type Impact } from './fight'
import { cell, type Graphics, type Ink, type Region } from './graphics'

// Cells of the painted 4x4 gore sheet.
const pools = [0, 1, 2, 3].map((i) => cell(i, 4, 4))
const splatters = [4, 5, 6, 7].map((i) => cell(i, 4, 4))
const sprays = [8, 9, 10, 11].map((i) => cell(i, 4, 4))
const [drops, drop, hand] = [13, 14, 15].map((i) => cell(i, 4, 4))
const stain: Ink = [0.95, 0.86, 0.86]
const wallZ = -1.795

type Drop = { x: number; y: number; z: number; vx: number; vy: number; vz: number; size: number }
type Mark = {
  x: number
  y: number
  z: number
  size: number
  uv: Region
  angle: number
  wall: boolean
  age: number
  // Seconds a pool keeps spreading.
  spread: number
}
type Spray = { x: number; y: number; z: number; dir: number; size: number; uv: Region; age: number }

// Blood that flies from hits and stays where it lands. Visual only with its own RNG; never feed back into the sim.
export class Gore {
  // A player preference shared by every view: live, replay and recovered contexts.
  static enabled = true
  private drops: Drop[] = []
  private marks: Mark[] = []
  private sprays: Spray[] = []
  private seed = 1
  clear() {
    this.drops.length = this.marks.length = this.sprays.length = 0
  }
  private random() {
    this.seed = (Math.imul(this.seed, 1103515245) + 12345) >>> 0
    return this.seed / 4294967296
  }
  private pick<T>(list: T[]) {
    return list[Math.floor(this.random() * list.length)]
  }
  impact(e: Impact) {
    if (!Gore.enabled) return
    const big = e.kind === 'gash' || e.kind === 'cut'
    if (e.kind === 'drip') return this.mark(e.x + (this.random() - 0.5) * 0.3, 0, e.z, 0.12, drops, false, 0)
    if (e.kind === 'pool') return this.mark(e.x, 0, e.z, 1.1 + this.random() * 0.5, this.pick(pools), false, 1.6)
    if (e.kind === 'palm') return this.mark(e.x, e.y, wallZ, 0.5, this.random() < 0.5 ? hand : this.pick(splatters), true, 0)
    if (e.kind !== 'blood' && !big) return
    const y = e.y - 0.12
    this.sprays.push({ x: e.x + e.dir * 0.25, y, z: e.z + 0.05, dir: e.dir, size: big ? 0.95 : 0.55, uv: this.pick(sprays), age: 0 })
    for (let i = big ? 16 : 7; i > 0; i--)
      this.drops.push({
        x: e.x,
        y,
        z: e.z,
        vx: e.dir * (0.8 + this.random() * (big ? 4.6 : 2.8)),
        vy: 0.4 + this.random() * 2.6,
        vz: (this.random() - 0.5) * 1.6,
        size: 0.03 + this.random() * 0.04,
      })
    // A hard blow throws blood as far as the wall behind.
    if (big && this.random() < 0.6)
      this.mark(e.x + e.dir * (0.5 + this.random() * 0.8), y + (this.random() - 0.4) * 0.6, wallZ, 0.8 + this.random() * 0.5, this.pick(splatters), true, 0)
  }
  private mark(x: number, y: number, z: number, size: number, uv: Region, wall: boolean, spread: number) {
    const angle = wall ? 0 : this.random() * Math.PI * 2
    this.marks.push({ x, y, z, size, uv, angle, wall, age: 0, spread })
    // The oldest stains go first. The corridor keeps a long memory, not an infinite one.
    if (this.marks.length > 320) this.marks.splice(0, this.marks.length - 320)
  }
  // Stains sit under every actor: draw after the hall, before the fighters.
  stains(g: Graphics, dt: number, camera: number) {
    if (!Gore.enabled) return
    for (let i = this.drops.length - 1; i >= 0; i--) {
      const d = this.drops[i]
      d.vy -= 15 * dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      d.z = clamp(d.z + d.vz * dt, -1.35, 1.45)
      if (d.y > 0) continue
      if (this.random() < 0.3) this.mark(d.x, 0, d.z, d.size * 3, this.random() < 0.5 ? drops : drop, false, 0)
      this.drops[i] = this.drops[this.drops.length - 1]
      this.drops.pop()
    }
    for (const m of this.marks) {
      if (Math.abs(m.x - camera) > 12) continue
      m.age += dt
      const s = m.size * (m.spread ? 0.35 + 0.65 * Math.sqrt(clamp(m.age / m.spread)) : 1)
      if (m.wall) g.plane('gore', m.x, m.y - s / 2, m.z, s, s, m.uv, stain, 0.9)
      else {
        const a = Math.cos(m.angle) * s * 0.5,
          b = Math.sin(m.angle) * s * 0.5
        const point = (u: number, v: number) => [m.x + a * u - b * v, 0.003, m.z + b * u + a * v] as const
        g.quad('gore', point(-1, -1), point(1, -1), point(-1, 1), m.uv, stain, 0.88)
      }
    }
  }
  // Spray hangs in front of the struck fighter: draw after the fighters.
  air(g: Graphics, dt: number) {
    if (!Gore.enabled) return
    for (let i = this.sprays.length - 1; i >= 0; i--) {
      const s = this.sprays[i]
      s.age += dt
      if (s.age > 0.16) {
        this.sprays[i] = this.sprays[this.sprays.length - 1]
        this.sprays.pop()
        continue
      }
      const t = s.age / 0.16
      g.sprite('gore', s.x + s.dir * t * 0.3, s.y, s.z, s.size * (0.7 + t * 0.6) * s.dir, s.size * 0.75, s.uv, stain, 1 - t * t)
    }
    for (const d of this.drops) g.sprite('gore', d.x, d.y, d.z, d.size, d.size * 1.4, drop, stain, 0.95, Math.atan2(-d.vx, d.vy))
  }
}
