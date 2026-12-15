import { circuitLength } from './corridor'
import type { Run } from './fight'

// The music and effects can't be shared as files, so a public clone has none and plays without them.
const assets = import.meta.glob<string>(['../assets/audio/{score,room}/*.mp3', '../assets/audio/foley.mp3'], {
  eager: true,
  query: '?url',
  import: 'default',
})

export const foley: string | undefined = assets['../assets/audio/foley.mp3']

export async function decode(c: AudioContext, url: string, signal?: AbortSignal) {
  async function request() {
    const response = await fetch(url, { signal })
    if (!response.ok) throw Error('Audio unavailable')
    return c.decodeAudioData(await response.arrayBuffer())
  }
  try {
    return await request()
  } catch (error) {
    if (signal?.aborted) throw error
    await new Promise((resolve) => setTimeout(resolve, 320))
    if (signal?.aborted) throw error
    return request()
  }
}

type Stem = { source: AudioBufferSourceNode; fade: GainNode }

// A room and its score change independently. A boss can take over the music
// without restarting the room, and its exit can resume the cached district.
class Deck {
  private active?: Stem
  private name = ''
  private pending?: AbortController
  private ready: Promise<void> = Promise.resolve()
  private cache = new Map<string, AudioBuffer>()
  constructor(
    private c: AudioContext,
    private channel: 'room' | 'score',
    private output: AudioNode,
  ) {}
  load(name: string) {
    if (name === this.name) return this.ready
    this.name = name
    this.pending?.abort()
    const cached = this.cache.get(name)
    if (cached) {
      this.cache.delete(name)
      this.cache.set(name, cached)
      return (this.ready = Promise.resolve())
    }
    const job = (this.pending = new AbortController())
    const url = assets['../assets/audio/' + this.channel + '/' + name + '.mp3']
    if (!url) return (this.ready = Promise.resolve())
    this.ready = decode(this.c, url, job.signal)
      .then((buffer) => {
        if (job.signal.aborted) return
        if (this.cache.size === (this.channel === 'room' ? 1 : 2))
          this.cache.delete(this.cache.keys().next().value!)
        this.cache.set(name, buffer)
      })
      .catch(() => {
        if (!job.signal.aborted) this.retire(0.55)
      })
    return this.ready
  }
  play(name: string, elapsed: number) {
    if (this.name !== name) void this.load(name)
    const buffer = this.cache.get(name)
    if (!buffer || this.active?.source.buffer === buffer) return
    const c = this.c
    const source = c.createBufferSource()
    const fade = c.createGain()
    const transition = this.active?.source ? 0.64 : 0.19
    this.retire(transition)
    source.buffer = buffer
    source.loop = true
    source.connect(fade).connect(this.output)
    fade.gain.setValueAtTime(0, c.currentTime)
    fade.gain.linearRampToValueAtTime(1, c.currentTime + transition)
    source.start(c.currentTime, elapsed % buffer.duration)
    this.active = { source, fade }
  }
  private retire(seconds: number) {
    if (!this.active) return
    const { source, fade } = this.active
    const now = this.c.currentTime
    const volume = fade.gain.value
    fade.gain.cancelScheduledValues(now)
    fade.gain.setValueAtTime(volume, now)
    fade.gain.linearRampToValueAtTime(0, now + seconds)
    source.stop(now + seconds)
    this.active = undefined
  }
  stop(seconds: number) {
    this.retire(seconds)
    this.pending?.abort()
    this.name = ''
  }
}

function theme(run: Run) {
  if (run.leader?.hp) return run.leader.boss?.name === 'The Double' ? 'double' : 'boss'
  return run.circuit && run.zone === 0 ? 'again' : run.area.audio
}

export class Score {
  private music: Deck
  private room: Deck
  private filter: BiquadFilterNode
  private level: GainNode
  private air: GainNode
  private sidechain: GainNode
  private meter: AnalyserNode
  private bins = new Float32Array(4)
  bass = 0
  private updateAt = 0
  private intensity = -1
  private cutoff = -1
  private environment = -1
  constructor(
    private c: AudioContext,
    output: AudioNode,
  ) {
    this.filter = c.createBiquadFilter()
    this.filter.Q.value = -3
    this.level = c.createGain()
    this.sidechain = c.createGain()
    this.meter = c.createAnalyser()
    this.meter.fftSize = 1024
    this.meter.smoothingTimeConstant = 0.44
    this.filter.connect(this.level).connect(this.sidechain).connect(this.meter).connect(output)
    this.air = c.createGain()
    this.air.connect(output)
    this.music = new Deck(c, 'score', this.filter)
    this.room = new Deck(c, 'room', this.air)
  }
  prepare(run: Run) {
    return Promise.all([this.music.load(theme(run)), this.room.load(run.area.audio)])
  }
  duck(depth: number, hold: number) {
    const t = this.c.currentTime
    const g = this.sidechain.gain
    g.cancelScheduledValues(t)
    g.setTargetAtTime(depth, t, 0.012)
    g.setTargetAtTime(1, t + hold, 0.16)
  }
  stop(seconds = 0.045) {
    this.room.stop(seconds)
    this.music.stop(seconds)
    this.updateAt = 0
    this.bass = 0
    this.sidechain.gain.cancelScheduledValues(this.c.currentTime)
    this.sidechain.gain.value = 1
  }
  update(run: Run, slow: boolean) {
    const now = this.c.currentTime
    if (now < this.updateAt) return
    this.updateAt = now + 0.038
    this.music.play(theme(run), run.elapsed)
    this.room.play(run.area.audio, run.elapsed)
    // Measure the score alone, so a loud hit never triggers a second light flash.
    this.meter.getFloatFrequencyData(this.bins)
    const db = Math.max(this.bins[1], this.bins[2], this.bins[3])
    const pulse = Math.min(1, Math.max(0, (db + 53) / 26))
    this.bass = Math.max(pulse * pulse, this.bass * 0.67)
    const combat = run.inCombat
    const returnWalk = run.farthest % circuitLength > circuitLength - 5
    const quiet = run.offer || returnWalk
    const low = run.hero.hp <= run.hero.max * 0.25
    const drive =
      run.rush || run.leader?.enraged ? 1 : Math.min(1, run.combo * 0.085 + Math.floor(run.heat / 20) * 0.065)
    const gain = quiet ? 0.09 : low ? 0.29 : run.leader?.hp ? 0.68 : combat ? 0.43 + drive * 0.22 : 0.32
    const cutoff = quiet ? 740 : slow || run.surge > 0 ? 2400 : low ? 1400 : combat ? 8100 + drive * 8000 : 4200
    const air = quiet ? 0.5 : combat ? 0.21 : 0.41
    if (gain !== this.intensity) {
      this.level.gain.setTargetAtTime(gain, now, 0.16)
      this.intensity = gain
    }
    if (cutoff !== this.cutoff) {
      this.filter.frequency.setTargetAtTime(cutoff, now, 0.09)
      this.cutoff = cutoff
    }
    if (air !== this.environment) {
      this.air.gain.setTargetAtTime(air, now, 0.28)
      this.environment = air
    }
  }
}
