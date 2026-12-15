import { heroPose, pose } from './animation'
import { zoneAt } from './corridor'
import { clamp, Fighter, type Run } from './fight'
import { cellScale, type Graphics, type Ink } from './graphics'
const black: Ink = [0, 0, 0]
const colors: Ink[] = [
  [0.26, 1, 0.89],
  [1, 0.32, 0.15],
  [0.65, 0.41, 1],
  [0.94, 0.87, 0.52],
  [0.25, 0.7, 1],
]
export function hue(lap: number): Ink {
  return lap ? colors[(lap - 1) % colors.length] : [1, 0.68, 0.35]
}
const fade = (t: number) => clamp(t) ** 2 * (3 - 2 * clamp(t))

export class Echoes {
  private double = new Fighter('hero', 0, 0)
  private witness = new Fighter('suit', 0, 0)
  constructor(
    private g: Graphics,
    private reduced: boolean,
  ) {}
  // Screen, lens and sill match the perspective of the landing painting.
  landing(run: Run, seam: number, lap: number) {
    const g = this.g,
      z = -1.78
    const cut = run.memories[0] ?? run.previous[0]
    if (!cut || lap < 1) return
    const c = hue(lap)
    const t = this.reduced ? 0.88 : (run.elapsed * 0.49) % 1
    const sample = cut.frames[Math.floor(t * cut.frames.length)]
    const { name, uv } = heroPose(Object.assign(this.double, sample), g, false)
    const size = 0.386 * cellScale(name)
    const screen = seam + 1.35
    g.plane('white', screen, 2.18, z, 0.49, 0.43, undefined, black, 0.72)
    g.sprite(
      name,
      screen + clamp(sample.x - cut.x, -1, 1) * 0.058,
      2.395,
      z,
      size * sample.dir,
      size,
      uv,
      [0.7, 1.1, 0.94],
      1,
      0,
      0.2,
    )
    g.blend(true)
    g.sprite('glow', screen, 2.39, z, 1.22, 0.91, undefined, c, 0.36)
    g.sprite('white', screen, 2.2 + t * 0.38, z, 0.475, 0.012, undefined, c, 0.81)
    g.sprite('glow', seam + 5.06, 2.62, z, 0.22, 0.2, undefined, [1, 0.12, 0.04], 0.95)
    g.blend(false)
    const door = seam + 5.14
    const approach = fade((run.hero.x - door + 5.4) / 4.4) * fade((door + 3.4 - run.hero.x) / 3)
    if (approach) {
      g.blend(true)
      g.quad(
        'glow',
        [door - 1.41, 0.01, -1.81],
        [door + 1.41, 0.01, -1.81],
        [door - 1.41, 0.01, 1.35],
        undefined,
        c,
        0.68 * approach,
      )
      g.plane('white', door, 0.062, z, 0.89, 0.022, undefined, c, approach)
      for (const side of [-1, 1])
        g.plane('white', door + side * 0.449, 0.075, z, 0.012, 2.04, undefined, c, approach * 0.42)
      g.plane('glow', door, 0.02, z, 1.11, 2.3, undefined, c, 0.35 * approach)
      g.blend(false)
      if (lap >= 2) {
        const prisoner = this.witness
        prisoner.role = lap % 2 ? 'hero' : 'suit'
        prisoner.boss = undefined
        prisoner.variant = 0
        prisoner.start('idle')
        const p = pose(prisoner, g, lap % 2 === 1)
        const scale = p ? cellScale(p.name) : 0
        if (p) g.sprite(p.name, door, 0.94, z, 1.38 * scale, 1.71 * scale, p.uv, black, approach * 0.83)
      }
    }
    for (let j = 0; j < Math.min(20, lap); j++) {
      const x = door + 0.84 + (j % 5) * 0.064
      const y = 1.69 - Math.floor(j / 5) * 0.25
      g.sprite(
        'white',
        j % 5 === 4 ? x - 0.15 : x,
        y,
        z,
        0.015,
        j % 5 === 4 ? 0.34 : 0.18,
        undefined,
        [0.89, 0.77, 0.55],
        0.8,
        j % 5 === 4 ? -1.25 : 0.11 * Math.sin(j * 11),
      )
    }
  }
  // The first return plays a contact print. Later cameras scrub the last second
  // of that district's fight as the player walks past, then play it backwards.
  surveillance(run: Run, lens: number) {
    const distance = run.hero.x - lens
    const cut = run.previous[zoneAt(lens)]
    if (!cut || Math.abs(distance) > 4.5 || run.projection || !run.hero.hp) return
    const lap = run.circuit
    const s = fade((distance + 2.8) / 5.6)
    const t = this.reduced || lap === 1 ? 1 : lap % 2 ? 1 - s : s
    const at = t * (cut.frames.length - 1)
    const sample = cut.frames[Math.round(at)]
    const x = lens + 2.12 + clamp(sample.x - cut.x, -1.32, 1.32) * 0.56
    const alpha = fade((4.5 - Math.abs(distance)) * 0.65) * (run.incoming ? 0.13 : 0.38)
    const color = hue(lap)
    const g = this.g
    const frame = heroPose(Object.assign(this.double, sample), g, cut.worn)
    const size = 1.64 * cellScale(frame.name)
    const z = -1.77
    g.blend(true)
    g.sprite(frame.name, x, 1.14, z, sample.dir * size, size, frame.uv, color, alpha, 0, -2)
    const y = this.reduced ? 1.92 : 0.45 + s * 1.45
    g.sprite('glow', x, y, z, 1.8, 0.12, undefined, color, alpha)
    g.sprite('spark', x, y, z, 1.56, 0.023, undefined, color, alpha * 1.7)
    g.blend(false)
    return x
  }
  // After two returns, someone stays in the room after the real entrant leaves.
  watcher(run: Run, x: number, y: number, z: number, w: number, h: number, age: number) {
    const cut = run.previous[zoneAt(x)]
    if (!cut || age < 0.52) return
    const f = this.witness
    f.role = run.circuit >= 4 ? 'hero' : cut.role
    f.boss = f.role === 'hero' ? undefined : cut.boss
    f.variant = cut.variant
    f.start('idle')
    const frame = pose(f, this.g, false)
    if (!frame) return
    const { name, uv } = frame
    const size = Math.min(w * 1.26, h * 0.61) * cellScale(name)
    const facing = run.circuit >= 3 ? Math.sign(run.hero.x - x) || 1 : -cut.dir
    this.g.plane(name, x, y + h * 0.135, z, size * facing, size, uv, black, 0.74 * fade((age - 0.52) * 3))
  }
  shadow(run: Run) {
    if (this.reduced) return
    const sample = run.strayShadow
    if (!sample) return
    const { name, uv } = heroPose(Object.assign(this.double, sample), this.g, true)
    const size = 2.24 * cellScale(name)
    this.g.sprite(name, sample.x, 1.08, -1.799, size * sample.dir, size, uv, black, 0.49)
    return true
  }
  playback(run: Run) {
    if (!run.projection) return
    const { cut, x, age } = run.projection
    const loss = cut.role === 'hero'
    const lap = loss ? 0 : run.circuit,
      g = this.g
    const color = hue(lap)
    const p = this.reduced ? 1 : clamp((age - 0.1) / 1.2)
    const at = p * (cut.frames.length - 1)
    const a = cut.frames[Math.floor(at)],
      b = cut.frames[Math.ceil(at)]
    const fx = x + (a.x + (b.x - a.x) * (at - Math.floor(at)) - cut.x)
    const ghost = Object.assign(this.double, a)
    const fall = this.reduced ? 0.18 : Math.max(0, age - 1.3)
    if (loss && fall) {
      ghost.start('down')
      ghost.time = fall
    }
    const p1 = heroPose(ghost, g, cut.worn)
    const s1 = 2.14 * cellScale(p1.name)
    const alpha = fade(age / 0.42) * fade((2.4 - age) / 0.87) * (run.inCombat ? 0.35 : 0.54)
    const foe = this.witness
    foe.role = cut.role
    foe.variant = cut.variant
    foe.boss = cut.boss
    foe.start(fall ? 'down' : 'idle')
    foe.time = fall
    const p2 = loss ? undefined : pose(foe, g, false)
    const s2 = p2 ? 2.14 * cellScale(p2.name) : 0
    if (loss) {
      // A notch at the exact last footfall stays readable through a crowd.
      g.sprite('white', x, 2.27, -1.77, 0.025, 0.25, undefined, color, alpha * 1.7, 0.12)
      g.sprite('glow', x, 2.26, -1.77, 0.62, 0.74, undefined, color, alpha)
    }
    const dx = x + cut.dir * clamp(fall * 2.6) * 0.95
    const y = 1.1 + 0.24 * Math.sin(clamp(fall * 2.6) * Math.PI)
    // Remain behind the live actors. A negative flash draws the scan-line silhouette.
    g.sprite(p1.name, fx, 1.08, -1.76, s1 * ghost.dir, s1, p1.uv, black, alpha)
    if (p2) g.sprite(p2.name, dx, y, -1.76, -s2 * cut.dir, s2, p2.uv, black, alpha)
    g.blend(true)
    g.sprite(p1.name, fx + 0.04, 1.08, -1.75, s1 * ghost.dir, s1, p1.uv, color, alpha, 0, -1)
    if (p2) g.sprite(p2.name, dx + 0.04, y, -1.75, -s2 * cut.dir, s2, p2.uv, color, alpha, 0, -1)
    if (lap >= 2) {
      g.mirror(0.53)
      g.sprite(p1.name, fx, -1.08, -0.6, s1 * ghost.dir, -s1, p1.uv, color, alpha, 0, -1)
      g.mirror(0)
    }
    if (lap >= 3 && !this.reduced) {
      const lag = cut.frames[Math.max(0, Math.floor(at) - 3)]
      const p3 = heroPose(Object.assign(ghost, lag), g, false)
      const s3 = 2.1 * cellScale(p3.name)
      g.sprite(
        p3.name,
        x + lag.x - cut.x - 0.32,
        1.05,
        -1.751,
        s3 * lag.dir,
        s3,
        p3.uv,
        hue(lap - 1),
        alpha * 0.63,
        0,
        -1,
      )
    }
    g.blend(false)
  }
  charged(x: number, lap: number, time: number) {
    const g = this.g,
      color = hue(lap)
    const beat = this.reduced ? 1 : 0.7 + 0.3 * Math.cos(time * 3 + x)
    g.blend(true)
    g.sprite('glow', x, 0.66, -1.53, 2.28, 2.35, undefined, color, 0.45 * beat)
    g.quad(
      'glow',
      [x - 1.12, 0.006, -1.72],
      [x + 1.12, 0.006, -1.72],
      [x - 1.12, 0.006, 1.32],
      undefined,
      color,
      0.69 * beat,
    )
    for (let j = 0; j < 9; j++) {
      const t = this.reduced ? j / 9 : (time * 0.62 + j * 0.31) % 1
      g.sprite(
        'spark',
        x + 0.38 * Math.sin(j * 51 + t),
        0.1 + 1.86 * t,
        -1.34,
        0.023,
        0.16,
        undefined,
        color,
        Math.sin(t * Math.PI) * 0.85,
      )
    }
    g.blend(false)
  }
}
