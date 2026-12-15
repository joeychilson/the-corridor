import type { Arm, Fighter } from './fight'
import type { Boss } from './director'
import { casts, castFrames, type Cast, type Graphics, type Ink, type Region } from './graphics'

const castFor: Record<Exclude<Fighter['role'], 'hero'>, Cast> = {
  suit: 'jopok',
  rush: 'yangachi',
  tank: 'riot',
  grab: 'ssireum',
  counter: 'hapkido',
  wolf: 'knife',
}
// Sheet, world height of the square cell (every figure fills 87% of it) and idle breath rate.
const bosses: Record<Exclude<Boss['name'], 'The Double'>, { sheet: Cast; stature: number; breath: number }> = {
  'The Collector': { sheet: 'collector', stature: 2.2, breath: 7.1 },
  'The Butcher': { sheet: 'butcher', stature: 2.5, breath: 2.8 },
  'The Baksu': { sheet: 'baksu', stature: 2.3, breath: 4.8 },
  'The Warden': { sheet: 'warden', stature: 2.26, breath: 1.6 },
}
// The Double wears the hero's own sheet, which stays resident.
const look = (boss?: Boss) => (boss && boss.name !== 'The Double' ? bosses[boss.name] : undefined)
function sheetOf(role: Fighter['role'], boss?: Boss, inmate = false): Cast | undefined {
  if (role === 'hero' || boss?.name === 'The Double') return
  return inmate ? 'inmate' : (look(boss)?.sheet ?? castFor[role])
}
// One bit per generated sheet, so the stream can compare wanted sets without allocating.
export function castBit(role: Fighter['role'], boss?: Boss, inmate = false) {
  const sheet = sheetOf(role, boss, inmate)
  return sheet ? 1 << casts.indexOf(sheet) : 0
}

export const heldSheet = (name: string, worn: boolean) => (worn ? `${name}-worn` : name) as Cast
export function heldBits(name: string, worn: boolean) {
  const i = casts.indexOf(heldSheet(name, worn))
  return i < 0 ? 0 : 1 << i
}
const regions = new Map<Cast, Record<string, Region>>()
function frames(sheet: Cast) {
  let found = regions.get(sheet)
  if (!found) regions.set(sheet, (found = castFrames(sheet)))
  return found
}
function packed(g: Graphics, sheet: Cast, clip: string) {
  if (g.has(sheet)) return { name: sheet, uv: frames(sheet)[clip] }
}
// Wait for the correct art, but a failed CDN must never strand the fight or hide an attacker.
export function drawable(f: Fighter, g: Graphics) {
  const sheet = sheetOf(f.role, f.boss, f.inmate)
  return !sheet || g.has(sheet) || g.unavailable(sheet)
}
const walkArmed = ['hold/walk1', 'hold/walk2', 'hold/walk3', 'hold/walk4']
function armedClip(f: Fighter, p: number, held: boolean) {
  if (!held) return f.move === 'swing' || f.move === 'hurl' ? 'swing/throw' : undefined
  switch (f.move) {
    case 'swing': {
      // The second swing of a string starts from the first one's follow-through.
      const contact = f.time >= f.contact
      if (f.second) return !contact ? 'swing/follow' : p < 0.72 ? 'swing/back' : 'hold/guard'
      return !contact ? 'swing/wind' : p < 0.68 ? 'swing/hit' : 'swing/follow'
    }
    case 'hurl':
      return f.time < f.contact ? 'swing/wind' : 'swing/throw'
    case 'dash':
      return 'hold/dash'
    case 'guard':
      return 'hold/block'
    case 'hurt':
      return 'hold/hurt'
    case 'idle':
      return f.walking ? walkArmed[Math.floor(f.travel / 0.3) % 4] : 'hold/guard'
  }
}

const heights = { hero: 2.13, suit: 2.13, grab: 2.38, tank: 2.26, wolf: 2.17, rush: 2.04, counter: 2.13 }
const builds = [1, 1.034, 0.967, 1.014]
export function stature(f: Fighter) {
  return look(f.boss)?.stature ?? builds[f.variant] * heights[f.role]
}
// Load, last-instant tell, contact, follow-through, recovery.
const attacks = {
  strike: ['strike/wind', 'strike/tell', 'strike/hit', 'strike/recoil', 'strike/recoil'],
  drive: ['drive/crouch', 'drive/tell', 'drive/lunge', 'drive/reach', 'drive/recover'],
  break: ['break/raise', 'break/tell', 'break/smash', 'break/low', 'break/recover'],
  snare: ['snare/lean', 'snare/tell', 'snare/grab', 'snare/hold', 'snare/throw'],
} as const
const walk = ['walk/walk1', 'walk/walk2', 'walk/walk3', 'walk/walk4', 'walk/walk5', 'walk/walk6']

function clip(f: Fighter, p: number) {
  const [load, tell, hit, follow, recover] = attacks[f.threat]
  switch (f.move) {
    case 'arrive':
      return f.enraged ? (p < 0.5 ? 'idle/taunt' : 'idle/guard') : p < 0.45 ? 'idle/brace' : 'idle/guard'
    case 'backoff':
      return walk[5 - (Math.floor(p * 6) % 6)]
    case 'held':
      return 'fall/held'
    case 'stagger':
      return p < 0.45 ? 'hurt/reel' : 'hurt/daze'
    case 'hold':
      return 'snare/hold'
    case 'wind':
      return p > 0.7 ? tell : load
    case 'weave':
      return 'hurt/weave'
    case 'strike':
      return p > 0.68 ? follow : f.second && f.threat === 'strike' ? 'strike/second' : hit
    case 'recover':
      return p < 0.5 ? recover : 'idle/guard'
    case 'hurt':
      if (f.launch) return f.time < 0.14 ? 'fall/launch' : 'fall/air'
      if (f.slammed) return p < 0.36 ? 'fall/impact' : 'fall/down'
      return p < 0.37 ? (f.bodyHit ? 'hurt/gut' : 'hurt/head') : p < 0.72 ? 'hurt/reel' : 'hurt/daze'
    case 'down':
      return f.time < 0.14 ? 'fall/launch' : f.time < 0.29 ? 'fall/air' : f.time < 0.41 ? 'fall/impact' : 'fall/down'
    case 'enter':
      return p < 0.76 ? walk[0] : walk[3]
    default:
      if (f.walking) return walk[Math.floor(f.travel / 0.22) % 6]
      if (!f.boss && f.hp < f.max * 0.32 && f.time % 2 > 0.96) return 'idle/hunch'
      if (f.time > 0.45 && (f.time + f.order * 0.15) % 2.3 < 0.4) return 'idle/glance'
      return 'idle/guard'
  }
}

// The hero's strikes: load, snap, contact, recoil. Contact stays on its cel for the whole hit stop.
const strikes = {
  jab: ['wind', 'snap', 'hit', 'back'],
  cross: ['wind', 'snap', 'hit', 'back'],
  kick: ['chamber', 'snap', 'hit', 'back'],
  knee: ['crouch', 'leap', 'hit', 'land'],
  smash: ['step', 'raise', 'hit', 'low'],
  lift: ['dip', 'rise', 'hit', 'back'],
} as const
const stride = ['walk/walk1', 'walk/walk2', 'walk/walk3', 'walk/walk4', 'walk/walk5', 'walk/walk6']
const striding = (f: Fighter) => stride[Math.floor(f.travel / 0.33) % 6]
function heroClip(f: Fighter, p: number, angle: number, rest: number, condition: number) {
  // The intro swings the camera in from behind him.
  if (angle < 1.14) return angle < 0.55 ? 'turn/back' : 'turn/away'
  switch (f.move) {
    case 'jab':
    case 'cross':
    case 'kick':
    case 'knee':
    case 'smash':
    case 'lift': {
      const contact = f.contact
      return `${f.move}/${strikes[f.move][f.time < contact * 0.52 ? 0 : f.time < contact ? 1 : p < 0.64 ? 2 : 3]}`
    }
    case 'chase':
      return p < 0.13
        ? 'walk/dash'
        : p < 0.31
          ? 'knee/leap'
          : f.time < f.contact
            ? 'cross/wind'
            : p < 0.62
              ? 'cross/hit'
              : p < 0.77
                ? 'cross/back'
                : 'idle/block'
    case 'rear':
      return p < 0.18 ? 'kick/turn' : p < 0.67 ? 'kick/spin' : 'idle/guard'
    case 'guard':
      return 'idle/block'
    case 'dash':
      return f.stumbled ? 'idle/winded' : 'walk/dash'
    case 'caught':
      return 'hurt/caught'
    case 'hurt':
      return p > 0.78 ? 'idle/sway' : f.bodyHit ? 'hurt/gut' : 'hurt/head'
    case 'down':
      return f.time < 0.17 ? 'hurt/head' : f.time < 0.46 ? 'hurt/kneel' : 'hurt/down'
    case 'rise':
      return p < 0.53 ? 'hurt/kneel' : p < 0.82 ? 'idle/winded' : 'idle/sway'
    case 'miss':
      return p < 0.68 ? 'grapple/reach' : 'idle/guard'
    case 'clinch':
      return f.time < 0.12 ? 'grapple/reach' : 'grapple/clinch'
    case 'brace':
      return p < 0.21 ? 'grapple/set' : 'grapple/shove'
    case 'toss':
      return p < 0.25 ? 'grapple/set' : 'grapple/toss'
    case 'idle':
      if (f.walking) break
      // Between waves he catches his breath; badly hurt, he sags.
      if (rest > 0.23 && rest < 1.48)
        return condition >= 3 ? 'idle/winded' : Math.floor(f.travel) % 2 ? 'idle/rest' : 'idle/wipe'
      if (condition >= 3) return condition === 4 && f.time % 4 > 2.6 ? 'idle/winded' : 'idle/sway'
  }
  return f.walking ? striding(f) : 'idle/guard'
}
// The Double fights with the hero's own moves, one per threat: wind, tell, contact, recoil.
const mirrored = {
  strike: ['jab/wind', 'jab/snap', 'jab/hit', 'jab/back'],
  drive: ['cross/wind', 'cross/snap', 'cross/hit', 'cross/back'],
  break: ['kick/chamber', 'kick/snap', 'kick/hit', 'kick/back'],
  snare: ['grapple/set', 'grapple/reach', 'grapple/clinch', 'grapple/toss'],
} as const
function doubleClip(f: Fighter, p: number) {
  const moves = mirrored[f.threat]
  switch (f.move) {
    case 'arrive':
      return p < 0.46 ? 'idle/block' : 'idle/guard'
    case 'wind':
      return moves[p > 0.65 ? 1 : 0]
    case 'strike':
      return moves[p > 0.65 ? 3 : 2]
    case 'weave':
      return 'walk/dash'
    case 'hurt':
    case 'held':
    case 'stagger':
      return p < 0.37 ? 'hurt/head' : 'hurt/gut'
    case 'recover':
      return 'idle/block'
    case 'down':
      return f.time < 0.17 ? 'hurt/head' : f.time < 0.46 ? 'hurt/kneel' : 'hurt/down'
  }
  return f.walking ? striding(f) : 'idle/guard'
}

// The hero's frame: what he holds when its sheet has arrived, else bare-handed from his resident sheet.
export function heroPose(f: Fighter, g: Graphics, tired: boolean, rest = 0, condition = 0, arm?: Arm, held = false) {
  const p = f.length ? f.time / f.length : 0
  const worn = tired && g.has('hero-worn')
  const [tool, clip] =
    f.move === 'flash' ? ['camera', p < 0.55 ? 'flash/fire' : 'flash/lower'] : [arm, arm && armedClip(f, p, held)]
  // Either costume beats an empty hand while the other sheet loads.
  const holding = tool && clip && (packed(g, heldSheet(tool, worn), clip) ?? packed(g, heldSheet(tool, !worn), clip))
  if (holding) return holding
  const sheet = heldSheet('hero', worn)
  return { name: sheet, uv: frames(sheet)[heroClip(f, p, g.angle, rest, condition)] }
}
// The frame to draw, or nothing for a foe whose sheet is still streaming.
export function pose(f: Fighter, g: Graphics, tired: boolean, rest = 0, condition = 0, arm?: Arm, held = false) {
  if (f.role === 'hero') return heroPose(f, g, tired, rest, condition, arm, held)
  const p = f.length ? f.time / f.length : 0
  if (f.boss?.name === 'The Double') return { name: 'hero' as Cast, uv: frames('hero')[doubleClip(f, p)] }
  const sheet = sheetOf(f.role, f.boss, f.inmate)!
  if (g.has(sheet)) return { name: sheet, uv: frames(sheet)[clip(f, p)] }
  if (g.unavailable(sheet)) {
    for (const substitute of Object.values(castFor))
      if (g.has(substitute)) return { name: substitute, uv: frames(substitute)[clip(f, p)] }
    return { name: 'hero' as Cast, uv: frames('hero')[doubleClip(f, p)] }
  }
}

const reaches: Partial<Record<Fighter['move'], number>> = {
  kick: 0.31, knee: 0.31, chase: 0.31, smash: 0.24, jab: 0.18, cross: 0.18, swing: 0.18, lift: 0.18,
}
// Advance the painted contact point on the simulation clock. The freeze holds the
// exact pose, then weight settles back over the planted foot before the next link.
export function extension(f: Fighter) {
  if (f.move === 'strike') return 0.24 * (1 - (f.time / f.length) ** 2)
  const reach = reaches[f.move]
  if (!reach) return 0
  const contact = f.contact
  const t = f.time < contact ? f.time / contact : (f.length - f.time) / (f.length - contact)
  return reach * t * t * (3 - 2 * t)
}

// Joint rotations relative to the parent, in facing space.
export function stance(f: Fighter, time: number, tired: boolean): Ink | undefined {
  const p = f.length ? f.time / f.length : 0
  if (f.move === 'clinch') return [0.05, 0.095 + 0.02 * Math.sin(time * 12), -0.06]
  if (f.move === 'wind') {
    const load = Math.sin(Math.PI * p * (f.feint ? 1 : 0.8))
    return [-0.05 * load, -0.11 * load, 0.13 * load]
  }
  if (f.move === 'guard') return [-0.06, 0.16, -0.05]
  if (f.move === 'hurt' && !f.launch && !f.slammed) {
    const recoil = (1 - p) ** 2 * (f.role === 'tank' ? 0.58 : 1)
    return f.bodyHit ? [-0.07 * recoil, 0.22 * recoil, 0.06 * recoil]
      : [-0.04 * recoil, -0.13 * recoil, -0.1 * recoil]
  }
  if (f.move !== 'idle') return
  const boss = look(f.boss)
  if (boss && !f.walking) {
    const pulse = Math.sin(time * boss.breath)
    return [pulse * 0.014, 0.015 + pulse * 0.033, -0.021 - pulse * 0.016]
  }
  const cycle = Math.sin(time * (tired ? 6.9 : 4.8) + f.x)
  if (f.walking) return [0.02, 0.046, 0.01 * cycle]
  return [cycle * 0.014, (tired ? 0.12 : 0.01) + cycle * 0.024, (tired ? 0.05 : -0.012) - cycle * 0.038]
}
