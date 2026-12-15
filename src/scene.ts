import { marks } from './details'
import { Echoes, hue } from './echoes'
import { clamp, fieldWarning, Run, type Arm, type Fighter, type Impact } from './fight'
import { Graphics, cell, cellScale, type Ink, type Region, type Texture } from './graphics'
import {
  bayIndex,
  circuitLength,
  lastBay,
  zoneAt,
  objects,
  hash,
  bay as shopWidth,
  district,
  elevation,
  wallWidth,
  wallUV,
  entrances,
  type Opening,
  type Fixture,
  type Wall,
} from './corridor'
import { castBit, extension, heldBits, heldSheet, pose, stance, stature } from './animation'
import { scheduled, warden } from './director'
import { Aftermath } from './aftermath'
import { Gore } from './gore'
const violet: Ink = [0.85, 0.23, 1]
const black: Ink = [0, 0, 0],
  gold: Ink = [1, 0.65, 0.12],
  red: Ink = [1, 0.085, 0.035],
  mint: Ink = [0.34, 1, 1]
const [windup, parry, slip, escape, take, swap] = marks.symbols
// The arms sheet: each weapon lying flat, and what is left of it once it breaks. `size` is the
// world width of its square cell.
const armCells: Record<Arm, { uv: Region; size: number; wreck: Region }> = {
  hammer: { uv: cell(0, 3, 3), size: 0.62, wreck: cell(0, 3, 3) },
  pipe: { uv: cell(1, 3, 3), size: 1.2, wreck: cell(7, 3, 3) },
  bat: { uv: cell(2, 3, 3), size: 1.05, wreck: cell(6, 3, 3) },
  sashimi: { uv: cell(3, 3, 3), size: 0.64, wreck: cell(8, 3, 3) },
  soju: { uv: cell(4, 3, 3), size: 0.46, wreck: cell(5, 3, 3) },
}
// The flash camera firing: where the bulb went off and how long ago.
type Shutter = { x: number; y: number; z: number; age: number }
const bulb: Ink = [0.86, 0.94, 1]
// The security camera's parts in the cctv sheet: each cell, where its swivel joint sits in the
// cell, and where its recording light is. The head turns side, three-quarter, then front-on.
const cctv = {
  mount: { uv: cell(0, 2, 2), joint: [0.488, 0.285] },
  views: [
    { uv: cell(1, 2, 2), joint: [0.406, 0.67], led: [0.765, 0.555], tilt: 1 },
    { uv: cell(2, 2, 2), joint: [0.436, 0.685], led: [0.754, 0.563], tilt: 0.6 },
    { uv: cell(3, 2, 2), joint: [0.5, 0.725], led: [0.585, 0.55], tilt: 0 },
  ],
}
const grime: Ink = [0.66, 0.74, 0.72]
type Debris = { uv: Region; size: number; x: number; y: number; z: number; vx: number; vy: number; rot: number; spin: number; age: number }
// The painted effect sheet: a 4x4 grid, each cell cropped to its painted extent.
function fxCell(i: number, l = 0.04, t = 0.04, w = 0.92, h = 0.92): Region {
  return [((i % 4) + l) / 4, (Math.floor(i / 4) + t) / 4, w / 4, h / 4]
}
const fx = {
  // Brushed edges frame every lane. Speed streaks, a crack or a chain name the threat inside.
  edges: fxCell(0, 0.04, 0.29, 0.92, 0.45),
  lanes: {
    drive: [fxCell(1, 0.09, 0.22, 0.84, 0.6), 0.8],
    break: [fxCell(2, 0.05, 0.3, 0.9, 0.44), 0.8],
    snare: [fxCell(3, 0.04, 0.4, 0.92, 0.24), 0.45],
  } as Record<'drive' | 'break' | 'snare', [Region, number]>,
  grate: fxCell(4),
  cracks: fxCell(6, 0.045, 0.12, 0.9, 0.8),
  steam: [fxCell(8, 0.19, 0.04, 0.65, 0.9), fxCell(9, 0.19, 0.04, 0.65, 0.9)],
  flames: [fxCell(10, 0.18, 0.05, 0.64, 0.9), fxCell(11, 0.18, 0.05, 0.64, 0.9)],
}
const steam: Ink = [0.29, 0.91, 1],
  firelight: Ink = [1, 0.23, 0.035]
const steamEdge: Ink = [0.83, 1, 1],
  ember: Ink = [1, 0.73, 0.19]
const jade: Ink = [0.29, 1, 0.64]
const azure: Ink = [0.3, 0.72, 1]
function tell(f: Fighter, hot: boolean) {
  return f.threat === 'snare' ? gold : f.threat === 'break' ? violet : hot ? red : mint
}
const props = Array.from({ length: 8 }, (_, i) => cell(i, 4, 2))
// The painted marks of the fight and the small wall fixtures.
const decals = { crack: cell(0, 2, 2), glass: cell(1, 2, 2), clock: cell(2, 2, 2), plaque: cell(3, 2, 2) }
const tube = cell(0, 2, 1)
const hands: Ink = [0.06, 0.05, 0.07]
// Decals are unlit, so they take the corridor's shade by hand.
const plaster: Ink = [0.5, 0.57, 0.58],
  shards: Ink = [0.66, 0.78, 0.82]
const dimensions: Partial<Record<Fixture['type'], readonly [number, number]>> = {
  cabinet: [0.94, 2.38],
  clock: [1.03, 2.19],
  panel: [0.98, 2.96],
  case: [1.03, 1.93],
  hose: [0.85, 2.19],
}
const dropZ = 1.03
// Place the bottom of the painted item on the floor, accounting for transparent padding.
const drops = [0.025, 0.025, 0.044, 0.065].map((inset, i) => ({
  uv: cell(i, 2, 2),
  size: i === 2 ? 0.55 : 0.62,
  base: -inset,
}))
const signs: Partial<Record<Wall, number[]>> = {
  wall: [2, 3],
  burn: [2, 3],
  neon: [2, 3],
  diner: [6],
  karaoke: [6],
  clinic: [7],
  laundry: [7],
  arcade: [7],
}
const smooth = (v: number) => clamp(v) ** 2 * (3 - 2 * clamp(v))
type Spark = { x: number; y: number; z: number; vx: number; vy: number; life: number; ink: Ink }
type Burst = Impact & { age: number; ink: Ink }
export class Scene {
  readonly g: Graphics
  pocket?: { x: number; y: number }
  private sparks: Spark[] = []
  private bursts: Burst[] = []
  private clock = 0
  // Eased blackout level. The lights stutter as they come back.
  private dim = 0
  // The wave whose lineup was last folded into a sheet mask, and that mask.
  private lineup = [-1, 0]
  private trail: {
    x: number
    y: number
    z: number
    w: number
    h: number
    body: Region
    name: Texture
    time: number
  }[] = []
  private aftermath = new Aftermath()
  readonly gore = new Gore()
  private debris: Debris[] = []
  private shutter?: Shutter
  // Where each wall camera is pointing, keyed by its x. It follows the hero a beat behind.
  private aims = new Map<number, number>()
  private echoes: Echoes
  private panel = 0
  private flash?: Burst
  private tubeX = 0
  private push = 0
  private swing = 0
  private origin = 0
  private kick = 0
  private reduced = matchMedia('(prefers-reduced-motion:reduce)').matches
  constructor(graphics: Graphics) {
    this.g = graphics
    this.echoes = new Echoes(graphics, this.reduced)
    this.reset()
  }
  reset() {
    this.sparks.length = this.bursts.length = 0
    this.clock = this.kick = 0
    this.flash = this.shutter = undefined
    this.aims.clear()
    this.lineup[0] = -1
    this.panel = this.push = this.swing = 0
    this.trail.length = 0
    this.pocket = undefined
    this.aftermath.clear()
    this.gore.clear()
    this.debris.length = 0
  }
  impact(e: Impact) {
    this.gore.impact(e)
    if (e.kind === 'flash') this.shutter = { x: e.x + e.dir * 0.55, y: 1.5, z: e.z, age: 0 }
    if (e.kind === 'snap' && e.arm) {
      const { wreck, size } = armCells[e.arm]
      this.debris.push({ uv: wreck, size, x: e.x, y: e.y, z: e.z, vx: e.dir * 2.4, vy: 2.6, rot: 0, spin: -e.dir * 9, age: 0 })
    }
    const crash = ['wood', 'glass', 'electric'].includes(e.kind)
    if (crash || e.kind === 'print' || e.kind === 'scuff') this.aftermath.add(e)
    if (crash || e.kind === 'resonance') {
      this.swing = 1
      this.origin = e.x
    }

    if (e.kind === 'wind') this.panel = 0.075
    const big =
      crash ||
      e.kind === 'resonance' ||
      e.kind === 'finish' ||
      e.kind === 'slam' ||
      e.kind === 'domino' ||
      e.kind === 'slip' ||
      e.kind === 'fracture' ||
      e.kind === 'stagger' ||
      e.kind === 'crack' ||
      e.kind === 'counter'
    const hit = big || e.kind === 'thud' || e.kind === 'hurt'
    if (hit) this.push = (big ? 0.07 : 0.028) * e.dir
    const ink =
      e.kind === 'counter' || e.kind === 'slip' || e.kind === 'glass' || e.kind === 'electric'
        ? mint
        : e.kind === 'hurt'
          ? red
          : gold
    if (!hit && e.kind !== 'dash' && e.kind !== 'charge') return
    if (hit) this.kick = big ? 0.056 : 0.022
    const burst = { ...e, age: 0, ink }
    this.bursts.push(burst)
    if (hit || crash) this.flash = burst
    for (let j = 0; j < (big ? 34 : 14) && this.sparks.length < 240; j++) {
      this.sparks.push({
        x: e.x,
        y: hit ? e.y : 0.08,
        z: e.z,
        vx: (Math.random() - 0.31) * e.dir * 11,
        vy: (Math.random() - 0.32) * 9,
        life: 0.12 + Math.random() * 0.32,
        ink: j % 4 ? ink : red,
      })
    }
  }
  private particles(dt: number) {
    const g = this.g
    g.blend(true)
    for (let j = this.bursts.length - 1; j >= 0; j--) {
      const b = this.bursts[j]
      b.age += dt
      if (b.age > 0.18) {
        if (b === this.flash) this.flash = undefined
        this.bursts.splice(j, 1)
        continue
      }
      const a = 1 - b.age / 0.18
      if (b.kind === 'dash' || b.kind === 'charge') {
        g.sprite('glow', b.x, 0.82, b.z, 3, 0.13, undefined, red, a)
        continue
      }
      const size = b.kind === 'thud' ? 0.89 : 1.48
      g.sprite('glow', b.x, b.y, b.z, size * 1.6, size, undefined, b.ink, a * 0.86)
      g.sprite('impact', b.x, b.y, b.z, size * (1.4 - a * 0.6), size, undefined, b.ink, a, b.dir * 0.5)
      g.sprite('impact', b.x, b.y, b.z, size * 0.61, size * 0.56, undefined, undefined, a * 0.63, 0)
    }
    for (let j = this.sparks.length - 1; j >= 0; j--) {
      const s = this.sparks[j]
      s.life -= dt
      s.x += s.vx * dt
      s.y += s.vy * dt
      s.vy -= 17 * dt
      if (s.life < 0 || s.y < 0) {
        this.sparks[j] = this.sparks[this.sparks.length - 1]
        this.sparks.pop()
        continue
      }
      g.sprite(
        'spark',
        s.x,
        s.y,
        s.z,
        0.04 + 0.023 * Math.abs(s.vx),
        0.021,
        undefined,
        s.ink,
        clamp(s.life * 8),
        Math.atan2(s.vy, s.vx),
      )
    }
    g.blend(false)
  }
  private bridge(x: number, camera: number, pane?: Fixture) {
    const g = this.g
    const offset = clamp(0.19 + (camera - x) * 0.052, 0, 0.38)
    g.plane('city', x, 0, -1.81, shopWidth + 0.02, 3.9, [offset, 0, 0.62, 1], [0.76, 1.05, 1.28])
    for (let j = 0; j < 130; j++) {
      const seed = hash(j)
      const y = 3.9 - (((seed % 1000) * 0.0039 + this.clock * (3.4 + (seed % 5))) % 3.9)
      g.sprite(
        'spark',
        x + (seed % 1000) * shopWidth * 0.001 - shopWidth * 0.5,
        y,
        -1.805,
        0.16,
        0.008,
        undefined,
        mint,
        0.36,
        1.2,
      )
    }
    // Fit the glass inside one mullion bay, behind the painted rail and sill.
    const [texture, index] = objects.pane
    if (pane && g.has(texture)) {
      const [u, v, w, h] = props[index + (pane.broken ? 4 : 0)]
      g.plane(
        texture,
        pane.x,
        0.84,
        -1.802,
        1,
        2.66,
        [u + w * 0.2, v + h * 0.29, w * 0.6, h * (pane.broken ? 0.57 : 0.7)],
        [0.69, 0.87, 1],
        0.8,
      )
    }
    if (pane?.cracked && !pane.broken) g.plane('decals', pane.x, 1, -1.801, 1, 1.2, decals.crack, shards)
    if (!this.reduced && Math.sin(this.clock * 2.8) > 0.997)
      g.plane('white', x, 0, -1.803, shopWidth, 3.9, undefined, mint, 0.33)
  }
  private doorLight({ wall, x }: Opening): Ink {
    return wall === 'station' || wall === 'wall' || wall === 'diner' ? [1, 0.52, 0.19] : district(x).light
  }
  private flicker(i: number) {
    return !this.reduced && Math.sin(this.clock * 3 + bayIndex(i) * 9) > 0.989 ? 0.56 : 1
  }
  private entrance(door: Opening, tint: Ink, run: Run, cameraZ: number) {
    const { wall, age } = door
    const x =
      door.x +
      (this.reduced
        ? 0
        : 0.012 * this.swing * Math.sin(this.clock * 71) * clamp(1 - Math.abs(door.x - this.origin) / 5))
    const { u, v, du, dv, width: w, height: h, base: y, motion, tile, duration, glass, lead } = entrances[wall]!
    const g = this.g,
      z = -1.8
    // A cropped shadow crosses the original window before the panels part.
    if (glass && age < lead) {
      const f = run.foes.find((f) => f.entry === wall && f.x === door.x)
      const frame = f && pose(f, g, false)
      if (!frame) return
      const [cx, cy, gw, gh] = glass
      const { name, uv } = frame
      const progress = age / lead
      const width = gw * w,
        height = gh * h
      const crop = (0.33 * width) / height
      const shadow: Region = [
        uv[0] + uv[2] * (0.53 - crop / 2 + (progress - 0.5) * 0.21),
        uv[1] + uv[3] * 0.09,
        uv[2] * crop,
        uv[3] * 0.33,
      ]
      if (uv.bounds) {
        const [l, t, r, b] = uv.bounds
        const u = 0.53 - crop / 2 + (progress - 0.5) * 0.21
        shadow.bounds = [
          clamp((l - u) / crop),
          clamp((t - 0.09) / 0.33),
          clamp((r - u) / crop),
          clamp((b - 0.09) / 0.33),
        ]
      }
      g.sprite(
        name,
        x + (cx - 0.5) * w,
        y + (1 - cy) * h,
        z,
        width * f.dir,
        height,
        shadow,
        black,
        0.75 * Math.sin(progress * Math.PI),
      )
      return
    }
    const p = smooth((age - lead) / duration)
    if (!p) return
    // Only replace the recess. Moving panels sample the very same wall and normal map.
    if (motion !== 'open') {
      // Look through the opening at the room's native aspect ratio. Each atlas cell
      // has four pixels of extrusion on all sides, outside the 168 x 292 painting.
      const rw = Math.min(168, (292 * w) / h)
      const rh = Math.min(292, (168 * h) / w)
      const pan = clamp((x - run.camera) * 0.14, -0.5, 0.5)
      const uv: Region = [
        ((tile % 4) * 176 + 4 + (168 - rw) * (0.5 + pan)) / 704,
        (Math.floor(tile / 4) * 300 + 4 + (292 - rh) / 2) / 900,
        rw / 704,
        rh / 900,
      ]
      g.plane('rooms', x, y, z, w, h, uv, [0.86, 0.85, 0.85])
      if (run.circuit >= 2 && p === 1) this.echoes.watcher(run, x, y, z, w, h, age)
    }
    const rest = 1 - p
    if (motion === 'slide' && rest > 0) {
      const width = (w * rest) / 2
      for (const side of [-1, 1]) {
        const start = side > 0 ? 0.5 : p / 2
        g.plane(
          wall,
          x + side * (w - width) * 0.5,
          y,
          z,
          width,
          h,
          [u + start * du, v, (du * rest) / 2, dv],
          tint,
        )
      }
    } else if (motion === 'shutter' && rest > 0) {
      g.plane(wall, x, y + p * h, z, w, h * rest, [u, v + p * dv, du, dv * rest], tint)
    } else if (motion === 'pocket') {
      if (rest > 0) g.plane(wall, x - p * w * 0.5, y, z, w * rest, h, [u + p * du, v, du * rest, dv], tint)
      // The diner's projecting sign covers the upper left corner of the sliding panel.
      const sw = 29 / 1568,
        sh = 45 / 672
      const signWidth = (w * sw) / du,
        signHeight = (h * sh) / dv
      g.plane(wall, x - (w - signWidth) / 2, y + h - signHeight, z, signWidth, signHeight, [u, v, sw, sh], tint)
    } else if (motion === 'left' || motion === 'right' || motion === 'double') {
      const double = motion === 'double'
      const angle = p * 1.44
      const span = double ? w / 2 : w
      const reach = span * Math.cos(angle)
      const depth = span * Math.sin(angle)
      const shade = 1 - p * 0.46
      const ink: Ink = [tint[0] * shade, tint[1] * shade, tint[2] * shade]
      for (const side of [-1, 1]) {
        if ((side < 0 && motion === 'right') || (side > 0 && motion === 'left')) continue
        const hinge = x + (side * w) / 2
        // Inward-swinging leaves disappear behind the jamb when seen from the side.
        if (reach * (cameraZ - z) + side * (hinge - run.camera) * depth <= 0) continue
        const edge = hinge - side * reach
        g.quad(
          wall,
          [hinge, y + h, z],
          [edge, y + h, z - depth],
          [hinge, y, z],
          [side < 0 ? u : u + du, v, (-side * du) / (double ? 2 : 1), dv],
          ink,
        )
      }
    }
    const light = this.doorLight(door)
    g.blend(true)
    g.plane('glow', x, y, z + 0.02, w * 1.9, h * 1.2, undefined, light, p * 0.21)
    g.quad(
      'glow',
      [x - w * 1.3, 0.005, z],
      [x + w * 1.3, 0.005, z],
      [x - w * 1.3, 0.005, z + 3.3],
      [0, 0.5, 1, 0.5],
      light,
      p * 0.44,
    )
    if (wall === 'plant' || wall === 'neon') {
      const mist = this.reduced ? 0 : Math.sin(this.clock * 2) * 0.15
      g.sprite('glow', x + mist, 0.35 + mist * 0.4, -1.25, 2.4, 0.9, undefined, light, p * 0.32)
    }
    g.blend(false)
  }
  private sign(i: number, seed: number, salt: number) {
    const options = signs[elevation(i, seed)]
    return options?.[(salt >>> 3) % options.length]
  }
  private wallTint(i: number, salt: number, fixture?: Fixture): Ink {
    const flicker = Math.sin(this.clock * 31 + salt) * 0.018 + (1 - this.flicker(i)) * 0.4
    const dark =
      fixture?.broken && (fixture.type === 'machine' || fixture.type === 'speaker') ? fixture : undefined
    const dim =
      (dark ? (dark.age < 0.7 && Math.sin(dark.age * 47) > 0 ? 0.7 : 0.36) : 0.71) -
      flicker -
      0.018 * (salt % 5)
    return [dim * 0.84, dim * 1.04, dim * 1.09]
  }
  private hall(run: Run, t: number, cameraZ: number, actors: ReturnType<Scene['poses']>, dt: number) {
    const g = this.g
    const center = Math.floor(run.camera / shopWidth)
    const seed = run.street.seed
    const radius = Math.ceil((g.aspect * 7.2) / (g.scale * shopWidth * 2))
    if (run.wave !== this.lineup[0]) {
      let due = 0
      for (const wave of [run.wave, run.wave + 1]) {
        for (const role of run.lineup(wave)) due |= castBit(role)
        const boss = scheduled(wave)
        if (boss) due |= castBit(boss.role, boss)
      }
      this.lineup = [run.wave, due]
    }
    // A checkpoint offer may become the Warden's duel. His inmates come out only once he is hurt,
    // so their sheet can wait for the duel itself.
    let cast =
      this.lineup[1] |
      (run.offer || run.duel ? castBit(warden.role, warden) : 0) |
      (run.duel ? castBit('rush', undefined, true) : 0)
    for (const f of run.foes) cast |= castBit(f.role, f.boss, f.inmate)
    for (const f of run.fallen) if (Math.abs(f.x - run.camera) < 9) cast |= castBit(f.role, f.boss, f.inmate)
    // Keep the released item through the follow-through. Near the change of costume both of its sheets
    // are wanted, so the weapon in hand never vanishes while the new one loads.
    const worn = run.condition >= 2
    const battered = worn || run.wear >= 45
    const item = run.armed?.kind ?? (run.hero.move === 'swing' || run.hero.move === 'hurl' ? run.wielded : undefined)
    if (item) cast |= heldBits(item, worn) | (battered && !(worn && g.has(heldSheet(item, true))) ? heldBits(item, !worn) : 0)
    for (const a of run.arms) cast |= heldBits(a.kind, worn)
    if (run.hero.move === 'flash' || run.pockets.some((p) => p?.item === 3)) cast |= heldBits('camera', worn)
    g.stream(center, radius, seed, battered, cast)
    const far = t === 1 ? radius : 4
    // The near wall tracks beyond the camera until the turn carries it out of view.
    const near = Math.max(1.8, cameraZ + 1.05)
    g.quad(
      'ground',
      [run.camera - 22, 0, -1.82],
      [run.camera + 44, 0, -1.82],
      [run.camera - 22, 0, 7],
      [(run.camera % 5.5) / 5.5, 0, 12, 8.82 / 5.5],
      [0.48, 0.63, 0.69],
    )
    const start = run.camera - 22,
      end = run.camera + 44
    g.quad(
      'ground',
      [start, 3.9, 7],
      [end, 3.9, 7],
      [start, 3.9, -2],
      [(run.camera % 4) / 4, 0, 16.5, 2.25],
      [0.34, 0.47, 0.51],
    )
    if (t < 1) {
      g.quad('white', [40, 4, -2], [40, 4, 7], [40, 0, -2])
    }
    for (let i = center + far; i >= center - radius; i--) {
      const x = (i + 0.5) * shopWidth
      const salt = hash(seed + bayIndex(i) * 37)
      const shop = elevation(i, seed)
      const fixture = run.street.fixtures.find((f) => f.index === i)
      const tint = this.wallTint(i, salt, fixture)
      const w = wallWidth
      const z = -1.8
      if (t < 1) {
        g.plane(elevation(i + 1, seed), x, 0, near, w, 3.9, wallUV, tint)
        for (let j = -1; j <= 1; j++) {
          const a = x + j * 3
          g.quad(
            'white',
            [a, 3.8, -0.78],
            [a + 0.16, 3.8, -0.78],
            [a, 3.8, 0.78],
            undefined,
            [0.7, 0.94, 0.89],
            1 - t,
          )
          g.sprite('glow', a, 3.77, 0, 3.6, 0.9, undefined, mint, 0.4 * (1 - t))
        }
      }
      g.mirror(1)
      g.plane(shop, x, 0, z, w, -3.9, wallUV, undefined, 0.84)
      g.mirror(0)
      if (shop === 'transit' && g.has(shop) && g.has('city')) this.bridge(x, run.camera, fixture)
      g.plane(shop, x, 0, z, w, 3.9, wallUV, tint)
    }
    for (let i = center - radius; i <= center + radius; i++) {
      const shop = elevation(i, seed)
      const seam = i * shopWidth
      const pass = Math.floor(i / (lastBay + 1))
      if (shop === 'landing' && g.has('landing')) this.echoes.landing(run, seam, pass + 1)
      const fracture = run.street.fractures[bayIndex(i)]
      if (fracture !== undefined && fracture < seam - 0.01) {
        const x = seam + (((fracture % shopWidth) + shopWidth) % shopWidth)
        g.plane('decals', x, 0.27, -1.799, 1.71, 1.71, decals.crack, plaster)
      }
      if (shop === 'wall' || shop === 'clinic') this.watch(run, seam + (shop === 'wall' ? 1.04 : 0.68), dt)
      if (shop === 'wall') this.clockFace(seam + 3.86, pass > 0 && !this.reduced ? run.elapsed * (0.67 + 0.14 * Math.min(pass, 8)) : 0)
      const door = entrances[shop]
      if (door && shop === 'hotel')
        g.plane('decals', seam + door.offset - door.width / 2 - 0.27, 1.9, -1.72, 0.39, 0.39, decals.plaque, [0.7, 0.74, 0.72])
    }
    this.echoes.playback(run)
    for (const mark of run.scars) g.plane('decals', mark.x, mark.y - 0.81, -1.799, 1.71, 1.71, decals.crack, plaster)
    // Project the shadows on the tiles before drawing anything that stands proud of them.
    for (const { name, x, y, h, size, f, body, alpha, rot, rig, entry } of actors) {
      if (f === run.hero && this.echoes.shadow(run)) continue
      g.sprite(
        name,
        x + clamp(x - this.tubeX, -2.7, 2.7) * 0.18,
        y + h * 0.57,
        -1.799,
        size * f.dir * 1.11,
        h * 1.13,
        body,
        black,
        alpha * 0.5 * t * (1 - entry),
        rot,
        0,
        rig,
      )
    }

    for (const door of run.street.openings) {
      if (door.age >= 0 && Math.abs(door.index - center) <= radius && g.has(door.wall) && g.has('rooms')) {
        const i = door.index
        const tint = this.wallTint(
          i,
          hash(seed + bayIndex(i) * 37),
          run.street.fixtures.find((f) => f.index === i),
        )
        this.entrance(door, tint, run, cameraZ)
      }
    }
    for (const fixture of run.street.fixtures) {
      if (
        fixture.type !== 'pane' &&
        fixture.index >= center - radius &&
        fixture.index <= center + far &&
        g.has(elevation(fixture.index, seed))
      )
        this.fixture(fixture)
    }
    // Commutative light spills share one batch. Opaque seam covers must go first.
    const z = -1.8
    for (let i = center + far; i >= center - radius; i--)
      g.plane('glow', i * shopWidth, 0, z + 0.04, 2, 5, undefined, black, 0.89)
    const alpha = smooth(t * 3)
    for (let i = center + far; i >= center - radius; i--) {
      const seam = i * shopWidth
      const salt = hash(seed + bayIndex(i) * 37)
      g.plane('props', seam, 0, z + 0.15, 0.58, 3.96, props[salt % 2], [0.51, 0.64, 0.68])
      const type = this.sign(i, seed, salt)
      if (type) {
        const y = type === 6 ? 2.76 : 2.23
        g.plane('props', seam, y, -1.56, type === 6 ? 0.55 : 0.51, 3.86 - y, props[type], undefined, alpha)
      }
    }
    g.blend(true)
    for (let i = center + far; i >= center - radius; i--) {
      const seam = i * shopWidth,
        x = seam + shopWidth / 2
      const light = district(bayIndex(i) === lastBay ? 0 : x).light
      const salt = hash(seed + bayIndex(i) * 37)
      const flicker = (1 - this.flicker(i)) * 0.4
      const type = this.sign(i, seed, salt)
      if (type) {
        const neon = type === 3 ? mint : type === 7 ? gold : red
        g.plane('glow', seam, 1.4, -1.42, 2.5, 3, undefined, neon, (0.28 - flicker) * alpha)
        g.plane('glow', seam, -1.38, z, 1.6, 2.95, undefined, neon, 0.23 * alpha)
      }
      for (const j of [-1, 1]) {
        g.plane('glow', x + j * 2.43, 1.1, z + 0.12, 5.8, 4.64, undefined, light, 0.22 - flicker * 0.5)
        g.plane('glow', x + j * 2.43, -0.95, z + 0.14, 3.2, 1.8, undefined, light, 0.19)
      }
      if (salt % 2)
        g.plane('glow', x + Math.sin(this.clock * 0.37) * 1.2, 0.01, -0.69, 8, 1.48, undefined, mint, 0.09)
    }
    g.blend(false)
    for (let i = center - 1; i <= center + 1; i++) {
      const anchor = (i + 0.44) * shopWidth
      const swing = this.sway(anchor)
      const bulb = anchor + 0.59 * Math.sin(swing)
      const y = 3.87 - 0.59 * Math.cos(swing)
      const light = district(bayIndex(i) === lastBay ? 0 : anchor).light
      g.sprite('white', (anchor + bulb) / 2, (3.87 + y) / 2, -1, 0.024, 0.64, undefined, black, 1, swing)
      const f = run.street.fixtures.find((f) => f.index === i)
      const power = this.lamp(run, i)
      g.sprite(
        'details',
        bulb,
        y,
        -1,
        1.41,
        0.19,
        tube,
        power > 0.4 ? [0.77, 0.85, 0.84] : [0.19, 0.2, 0.22],
        1,
        swing,
      )
      g.blend(true)
      g.sprite('glow', bulb, y - 0.035, -1, 1.8, 0.18, undefined, light, power * 0.84, swing)
      g.sprite('glow', bulb, y - 0.17, -1, 3.6, 1.2, undefined, light, 0.46 * power, swing)
      if (f?.broken && !this.reduced && f.age < 2.2) {
        for (let j = 0; j < 22; j++) {
          const t = clamp((f.age - j * 0.016) * 0.56)
          const drift = Math.sin(j * 37) * (0.61 + t * 0.64)
          g.sprite(
            'spark',
            bulb + drift,
            3.18 - 3.2 * t * t,
            -0.86,
            0.027,
            0.048,
            undefined,
            [0.59, 0.63, 0.56],
            0.56 * (1 - t),
            j + t * 4,
          )
        }
      }
      g.blend(false)
    }
    g.plane('cables', run.camera, 3.36, -0.3, 14, 1.11, undefined, black, t)
  }
  private lamp(run: Run, index: number) {
    const f = run.street.fixtures.find((f) => f.index === index)
    if (f?.broken && objects[f.type][2] === 'electric')
      return !this.reduced && f.age < 0.72 && Math.sin(f.age * 39) > 0.63 ? 0.96 : 0.14
    return this.flicker(index)
  }
  private fixture(f: Fixture) {
    const g = this.g,
      x = f.x
    const [texture, index] = objects[f.type]
    if (!g.has(texture)) return
    const [w, h] = dimensions[f.type] ?? [1.31, 2.52]
    g.plane('glow', x, 0, -1.74, 2 * w, h * 1.2, undefined, black, 0.83)
    g.quad(
      'glow',
      [x - 0.92, 0.003, -1.81],
      [x + 0.92, 0.003, -1.81],
      [x - 0.92, 0.003, -0.98],
      [0, 0.48, 1, 0.52],
      black,
      0.95,
    )
    g.plane(texture, x, 0, -1.705, w, h, props[index + (f.broken ? 4 : 0)], [0.74, 0.84, 0.88])
    if (f.cracked && !f.broken) {
      g.plane('decals', x, 0.68, -1.63, 1.25, 1.34, decals.crack, shards)
      g.plane('decals', x - 0.27, 0.48, -1.62, 0.66, 0.65, decals.crack, shards)
    }
    if (!f.broken && ['machine', 'case', 'medicine', 'cabinet', 'screens'].includes(f.type)) {
      g.blend(true)
      g.plane('glow', x, 0.46, -1.46, 2.34, 2.12, undefined, mint, 0.2)
      g.plane('glow', x, -0.86, -1.39, 1.47, 1.54, undefined, mint, 0.29)
      g.blend(false)
    }
  }
  private floor(run: Run) {
    const g = this.g
    // Resting cels never enter the AI, collision or shadow-projection passes.
    const visible = run.fallen.filter((f) => Math.abs(f.x - run.camera) < 8)
    for (const f of visible) g.sprite('glow', f.x, 0.015, f.z, 2.7, 0.28, undefined, black, 0.84)
    for (const pass of [-1, 1]) {
      g.mirror(pass < 0 ? 0.4 : 0)
      // Wreckage lies on the wet floor, over the reflections and under the bodies that fall onto it.
      if (pass > 0) this.wreckage(run)
      for (const f of visible) {
        const frame = pose(f, g, false)
        if (!frame) continue
        const { name, uv } = frame
        const size = stature(f) * cellScale(name)
        g.sprite(
          name,
          f.x,
          (pass * size) / 2,
          f.z,
          size * f.dir,
          pass * size,
          uv,
          [0.6, 0.66, 0.69],
          pass < 0 ? 0.62 : 0.95,
          0,
          0,
          undefined,
          f.variant,
        )
      }
    }
    if (run.field) this.hazard(run.field)
  }
  private wreckage(run: Run) {
    const g = this.g
    for (const f of run.street.fixtures) {
      const x = f.x
      if (!f.broken || Math.abs(x - run.camera) > 8) continue
      const material = objects[f.type][2]
      if (material !== 'wood')
        g.quad(
          'decals',
          [x - 1.1, 0.008, -1.6],
          [x + 1.1, 0.008, -1.6],
          [x - 1.1, 0.008, 1],
          decals.glass,
          shards,
          0.82,
        )
      if (f.echo) this.echoes.charged(x, Math.floor(f.index / (lastBay + 1)), run.elapsed)
      if (material === 'electric' && !this.reduced && Math.sin(this.clock * 7 + x) > 0.94) {
        g.blend(true)
        g.sprite('impact', x, 0.83, -1.45, 0.62, 0.62, undefined, mint, 0.78, this.clock * 5)
        g.blend(false)
      }
    }
  }
  private hazard(patch: NonNullable<Run['field']>) {
    const g = this.g
    const { x, age, radius: r, fire } = patch
    const t = clamp(1 + age / fieldWarning)
    const fade = clamp(5 * (patch.duration - age))
    const strength = (0.45 + 0.54 * t * t) * fade
    const ink = fire ? firelight : steam,
      highlight = fire ? ember : steamEdge
    // A hazard spans every depth lane. Its edges stay fixed while the gold sparks converge.
    g.blend(true)
    g.quad(
      'telegraphs',
      [x - r * 1.3, 0.005, -1.5],
      [x + r * 1.3, 0.005, -1.5],
      [x - r * 1.3, 0.005, 1.45],
      marks.glow,
      ink,
      (0.14 + t * 0.33) * fade,
    )
    g.quad(
      'fx',
      [x - r, 0.01, -1.28],
      [x + r, 0.01, -1.28],
      [x - r, 0.01, 1.18],
      fire ? fx.cracks : fx.grate,
      ink,
      (fire ? 1.1 : 0.85) * strength,
    )
    for (const side of [-1, 1]) {
      const edge = x + side * r * 0.945
      g.sprite('telegraphs', edge, 0.03, 0.89, 0.44, 0.21, marks.glow, ink, strength * 0.64)
      g.sprite('telegraphs', edge, 0.035, 1, 0.115, 0.036, marks.spark, highlight, strength, side * 0.43)
      if (age < 0) {
        const marker = x + side * r * (1 - t)
        g.sprite('telegraphs', marker, 0.036, 1.08, 0.34, 0.15, marks.glow, gold, strength * 0.93)
        g.sprite('telegraphs', marker, 0.04, 1.08, 0.094, 0.053, marks.spark, [1, 0.88, 0.48], 1, side * 0.7)
        g.sprite('telegraphs', marker, 0.04, 1.08, 0.29, 0.011, marks.spark, [1, 0.7, 0.19], 0.84)
      }
    }
    if (age < 0) {
      if (fire) this.embers(x, r, t)
      else this.vents(x, r, t, strength)
      g.blend(false)
      return
    }
    const color = fire ? red : mint
    g.sprite('telegraphs', x, 0.25, -0.55, 3 * r, 2.34, marks.glow, color, 0.77 * fade)
    g.quad(
      'telegraphs',
      [x - 1.65 * r, 0.02, -1.12],
      [x + 1.65 * r, 0.02, -1.12],
      [x - 1.65 * r, 0.02, 1.67],
      marks.glow,
      color,
      0.9 * fade,
    )
    if (fire) {
      for (let j = 0; j < 9; j++) {
        const a = age * 12 + j * 17
        const height = (0.95 + 0.22 * Math.cos(a) + 0.16 * Math.sin(a * 0.64)) * (j % 3 ? 1 : 1.4)
        const dx = r * ((j - 4) * 0.21 + 0.06 * Math.sin(a * 0.37))
        g.sprite(
          'fx',
          x + dx,
          height * 0.47,
          -0.58 + (j % 3) * 0.36,
          (j % 2 ? -0.62 : 0.58) * (0.9 + 0.1 * Math.sin(a * 1.3)),
          height,
          fx.flames[j % 2],
          j % 3 ? firelight : ember,
          fade * (0.75 + 0.25 * Math.sin(a * 2.1)),
          0.08 * Math.sin(a),
        )
      }
      for (let j = 0; j < 19; j++) {
        const p = (age * (0.95 + (j % 4) * 0.17) + j * 0.36) % 1
        g.sprite(
          'spark',
          x + r * (0.85 * Math.sin(j * 19) + 0.09 * Math.sin(6 * p)),
          0.24 + p * 1.6,
          -0.21,
          0.03,
          0.086,
          undefined,
          gold,
          (1 - p) * fade,
          0.4 * Math.sin(j),
        )
      }
      g.blend(false)
    } else {
      for (let j = 0; j < 5; j++) {
        const p = (age * 1.4 + j / 5) % 1
        g.sprite(
          'fx',
          x + (j - 2) * r * 0.35,
          0.9 + p * 1.1,
          -0.54,
          (j % 2 ? -1 : 1) * r * (0.9 + 0.6 * p),
          2.1,
          fx.steam[j % 2],
          steamEdge,
          fade * (1 - p) * 0.8,
          0.1 * (j - 2),
        )
      }
      g.blend(false)
    }
  }
  private embers(x: number, r: number, t: number) {
    const g = this.g
    for (let j = 0; j < (this.reduced ? 10 : 36); j++) {
      const p = ((this.reduced ? 0 : t * 1.55) + j * 0.3721) % 1
      const u = x + r * (Math.sin(31.32 * j) * 0.81 + Math.sin(8 * p + j) * 0.052)
      const z = 0.91 * Math.cos(16.05 * j),
        y = 0.015 + p * p * (0.18 + 0.7 * t) * (0.61 + 0.41 * Math.sin(j))
      const a = (1 - p) * (0.72 + 0.7 * t)
      g.sprite('telegraphs', u, y, z, 0.23, 0.18, marks.glow, firelight, 0.82 * a)
      g.sprite(
        'telegraphs',
        u,
        y,
        z,
        0.014 + 0.024 * (1 - p),
        0.03 + 0.05 * p,
        marks.spark,
        ember,
        a * 1.38,
        -0.4 * Math.cos(j),
      )
    }
  }
  private vents(x: number, r: number, t: number, strength: number) {
    const g = this.g
    for (let j = -1; j <= 1; j++) {
      const u = x + j * r * 0.59,
        z = 0.36 + j * 0.25,
        wave = this.reduced ? 0 : Math.sin(j * 7.5 + t * 8),
        h = 0.25 + (0.59 + 0.13 * wave) * t
      g.sprite(
        'telegraphs',
        u,
        0.48 * h,
        z,
        (j === 0 ? -0.54 : 0.58) * (0.85 + 0.16 * wave),
        h,
        fx.steam[(j + 1) % 2],
        [0.68, 0.95, 1],
        (0.28 + 0.44 * t) * strength,
        0.07 * wave,
      )
      g.sprite('telegraphs', u, 0.075, z, 0.47, 0.22, marks.glow, steam, strength * 0.36)
      if (this.reduced) continue
      for (let i = 0; i < 3; i++) {
        const p = (t * 1.1 + i * 0.333 + j * 0.089 + 1) % 1
        g.sprite(
          'telegraphs',
          u + 0.092 * Math.sin(8 * p + j * 2.4),
          0.085 + p * (0.22 + 0.49 * t),
          z,
          0.28 + p * 0.48,
          0.36 + p * 0.6,
          marks.mist,
          [0.71, 0.91, 1],
          (1 - p) * (0.1 + t * 0.18),
          0.16 * wave,
        )
      }
    }
  }
  // Weapons lying in the corridor: a low warm glow marks them, and the hand icon shows when in reach.
  private armory(run: Run) {
    const g = this.g,
      reach = run.reachable
    const bob = this.reduced ? 0 : 0.026 * Math.sin(run.elapsed * 4)
    for (const a of run.arms) {
      const { uv, size } = armCells[a.kind]
      const near = a === reach
      g.blend(true)
      g.sprite('glow', a.x, 0.03, a.z, size * 1.25, 0.2, undefined, gold, near ? 0.62 : 0.3)
      g.blend(false)
      g.sprite('arms', a.x, 0.07, a.z, size, size, uv)
      if (near) g.sprite('telegraphs', a.x, 0.52 + bob, a.z, 0.3, 0.3, run.armed ? swap : take)
    }
  }
  // The plain wall's clock stands still on the first pass; on later laps its hands run, faster each lap.
  private clockFace(x: number, turned: number) {
    const g = this.g,
      y = 2.73,
      z = -1.74
    g.sprite('decals', x, y, z, 0.51, 0.51, decals.clock, [0.74, 0.87, 0.86])
    // Stopped at ten past ten. Angles run clockwise from twelve; a short tail crosses the hub.
    const minute = Math.PI / 3 + turned,
      hour = ((10 + 1 / 6) / 12) * Math.PI * 2 + turned / 12
    for (const [angle, length, width] of [
      [hour, 0.085, 0.017],
      [minute, 0.128, 0.011],
    ])
      g.sprite('white', x + Math.sin(angle) * length * 0.42, y + Math.cos(angle) * length * 0.42, z + 0.004, width, length, undefined, hands, 1, -angle)
  }
  // A security camera on the plain wall turns on its mount to follow the hero, a beat behind him,
  // and looks further down the closer he gets.
  private watch(run: Run, x: number, dt: number) {
    const g = this.g
    const print = run.circuit ? this.echoes.surveillance(run, x) : undefined
    const target = (print ?? run.hero.x) - x
    const last = this.aims.get(x)
    const aim = this.reduced || last === undefined ? target : last + (target - last) * (1 - Math.exp(-dt * 3.2))
    this.aims.delete(x)
    this.aims.set(x, aim)
    if (this.aims.size > 12) this.aims.delete(this.aims.keys().next().value!)
    const side = aim < 0 ? -1 : 1,
      far = Math.abs(aim)
    const view = cctv.views[far > 1.6 ? 0 : far > 0.5 ? 1 : 2]
    // The lens hangs about 1.3 m above his eyes.
    const tilt = -side * view.tilt * Math.atan2(1.3, far) * 0.55
    const size = 0.56,
      jx = x,
      jy = 2.86,
      z = -1.5
    const [mu, mv] = cctv.mount.joint
    g.sprite('cctv', jx - (mu - 0.5) * size, jy - (0.5 - mv) * size, z - 0.005, size, size, cctv.mount.uv, grime)
    const w = size * side,
      c = Math.cos(tilt),
      s = Math.sin(tilt)
    // A point of the head's cell, as an offset from its center once flipped and tilted.
    const offset = ([u, v]: number[]) => {
      const a = (u - 0.5) * w,
        b = (0.5 - v) * size
      return [a * c - b * s, a * s + b * c]
    }
    const [ox, oy] = offset(view.joint)
    const cx = jx - ox,
      cy = jy - oy
    g.sprite('cctv', cx, cy, z, w, size, view.uv, grime, 1, tilt)
    if (print !== undefined || (!this.reduced && this.clock % 2 < 1.6)) {
      const [lx, ly] = offset(view.led)
      g.blend(true)
      if (print !== undefined) {
        const color = hue(run.circuit)
        g.sprite('glow', cx + lx, cy + ly, z + 0.01, 0.31, 0.26, undefined, color, 0.82)
        g.sprite('spark', cx + lx, cy + ly, z + 0.01, 0.48, 0.05, undefined, color, 1)
      } else g.sprite('glow', cx + lx, cy + ly, z + 0.01, 0.09, 0.085, undefined, red, 0.85)
      g.blend(false)
    }
  }
  // The flash throws every man it catches onto the back wall as a hard shadow, cast away from the bulb.
  private silhouettes(run: Run) {
    const s = this.shutter
    if (!s || s.age > 0.95) return
    const fade = (1 - s.age / 0.95) ** 1.3
    for (const f of run.foes) {
      const frame = f.hp > 0 && Math.abs(f.x - s.x) < 5.2 && pose(f, this.g, false)
      if (!frame) continue
      const { name, uv } = frame
      const size = stature(f) * cellScale(name) * 1.22
      this.g.sprite(name, f.x + (f.x - s.x) * 0.38, size / 2, -1.46, size * f.dir, size, uv, black, 0.78 * fade)
    }
  }
  // The bulb's burst and streak, and the stars in the eyes of the men it blinded.
  private bulb(run: Run) {
    const g = this.g,
      s = this.shutter
    if (!s) return
    g.blend(true)
    if (s.age < 0.35) {
      const t = s.age / 0.35,
        a = (1 - t) ** 2
      g.sprite('glow', s.x, s.y, s.z + 0.1, 3.2 * (0.6 + t), 2.4, undefined, bulb, 0.6 * a)
      g.sprite('impact', s.x, s.y, s.z + 0.1, 1.1 + t * 0.8, 1.1 + t * 0.8, undefined, undefined, a, t * 0.6)
      g.sprite('spark', s.x, s.y, s.z + 0.1, 9 * (0.5 + t), 0.06, undefined, bulb, 0.8 * a)
    }
    for (const f of run.foes) {
      if (f.move !== 'stagger' || !f.hp) continue
      const top = stature(f) * 0.9
      for (let j = 0; j < 3; j++) {
        const turn = this.clock * 5 + j * 2.1
        g.sprite('impact', f.x + Math.cos(turn) * 0.26, top + Math.sin(turn) * 0.05, f.z + Math.sin(turn) * 0.12, 0.15, 0.15, undefined, bulb, 0.8 * clamp(f.length - f.time), turn)
      }
    }
    g.blend(false)
  }
  // A weapon spinning through the air, and the pieces of broken ones.
  private thrown(run: Run, dt: number) {
    const g = this.g,
      w = run.flying
    if (w) {
      const { uv, size } = armCells[w.kind]
      g.sprite('arms', w.x, w.y, w.z, size, size, uv, undefined, 1, -w.dir * w.age * 24)
    }
    for (let i = this.debris.length - 1; i >= 0; i--) {
      const d = this.debris[i]
      d.age += dt
      d.vy -= 14 * dt
      d.x += d.vx * dt
      d.y += d.vy * dt
      d.rot += d.spin * dt
      if (d.y < 0.07) {
        d.y = 0.07
        d.vy = Math.abs(d.vy) * 0.3
        d.vx *= 0.5
        d.spin *= 0.4
      }
      const alpha = 1 - smooth((d.age - 1.1) / 0.5)
      if (alpha <= 0) this.debris.splice(i, 1)
      else g.sprite('arms', d.x, d.y, d.z, d.size, d.size, d.uv, undefined, alpha, d.rot)
    }
  }
  private pickup(run: Run, { x, item }: NonNullable<Run['drop']>) {
    const g = this.g,
      z = dropZ,
      near = run.near
    const { size, base, uv } = drops[item]
    const bob = this.reduced ? 0 : 0.026 * Math.sin(run.elapsed * 4)
    const r = near ? 0.43 : 0.39
    const strength = near ? 1 : 0.58
    g.quad(
      'glow',
      [x - 0.6, 0.004, z - 0.32],
      [x + 0.6, 0.004, z - 0.32],
      [x - 0.6, 0.004, z + 0.36],
      undefined,
      black,
      0.98,
    )
    g.mirror(0.4)
    g.sprite('drops', x, -size / 2 - base, z, size, -size, uv, undefined, 0.84)
    g.mirror(0)
    g.blend(true)
    g.sprite('glow', x, 0.17, z, 1.36, 1.03, undefined, jade, 0.48 * strength)
    g.sprite('glow', x, 0.01, z, 1.31, 0.145, undefined, jade, 0.66 * strength)
    g.blend(false)
    g.quad(
      'telegraphs',
      [x - r, 0.008, z - r * 0.79],
      [x + r, 0.008, z - r * 0.79],
      [x - r, 0.008, z + r * 0.79],
      marks.halo,
      jade,
      strength,
    )
    g.plane('drops', x, base, z, size, size, uv)
    const h = near ? 0.32 : 0.265
    g.sprite(
      'telegraphs',
      x,
      size + base + (near ? 0.16 : 0.21) + bob,
      z,
      h,
      h,
      run.freePocket < 0 ? swap : take,
      undefined,
      near ? 1 : 0.86,
    )
  }
  private collect(run: Run, { x, item, age }: NonNullable<Run['collected']>) {
    const g = this.g
    const { size, base, uv } = drops[item]
    const t = age / 0.27
    const start = base + size / 2
    const target = this.pocket
    // The replay camera has no HUD. Draw into the jacket in world space instead.
    const end = target ? g.hudPoint(target.x, target.y, dropZ) : { x: run.hero.x, y: 0.94, z: run.hero.z }
    const arc = (v: number) => start + (end.y - start) * v + v * (1 - v) * 1.45
    const u = smooth(t)
    const cx = x + (end.x - x) * u,
      cy = arc(u),
      cz = dropZ + (end.z - dropZ) * u
    const w = size * (1 - u * 0.86)
    g.sprite('drops', cx, cy, cz, w, w, uv, undefined, 1 - smooth(t * 2), t * 0.55, t * 0.8)
    g.blend(true)
    for (let j = 1; j <= 7; j++) {
      const v = smooth(t - j * 0.022)
      const tailX = x + (end.x - x) * v,
        tailY = arc(v)
      const dx = cx - tailX,
        dy = cy - tailY
      g.sprite(
        'spark',
        cx - dx / 2,
        cy - dy / 2,
        cz,
        Math.hypot(dx, dy),
        0.018 + j * 0.009,
        undefined,
        jade,
        0.39 * (1 - j / 9),
        Math.atan2(dy, dx),
      )
    }
    g.sprite('glow', cx, cy, cz, 0.84, 0.59, undefined, jade, 0.9 * (1 - t * t))
    g.sprite('spark', cx, cy, cz, 0.22, 0.125, undefined, undefined, 1 - t * t)
    g.blend(false)
  }
  private sway(x: number) {
    return (
      Math.sin(this.clock * 5.8 + ((x + circuitLength) % circuitLength)) *
      (0.04 + this.swing * 0.72 * clamp(1 - Math.abs(this.origin - x) / 9))
    )
  }
  private poses(run: Run, t: number) {
    const g = this.g
    const list = [...run.foes, run.hero].sort((a, b) => t * (a.z - b.z) + (1 - t) * (b.x - a.x))
    return list.flatMap((f) => {
      const hero = f === run.hero
      const tired = hero && run.condition >= 2
      const arm = hero ? (run.armed?.kind ?? run.wielded) : undefined
      const frame = pose(f, g, tired, run.rest, run.condition, arm, !!run.armed)
      if (!frame) return []
      const { name, uv: body } = frame
      const doorway = f.entry && entrances[f.entry]
      // Shutters need headroom before the first step. Keep the reveal and
      // the walk out of the recess on the same clock as the moving panel.
      const start = doorway ? doorway.lead + doorway.duration * (doorway.motion === 'shutter' ? 0.73 : 0.55) : 0
      const entry = doorway ? 1 - smooth((f.time - start) / (f.length - start)) : 0
      const retreat =
        f.wallTime > 0 ? 0.74 * (1 - f.wallTime / 0.18) : f.slammed ? 0.74 * clamp(f.launch / 0.2) : 0
      const depth = f.z + entry * (-1.78 - f.z) - retreat
      const alpha = doorway ? smooth((f.time - start) / 0.075) : 1
      const rig = stance(f, this.clock, tired)
      const baseSize = stature(f) * cellScale(name)
      const size = doorway ? baseSize - entry * Math.max(0, baseSize - doorway.height * 0.96) : baseSize
      const breathing =
        f.move === 'idle' && !f.walking
          ? (tired ? 0.044 : 0.021) * Math.cos(this.clock * (tired ? 6.9 : 4.9) + f.x)
          : 0
      const low = f.move === 'wind' ? -0.08 * Math.sin(Math.PI * f.time / f.length) : 0
      const h = size + breathing + low
      const jump = f.move === 'knee' || f.move === 'chase'
      const tremor = !this.reduced && hero && run.condition === 4 && !f.walking && f.move === 'idle'
        ? 0.009 * Math.sin(this.clock * 37) : 0
      const x = f.x + extension(f) * f.dir + tremor
      const y = doorway
        ? entry * doorway.base
        : jump
          ? (f.move === 'chase' ? 0.27 : 0.48) * Math.sin((Math.PI * f.time) / f.length)
          : f.launch
            ? Math.sin(clamp(f.launch / f.launchDuration) * Math.PI) * 0.41
            : 0
      const ink: Ink = hero
        ? run.condition === 1
          ? [1.04, 0.94, 0.92]
          : run.condition >= 3
            ? [1.03, 0.93, 0.89]
            : [1.1, 1.04, 1]
        : run.imminent(f)
          ? f.threat === 'break'
            ? [1.43, 0.65, 1.72]
            : f.threat === 'snare'
              ? [1.51, 1.19, 0.54]
              : [1.55, 0.71, 0.58]
          : f.boss?.name === 'The Double'
            ? hue(run.circuit)
            : f.boss
              ? [1.18, 1.08, 0.93]
              : [0.94 - entry * 0.7, 1 - entry * 0.7, 1.04 - entry * 0.7]
      const rot = f.launch && f.time < 0.17 ? f.dir * f.time * 2.35 : 0

      return [{ f, depth, x, y, h, hero, size, body, ink, alpha, rot, rig, name, entry }]
    })
  }
  private lane(f: Fighter, hot: boolean, primary: boolean) {
    const g = this.g,
      c = tell(f, hot)
    const { x, z, width, laneEnd } = f
    const t = clamp(f.time / f.length)
    const dx = (laneEnd - x) * t
    const light = (0.58 + 0.35 * t * t + (hot ? 0.16 : 0)) * (primary ? 1 : 0.49)
    // The painted lane runs out from the attacker as his windup builds.
    const reach = 0.3 + 0.7 * Math.sqrt(t)
    const end = x + (laneEnd - x) * reach
    const [motif, band] = fx.lanes[f.threat as 'drive' | 'break' | 'snare']
    g.blend(true)
    for (const [[u, v, w, h], span, alpha] of [
      [fx.edges, 1, 0.85],
      [motif, band, 1],
    ] as const)
      g.quad('fx', [x, 0.006, z - width * span], [end, 0.006, z - width * span], [x, 0.006, z + width * span], [u, v, w * reach, h], c, light * alpha)
    for (const edge of [z - width * 0.9, z + width * 0.9]) {
      g.sprite('telegraphs', x + dx, 0.025, edge, 0.43, 0.105, marks.glow, c, light * 0.7)
      g.sprite('telegraphs', x + dx, 0.025, edge, 0.32, 0.018, marks.spark, [1, 0.97, 0.87], light)
      g.sprite('telegraphs', x + dx, 0.024, edge, 0.065, 0.052, marks.spark, c, light)
      g.sprite('telegraphs', x + dx * 0.5, 0.016, edge, Math.abs(dx), 0.09, marks.glow, c, 0.23 * light)
      g.sprite('telegraphs', laneEnd, 0.027, edge, 0.12, 0.03, marks.spark, c, light, -f.dir * 0.35)
    }
    g.blend(false)
  }
  private signal(run: Run, f: Fighter, hot: boolean, alpha: number) {
    const g = this.g,
      c = tell(f, hot)
    const icon = f.threat === 'break' ? slip : f.threat === 'snare' ? escape : hot ? parry : windup
    // Keep the mark close to the crouching attacker, but clear other heads in a crowd.
    // Just above the crown, which sits at 88% of the cell.
    let y = stature(f) * 0.88
    for (const other of run.foes) {
      if (other === f || !other.hp) continue
      const overlap = smooth((0.93 - Math.abs(other.x - f.x)) / 0.55)
      y = Math.max(y, 1.87 + overlap * (stature(other) * 0.88 - 1.5))
    }
    const size = (hot ? 0.5 : 0.45) * (1 - (0.1 * f.time) / f.length)
    // Point through the attacker, in the player's slip direction.
    const width = icon === slip ? size * (Math.sign(f.x - run.hero.x) || -f.dir) : size * (hot ? 1.3 : 1)
    const { x, z } = g.framePoint(f.x, f.z, Math.abs(width) * 0.5 + 0.09)
    g.blend(true)
    g.sprite('glow', x, y, z, 1.1, 0.73, undefined, c, (hot ? 0.62 : 0.32) * alpha)
    if (hot) g.sprite('spark', x, y, z, 1.24, 0.052, undefined, c, 0.94 * alpha)
    g.blend(false)
    g.sprite('telegraphs', x, y, z, width, size, icon, undefined, alpha)
  }
  private meter(x: number, y: number, z: number, w: number, h: number, c: Ink, alpha: number) {
    this.g.quad('white', [x, y, z], [x + w, y, z], [x - h * 0.42, y - h, z], undefined, c, alpha)
  }
  private fighters(run: Run, t: number, actors: ReturnType<Scene['poses']>) {
    const g = this.g
    for (const { f, depth, alpha } of actors) {
      g.quad(
        'glow',
        [f.x - 1, 0.001, depth - 0.47],
        [f.x + 1, 0.001, depth - 0.47],
        [f.x - 1, 0.001, depth + 0.47],
        undefined,
        black,
        0.96 * alpha,
      )
    }
    g.mirror(0.4)
    for (const { f, depth, x, y, h, size, body, ink, alpha, rot, rig, name } of actors) {
      g.sprite(name, x, -y - h / 2, depth, size * f.dir, -h, body, ink, alpha * 0.85, -rot, 0, rig, f.variant)
    }
    g.mirror(0)
    const next = t === 1 ? run.incoming : undefined
    if (t === 1) {
      for (const f of run.foes) if (f !== next && f.hp && f.committed) this.lane(f, run.imminent(f), false)
      if (next?.committed) this.lane(next, run.imminent(next), true)
    }
    for (const { f, depth, x, y, h, hero, size, body, ink, alpha, rot, rig, name } of actors) {
      if (hero && !this.reduced) {
        const trail = this.trail
        while (trail.length && this.clock - trail[0].time > 0.125) trail.shift()
        if (
          f.move === 'chase' &&
          f.time < 0.24 &&
          (!trail.length || Math.abs(x - trail[trail.length - 1].x) > 0.19)
        ) {
          trail.push({ x, y: y + h / 2, z: f.z, w: size * f.dir, h, body, name, time: this.clock })
        }
        for (const a of trail) {
          const fade = 1 - (this.clock - a.time) * 8
          g.sprite(a.name, a.x, a.y, a.z, a.w, a.h, a.body, [1.34, 0.46, 0.14], 0.35 * fade)
        }
        if (trail.length) {
          const origin = trail[0],
            dx = x - origin.x
          g.blend(true)
          for (let j = 0; j < 13; j++) {
            const v = hash(j * 83 + 1)
            const stretch = 0.52 + (v % 27) * 0.024
            g.sprite(
              'spark',
              x - dx * stretch * 0.6,
              0.23 + (v % 147) * 0.01,
              f.z,
              dx * stretch,
              0.009 + (v % 4) * 0.004,
              undefined,
              j % 3 === 0 ? gold : red,
              0.6,
            )
          }
          g.blend(false)
        }
      }
      if (hero && !this.reduced && ((f.move === 'dash' && !f.stumbled) || run.rush || run.surge > 0)) {
        for (let j = 3; j > 0; j--)
          g.sprite(
            name,
            x - f.dir * j * 0.28,
            y + h / 2,
            f.z,
            size * f.dir,
            h,
            body,
            run.surge > 0 ? mint : red,
            (f.walking || f.move !== 'idle' ? 0.41 : 0.23) - j * 0.065,
          )
      }
      if (!hero && run.zone === 7 && f.move === 'wind' && !run.imminent(f)) {
        g.sprite(
          name,
          2 * run.hero.x - f.x,
          y + h / 2,
          depth,
          -size * f.dir,
          h,
          body,
          violet,
          0.37,
          rot,
          0,
          rig,
        )
      }
      g.sprite(
        name,
        x,
        y + h / 2,
        depth,
        size * f.dir,
        h,
        body,
        ink,
        alpha,
        rot,
        f.boss?.name === 'The Double' && !f.flash ? -2 : f.flash * (this.reduced ? 1 : 3.4),
        rig,
        f.variant,
      )
      if (hero && (f.move === 'kick' || f.move === 'lift' || f.move === 'cross')) {
        const p = f.time / f.length
        if (p > 0.2 && p < 0.68) {
          const up = f.move === 'lift'
          const v = clamp(1.6 - 2.4 * p)
          g.blend(true)
          g.sprite(
            'sweep',
            x + 0.22 * f.dir,
            up ? 1.42 : 1.27,
            f.z,
            1.95 * f.dir,
            up ? -1.8 : 0.64,
            undefined,
            run.wraps ? gold : red,
            v * 0.79,
            (up ? p : -0.24) * f.dir,
          )
          g.blend(false)
        }
      }
      if (hero && (run.wraps || run.wind > 0)) {
        g.blend(true)
        g.sprite('glow', x + f.dir * 0.22, y + 1.35, f.z, 0.87, 0.65, undefined, gold, 0.47)
        g.blend(false)
      }
    }
    if (t < 1) return
    if (run.escapeReady) {
      g.blend(true)
      g.sprite('spark', run.hero.x, 2.12, run.hero.z, 1.5, 0.25, undefined, mint)
      g.sprite('spark', run.hero.x, 2.12, run.hero.z, 0.14, 0.65, undefined, mint)
      g.blend(false)
    }
    if (run.breath < 1 && run.hero.hp) {
      const { x, z } = run.hero
      this.meter(x - 0.27, 0.075, z + 0.12, 0.54, 0.03, black, 0.6)
      this.meter(x - 0.27, 0.075, z + 0.12, 0.54 * run.breath, 0.03, azure, 1)
    }
    const eligible = run.grabbable
    for (const f of run.foes) {
      if (!f.hp || f.move === 'wind') continue
      const y = f.role === 'tank' ? 2.37 : 2.16
      if (f.move === 'stagger' || f === eligible) {
        for (let j = 0; j < 3; j++) {
          const a = (this.reduced ? 0 : this.clock * 5) + 2.094 * j
          g.sprite(
            'spark',
            f.x + 0.23 * Math.cos(a),
            f.move === 'stagger' ? 1.55 + 0.08 * Math.sin(a) : y + 0.12 + 0.08 * Math.sin(a),
            f.z,
            0.11,
            0.11,
            undefined,
            gold,
            1,
            a,
          )
        }
      }
      const health = !f.boss && f.hp < f.max && f !== eligible && f.move !== 'stagger' && !f.launch
      const strain = f.strain >= f.limit * 0.76
      if (!health && !strain) continue
      const width = f.role === 'wolf' ? 1.08 : 0.64
      const left = f.x - width * 0.5
      const opacity = next && Math.abs(next.x - f.x) < 0.82 ? 0.35 : 0.85
      if (health) {
        this.meter(left - 0.018, y + 0.012, f.z, width + 0.036, 0.067, black, opacity)
        this.meter(left, y, f.z, (width * f.hp) / f.max, 0.041, f.role === 'wolf' ? gold : red, opacity)
      }
      if (strain)
        this.meter(left - 0.027, y - 0.056, f.z, width * clamp(f.strain / f.limit), 0.024, gold, opacity)
    }
    for (const f of run.foes) {
      if (f.hp && f.move === 'wind' && f !== next) this.signal(run, f, run.imminent(f), 0.74)
    }
    if (next) this.signal(run, next, run.imminent(next), 1)
  }
  render(run: Run, progress: number, dt: number, dolly = 0, bass?: number) {
    this.clock += dt
    this.swing *= Math.exp(-dt * 1.2)
    this.push *= Math.exp(-dt * 13)

    this.kick *= Math.exp(-dt * 12)
    const g = this.g
    const t = smooth(progress)
    const arc = this.reduced ? 0 : dolly * 0.145
    const angle = (t * Math.PI) / 2 + arc
    const x = run.camera * t - Math.cos(angle) * (3.36 + 1.9 * t)
    const z = -0.66 * (1 - t) + Math.sin(angle) * 5.36
    const rush = run.rush > 0
    const fx = this.reduced ? 0 : 1
    const shutter = this.shutter
    if (shutter && (shutter.age += dt) > 1.6) this.shutter = undefined
    // The bulb whites out a frame or two, then the corridor's own light is back within a quarter second.
    const light = shutter ? 1.6 * Math.exp(-shutter.age * 14) * fx : 0
    const chase = run.hero.move === 'chase' ? Math.sin((Math.PI * run.hero.time) / run.hero.length) : 0
    g.begin(
      x - this.push * fx,
      z,
      angle,
      1.1 * run.zoom + (this.kick * 0.63 + chase * 0.08) * fx + (rush ? 0.035 : 0),
      run.shake * 0.016 * fx,
      rush ? [1.55, 0.69, 0.52] : run.surge > 0 ? [0.78, 1.2, 1.38] : [1 + light, 1 + light, 1 + light],
    )
    const zone = zoneAt(run.hero.x)
    const lightColor = district(run.hero.x).light
    const beat = zone === 2 ? (bass ?? Math.pow(1 - run.beat, 4)) * 1.9 : (bass ?? 0) * 0.27
    const heat = zone === 6 ? 1 + Math.sin(this.clock * 14) * 0.33 : 0
    const left = Math.floor(run.camera / shopWidth - 0.44)
    const base = (left + 0.44) * shopWidth
    const fraction = (run.camera - base) / shopWidth
    this.tubeX = base + smooth((fraction - 0.16) / 0.68) * shopWidth
    for (let i = 0; i < 2; i++) {
      const anchor = base + i * shopWidth
      const weight = smooth((i ? fraction : 1 - fraction) * 3)
      g.light(
        i,
        district(bayIndex(left + i) === lastBay ? 0 : anchor).light,
        anchor + Math.sin(this.sway(anchor)) * 0.59,
        3.24,
        -0.85,
        weight * (1.58 + heat + beat * fx) * this.lamp(run, left + i),
      )
    }
    const impact = this.flash
    const flash = impact ? clamp(1 - impact.age / 0.22) : 0
    const warning = zone === 1 && run.foes.find((f) => f.move === 'enter' || f.move === 'wind')
    if (shutter && shutter.age < 0.3) g.light(2, bulb, shutter.x, shutter.y, shutter.z, 3.6 * (1 - shutter.age / 0.3) ** 2)
    else if (warning) g.light(2, red, warning.x, 2.6, -0.78, 1.6)
    else if (run.projection && !flash && !rush && !run.field)
      g.light(
        2,
        hue(run.projection.cut.role === 'hero' ? 0 : run.circuit),
        run.projection.x,
        1.8,
        -0.45,
        Math.sin((run.projection.age / 2.4) * Math.PI) * 1.85,
      )
    else if (run.field && run.field.age >= 0 && !flash)
      g.light(2, run.field.fire ? [1, 0.26, 0.04] : mint, run.field.x, 0.42, -0.4, 2.2)
    else
      g.light(
        2,
        rush ? gold : (impact?.ink ?? mint),
        impact?.x ?? x,
        impact?.y ?? 1.4,
        -0.4,
        fx * (rush ? 2.8 : flash * 2.5),
      )
    let near: Opening | undefined
    for (const d of run.street.openings)
      if (d.age >= 0 && (!near || Math.abs(d.x - x) < Math.abs(near.x - x))) near = d
    g.light(
      3,
      near ? this.doorLight(near) : black,
      near?.x ?? 0,
      1.28,
      -1.15,
      near ? smooth(near.age * 3) * 1.1 : 0,
    )
    g.lighting(this.panel > 0 ? fx : 0)
    const actors = this.poses(run, t)
    this.hall(run, t, z, actors, dt)
    this.aftermath.draw(g, dt, run.camera)
    this.gore.stains(g, dt, run.camera)
    if (this.panel > 0 && fx) {
      g.sprite('white', x, 1.42, 1, 18, 7, undefined, black, 0.79)
      g.sprite('impact', run.hero.x, 1.3, 0, 11, 6, undefined, undefined, 0.48)
    }
    this.floor(run)
    this.armory(run)
    this.silhouettes(run)
    this.fighters(run, t, actors)
    this.thrown(run, dt)
    this.bulb(run)
    this.gore.air(g, dt)
    this.blackout(run, dt)
    if (run.drop && !run.duel) this.pickup(run, run.drop)
    if (!this.reduced && run.collected && run.collected.age < 0.32) this.collect(run, run.collected)
    this.particles(dt)
    if (zone === 2 || (zone >= 5 && run.hero.x % circuitLength < circuitLength - 7)) {
      g.blend(true)
      for (let i = 0; i < 10; i++) {
        const drift = Math.sin(i + this.clock * 0.8)
        const cx = run.camera - 5 + i + drift * 0.43
        if (zoneAt(cx) !== zone) continue
        const v = (this.clock * 0.47 + i * 0.38) % 1
        const cloud = zone === 5
        const h = cloud ? v * 3.2 : zone === 2 ? 2.8 : heat * (1.3 + drift)
        g.sprite(
          'glow',
          cx,
          cloud ? v * 2 : zone === 2 ? 2 : 0.13,
          -0.65,
          cloud ? 2.5 : 1.36,
          h,
          undefined,
          lightColor,
          cloud ? 0.16 * (1 - v) : 0.23,
          zone === 2 ? drift * 0.61 : 0,
        )
      }
      g.blend(false)
    }
    if (t > 0.8) {
      const start = Math.floor(run.camera / 5)
      for (let i = start - 2; i <= start + 2; i++) {
        const x = i * 5
        g.plane('cables', x, 2.33, 2.08, 5.05, 0.93 + (hash(i) % 6) * 0.07, undefined, black)
      }
      g.blend(true)
      for (let i = 0; i < 62; i++) {
        const s = hash(i + 1)
        const x = run.camera + (((s % 1000) * 0.016 + this.clock * 0.14 - run.camera * 0.55 + 160000) % 16) - 8
        const y = ((s % 80) * 0.05 + this.clock * (0.1 + (s % 10) * 0.016)) % 4
        g.sprite(
          'spark',
          x,
          y,
          1,
          0.015 + (s % 5) * 0.004,
          0.01,
          undefined,
          zone >= 5 ? lightColor : s % 3 ? mint : gold,
          0.5,
          0.5,
        )
      }
      g.blend(false)
    }
    // A blow pulls the frame toward its point of contact; the district light tints the shadows.
    const blow = clamp(this.kick / 0.056) ** 2 * fx
    const focus = this.flash ?? { x: run.hero.x, y: 1.2, z: run.hero.z }
    const mean = (lightColor[0] + lightColor[1] + lightColor[2]) / 3
    g.present({
      bloom: (zone === 2 ? 0.8 : zone === 6 ? 0.72 : 0.55) + (rush ? 0.25 : 0),
      blur: blow * 0.4 + (rush ? 0.2 * fx : 0),
      split: blow * 0.5 + (run.hero.flash > 0 ? 0.4 * fx : 0),
      focus: [focus.x, focus.y, focus.z],
      grain: 0.05,
      shadow: [lightColor[0] * 0.024, lightColor[1] * 0.024, lightColor[2] * 0.024],
      gain: [1 + (lightColor[0] - mean) * 0.06, 1 + (lightColor[1] - mean) * 0.06, 1 + (lightColor[2] - mean) * 0.06],
      dark: this.dim,
    })
    this.panel = Math.max(0, this.panel - dt)
  }
  private blackout(run: Run, dt: number) {
    const g = this.g
    const target = run.dark ? 1 : this.dim > 0.3 && Math.sin(this.clock * 61) > 0.2 ? 0.75 : 0
    this.dim += (target - this.dim) * Math.min(1, dt * (run.dark ? 9 : 5))
    if (this.dim < 0.02) return
    // His blades catch what light is left: brightest at the tell, rising through the windup.
    g.blend(true)
    for (const f of run.foes) {
      if (f.boss?.name !== 'The Baksu' || !f.hp) continue
      const p = f.move === 'wind' ? f.time / f.length : f.move === 'strike' ? 1 : 0.15
      const glint = (run.imminent(f) ? 9 : 2 + 4 * p) * this.dim
      const s = stature(f)
      for (const [dx, y, size] of [[0.36, 0.5, 0.42], [0.58, 0.4, 0.3]] as const)
        g.sprite('glow', f.x + f.dir * dx * s * 0.5, y * s, f.z + 0.05, size, size, undefined, [glint, glint * 0.82, glint * 0.6])
      g.sprite('spark', f.x + f.dir * 0.2 * s, 0.54 * s, f.z + 0.05, 0.5, 0.09, undefined, [glint, glint, glint * 0.9], 1, this.clock * 3)
    }
    g.blend(false)
  }
}
