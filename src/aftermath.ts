import { clamp, type Impact } from './fight'
import type { Graphics, Ink } from './graphics'

const shards: Ink[] = [
  [0.54, 0.94, 1],
  [0.92, 0.99, 1],
  [0.22, 0.39, 0.45],
]
const timber: Ink[] = [
  [0.26, 0.14, 0.062],
  [0.64, 0.45, 0.22],
  [0.53, 0.3, 0.14],
]
type Piece = {
  x: number
  y: number
  z: number
  vx: number
  vy: number
  vz: number
  angle: number
  spin: number
  w: number
  h: number
  ink: Ink
  life: number
}

export class Aftermath {
  private pieces: Piece[] = []
  clear() {
    this.pieces.length = 0
  }
  add(e: Impact) {
    const mark = e.kind === 'print' || e.kind === 'scuff'
    const hard = e.kind === 'wood'
    const count = mark ? 1 : hard ? 18 : 38
    for (let i = 0; i < count; i++) {
      const speed = 0.4 + Math.random() * 3,
        scale = 0.05 + Math.random() * 0.14
      const ink: Ink = mark
        ? [0.01, 0.018, 0.02]
        : hard
          ? timber[i % 3]
          : e.kind === 'electric' && i % 6 === 0
            ? [0.8, 0.12, 0.035]
            : shards[i % 3]
      this.pieces.push({
        x: e.x,
        y: mark ? 0 : e.y + Math.random() - 0.5,
        z: e.z + (mark ? (this.pieces.length % 2 ? 0.13 : -0.13) : 0),
        vx: e.dir * (Math.random() - 0.37) * 7,
        vy: speed,
        vz: speed * 0.7,
        angle: mark ? 0 : i,
        spin: speed * 6,
        w: mark ? (e.kind === 'scuff' ? 0.88 : 0.27) : scale * (hard ? 1.8 : 1),
        h: mark ? 0.136 : scale * (hard ? 0.27 : 0.53),
        ink,
        life: mark ? 12 : Infinity,
      })
    }
    if (this.pieces.length > 240) this.pieces.splice(0, this.pieces.length - 240)
  }
  draw(g: Graphics, dt: number, camera: number) {
    for (let i = this.pieces.length - 1; i >= 0; i--) {
      const p = this.pieces[i]
      if ((p.life -= dt) < 0 || Math.abs(p.x - camera) > 15) {
        this.pieces[i] = this.pieces[this.pieces.length - 1]
        this.pieces.pop()
        continue
      }
      if (p.y > 0) {
        p.vy -= dt * 15
        p.y += p.vy * dt
        p.x += p.vx * dt
        p.z = clamp(p.z + p.vz * dt, -1.35, 1.45)
        p.angle += p.spin * dt
        if (p.y <= 0) {
          p.vy *= -0.36
          p.vx *= 0.55
          p.vz *= 0.55
          p.y = p.vy > 0.65 ? 0.002 : 0
        }
      }
      const alpha = clamp(p.life * 0.48, 0, 0.82)
      if (p.y > 0) g.sprite('spark', p.x, p.y, p.z, p.w, p.h, undefined, p.ink, alpha, p.angle)
      else {
        const a = Math.cos(p.angle) * 0.5,
          b = Math.sin(p.angle) * 0.5
        const point = (u: number, v: number) => [p.x + a * u - b * v, 0.002, p.z + b * u + a * v] as const
        g.quad('spark', point(-p.w, -p.h), point(p.w, -p.h), point(-p.w, p.h), undefined, p.ink, alpha)
      }
    }
  }
}
