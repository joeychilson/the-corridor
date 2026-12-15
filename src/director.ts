import { hash } from './corridor'
import type { Fighter } from './fight'

export type Enemy = 'suit' | 'rush' | 'tank' | 'wolf' | 'counter' | 'grab'
export type Threat = 'strike' | 'drive' | 'break' | 'snare'
export const warden = {
  name: 'The Warden',
  role: 'grab',
  hp: 270,
  sequence: ['drive', 'snare', 'break', 'strike'],
  cue: 'Slip the charge. Step across the gold lane.',
} as const
export const bosses = [
  {
    name: 'The Collector',
    role: 'counter',
    hp: 200,
    sequence: ['drive', 'strike', 'break'],
    cue: 'He feints. Parry the second flash.',
  },
  {
    name: 'The Butcher',
    role: 'tank',
    hp: 300,
    sequence: ['break', 'drive', 'break'],
    cue: 'Bait his charge through his own men',
  },
  {
    name: 'The Baksu',
    role: 'wolf',
    hp: 280,
    sequence: ['drive', 'break', 'drive'],
    cue: 'In the dark, listen for the bells',
  },
] as const
export function double(sequence: Threat[], lap: number) {
  return {
    name: 'The Double',
    role: 'counter',
    hp: 196 + Math.min(72, (lap - 1) * 18),
    sequence,
    cue: 'Your moves. Change your opener.',
  } as const
}
export type Boss = (typeof bosses)[number] | typeof warden | ReturnType<typeof double>
// Every fifth wave of a forward lap belongs to a boss.
export const scheduled = (wave: number) => (wave % 5 === 0 ? bosses[(wave / 5 - 1) % bosses.length] : undefined)
// Every sixth wave from the seventh that no boss owns, the corridor packs with the crew.
export const crushed = (wave: number) => wave >= 7 && wave % 6 === 1 && !scheduled(wave)
// Past wave 20 only longer crews and harder hits still test a skilled player. Faster tells, tighter
// parries and scarcer first aid barely shorten his run.
const deep = (wave: number) => Math.max(0, wave - 20) / 5
const crewSize = (wave: number) =>
  scheduled(wave)
    ? Math.min(4, wave / 5)
    : Math.min(10, 2 + Math.floor(wave * 0.7)) + Math.min(4, Math.ceil(deep(wave)))
const mob = (seed: number, n: number): Enemy => (hash(seed + n * 13) % 3 ? 'suit' : 'rush')

function pick(seed: number, w: number, n: number): Enemy {
  if (w === 1) return 'suit'
  if (w === 2) return (['rush', 'suit', 'counter'] as const)[n]
  if (w === 3 && n === 0) return 'tank'
  if (w === 4 && n === 2) return 'grab'
  const deck: Enemy[] = ['suit', 'rush', 'counter', w < 8 ? 'suit' : 'rush', 'tank', w < 4 ? 'counter' : 'grab']
  if (w > 6) deck.push('wolf')
  return deck[(hash(seed + w * 97) + n * 5) % deck.length]
}

export class Director {
  private nextImpact = 0
  private nextBreak = 0
  private pending = 0
  private arrival = 0
  private sent = 0
  private wave = 0
  private returning = false
  private last = 0
  private repeat = 0
  private fatigue = 0
  private pressureLevel = 0
  tempo = 1
  damageBonus = 0
  boss?: Boss
  crush = false
  constructor(private seed: number) {}
  begin(wave: number, returning: boolean, rival?: Boss) {
    this.returning = returning
    this.wave = wave
    this.boss = rival ?? (returning ? undefined : scheduled(wave))
    this.crush = !this.boss && !returning && crushed(wave)
    // More of the crew attack together as the run deepens. Keep the queue short.
    this.pressureLevel = Math.log2(1 + Math.max(0, wave - 3) / 5.5)
    this.tempo = 1 + 1.05 * (1 - Math.exp(-0.29 * this.pressureLevel))
    // Damage eases through the middle waves as combinations get denser, then climbs again.
    this.damageBonus = Math.floor(Math.min(wave / 3, 2 * Math.sqrt(wave + 4) - 4) + deep(wave))
    this.pending = rival
      ? 0
      : returning
        ? 2
        : this.crush
          ? 12 + Math.min(6, Math.floor(wave / 4))
          : crewSize(wave)
    this.nextImpact = 0
    this.nextBreak = 0
    this.arrival = 1.65
    this.sent = 0
    this.repeat = 0
  }
  get empty() {
    return this.pending === 0
  }
  get order() {
    return this.sent
  }
  deploy(): Enemy {
    this.pending--
    const n = this.sent++
    return this.returning ? 'suit' : this.crush ? mob(this.seed, n) : pick(this.seed, this.wave, n)
  }
  // Every role an ordinary wave can send. The renderer streams their sheets a wave early.
  lineup(wave: number): Enemy[] {
    if (crushed(wave)) return ['suit', 'rush']
    return Array.from({ length: crewSize(wave) }, (_, n) => pick(this.seed, wave, n))
  }
  tick(dt: number) {
    this.nextImpact -= dt
    this.nextBreak -= dt
    this.arrival -= dt
    this.fatigue = Math.max(0, this.fatigue - dt)
  }
  reinforce(count: number, emergency: boolean) {
    const cap = this.crush ? 7 : Math.min(5, 2 + Math.floor(this.wave / 2))
    if (!this.pending || this.arrival > 0 || count >= cap) return 0
    const roll = hash(this.seed + this.sent * 41 + this.wave)
    this.arrival = Math.max(0.52, 1.45 - this.pressureLevel * 0.42) + (roll % 4) * 0.16 + this.fatigue * 0.35
    if (this.crush) this.arrival *= 0.45
    if (emergency) this.arrival += (((roll >>> 4) % 9) - 4) * 0.085
    return roll & 1 ? -1 : 1
  }
  pressure() {
    this.fatigue = 2.2
    this.nextImpact = Math.max(this.nextImpact, 0.85)
  }
  read(kick: boolean) {
    const kind = kick ? 2 : 1
    this.repeat = this.last === kind ? this.repeat + 1 : 1
    this.last = kind
  }
  evade(f: Fighter, kick: boolean) {
    if (f.cooldown > 0 || (f.move !== 'idle' && !(f.move === 'wind' && f.threat === 'strike' && f.time < 0.18)))
      return false
    if (f.role === 'counter') return this.repeat >= (kick && !f.boss ? 3 : 2)
    if (f.role === 'wolf' || f.boss?.name === warden.name) return this.repeat >= (f.boss ? 2 : 3)
    return kick && this.repeat >= 3 && f.role === 'rush'
  }
  // Pick intent on entry, before reading the player's response.
  plan(f: Fighter): Threat {
    if (f.boss) {
      const pattern = f.boss.sequence
      const index = f.attacks % pattern.length
      if (f.boss.name === 'The Double') return pattern[f.enraged ? pattern.length - 1 - index : index]
      // Each rematch rotates the opener, then reverses the rhythm in phase two.
      const cycle = f.boss?.name === warden.name ? f.rematch : Math.floor((this.wave - 1) / 15)
      return pattern[((f.enraged ? pattern.length - index : index) + cycle) % pattern.length]
    }
    if (this.wave === 2 && f.role === 'rush' && f.attacks === 0) return 'drive'
    if (this.wave === 3 && f.role === 'tank') return 'strike'
    if (this.wave === 4 && f.role === 'grab') return f.attacks % 2 ? 'snare' : 'strike'
    // Late crews can pin a narrow lane. The long tell gives time to step clear.
    if (
      this.wave >= 6 &&
      (f.role === 'grab' || (this.wave >= 18 && f.role === 'rush' && (!this.crush || f.order % 3 === 1))) &&
      (f.attacks + f.order) % 2 === 0
    )
      return 'snare'
    if (this.wave < 4 || f.role === 'grab' || (f.role === 'suit' && this.wave < 12)) return 'strike'
    const roll = hash(this.seed + this.wave * 137 + f.order * 73 + f.attacks * 31) % 100
    if (roll > 100 - 93 / (1 + 0.125 * this.pressureLevel ** 3)) return 'strike'
    return this.wave >= 7 && (f.role === 'tank' || roll < Math.min(50, (this.pressureLevel - 0.7) * 12))
      ? 'break'
      : 'drive'
  }
  hold(until: number) {
    this.nextImpact = Math.max(this.nextImpact, until + 0.38)
  }
  commit(f: Fighter, duration: number) {
    if (
      duration < this.nextImpact ||
      f.cooldown > 0 ||
      ((f.threat === 'break' || f.threat === 'snare') && duration < this.nextBreak)
    )
      return false
    // Reserve the impact, including its tell, so overlapping enemies leave an escape.
    const gap = 0.31 + 0.48 / (1 + this.pressureLevel ** 2)
    this.nextImpact = duration + gap + this.fatigue * 0.08
    if (f.threat === 'break' || f.threat === 'snare') this.nextBreak = duration + 0.75
    return true
  }
}
