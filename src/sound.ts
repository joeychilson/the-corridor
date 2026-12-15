import voices from '../assets/audio/voices.mp3'
import cuts from '../assets/audio/foley.json'
import { Score, decode, foley } from './score'
import type { Cue, Run, Impact } from './fight'

type Clip = keyof typeof cuts
export class Sound {
  enabled = true
  private ctx?: AudioContext
  private master!: GainNode
  private output!: DynamicsCompressorNode
  private music!: Score
  private destination?: MediaStreamAudioDestinationNode
  private voices?: AudioBuffer
  private effects?: AudioBuffer
  private loading?: Promise<unknown>
  private playing = new Set<AudioScheduledSourceNode>()
  private breathAt = 0
  private voiceAt = 0
  private voiceIndex = 0
  private noise!: AudioBuffer
  private bus!: GainNode
  private echo!: DelayNode
  private filter!: BiquadFilterNode
  private cutoff = 0
  private heartAt = 0
  private pitch = 1
  private lastHit = -1
  private pan = 0
  private room = -1
  private foot = 0
  private hand = 0
  private sleeve = 0
  private active = false
  private intro = false
  private build(c: AudioContext) {
    this.ctx = c
    this.master = c.createGain()
    this.master.gain.value = 0
    this.output = c.createDynamicsCompressor()
    this.output.threshold.value = -12
    this.output.knee.value = 8
    this.output.ratio.value = 5
    this.output.release.value = 0.15
    this.master.connect(this.output).connect(c.destination)
    this.music = new Score(c, this.master)
    this.bus = c.createGain()
    this.filter = c.createBiquadFilter()
    this.filter.frequency.value = 19000
    const drive = c.createWaveShaper()
    drive.curve = Float32Array.from({ length: 513 }, (_, i) => Math.tanh(1.24 * (i / 256 - 1)))
    this.bus.connect(drive).connect(this.filter).connect(this.master)
    this.echo = c.createDelay(0.45)
    const air = c.createBiquadFilter(),
      send = c.createGain()
    air.frequency.value = 2350
    send.gain.value = 0.19
    this.bus.connect(this.echo).connect(air).connect(send).connect(this.master)
    send.connect(this.echo)
    this.noise = c.createBuffer(1, c.sampleRate, c.sampleRate)
    const samples = this.noise.getChannelData(0)
    for (let i = 0; i < samples.length; i++) samples[i] = Math.random() * 2 - 1
  }
  unlock() {
    if (!this.enabled || !window.AudioContext) return
    if (!this.ctx) {
      try {
        this.build(new AudioContext({ latencyHint: 'interactive' }))
      } catch {
        return
      }
    }
    const c = this.ctx!
    if (c.state !== 'running') void c.resume().catch(() => {})
    if (!this.loading && (!this.effects || !this.voices)) {
      // Original CC0 voice set by HaelDB, trimmed into one-second cells.
      // https://opengameart.org/content/male-gruntyelling-sounds
      this.loading = Promise.allSettled([
        foley && !this.effects && decode(c, foley).then((b) => (this.effects = b)),
        !this.voices && decode(c, voices).then((b) => (this.voices = b)),
      ]).finally(() => (this.loading = undefined))
    }
  }
  prepare(run: Run) {
    if (!this.enabled || !this.ctx) return
    return Promise.all([this.loading, this.music.prepare(run)])
  }
  get bass() {
    return this.active ? this.music.bass : undefined
  }
  private wake() {
    if (this.active) return
    this.active = true
    this.master.gain.setTargetAtTime(0.68, this.ctx!.currentTime, 0.008)
  }
  rest() {
    if (!this.ctx) return
    this.active = false
    const now = this.ctx.currentTime
    this.master.gain.setTargetAtTime(0, now, 0.009)
    this.music.stop()
    for (const node of this.playing) node.stop(now + 0.044)
    this.playing.clear()
    this.lastHit = -1
    this.voiceAt = this.heartAt = this.breathAt = 0
    this.intro = false
  }
  private start(source: AudioScheduledSourceNode) {
    this.playing.add(source)
    source.onended = () => this.playing.delete(source)
  }
  track() {
    if (!this.ctx || !this.enabled) return
    const node = (this.destination = this.ctx.createMediaStreamDestination())
    this.output.connect(node)
    return node.stream.getAudioTracks()[0]
  }
  detach() {
    if (this.destination) this.output.disconnect(this.destination)
    this.destination = undefined
  }
  private sample(
    buffer: AudioBuffer,
    offset: number,
    length: number,
    volume: number,
    speed: number,
    delay: number,
    pan: number,
  ) {
    const c = this.ctx!,
      now = c.currentTime + delay
    const src = c.createBufferSource(),
      gain = c.createGain()
    src.buffer = buffer
    src.playbackRate.value = speed
    src.connect(gain)
    gain.gain.value = volume
    if (pan) {
      const p = c.createStereoPanner()
      p.pan.value = Math.max(-1, Math.min(1, pan))
      gain.connect(p).connect(this.bus)
    } else gain.connect(this.bus)
    this.start(src)
    src.start(now, offset, length)
  }
  private clip(id: Clip, volume: number, speed = 1, delay = 0, pan = this.pan) {
    if (!this.effects) return false
    const [offset, length] = cuts[id]
    this.sample(this.effects, offset / 1000, length / 1000, volume, speed, delay, pan)
    return true
  }
  private voice(base: number, volume: number, speed: number) {
    const now = this.ctx!.currentTime
    if (!this.voices || now < this.voiceAt) return
    this.voiceAt = now + 0.31
    this.sample(
      this.voices,
      base + (this.voiceIndex++ % 3),
      0.94,
      volume,
      speed + Math.random() * 0.075,
      0,
      this.pan,
    )
  }
  toggle() {
    this.enabled = !this.enabled
    if (this.enabled) this.unlock()
    else this.rest()
  }
  impact(e: Impact, run: Run) {
    // A breaking weapon sounds like its material.
    const kind = e.kind === 'snap' ? (e.arm === 'soju' ? 'smash' : e.arm === 'bat' ? 'wood' : 'clang') : e.kind
    this.play(kind, (e.x - run.hero.x) / 5, e.role, run)
  }
  private note(
    from: number,
    to: number,
    duration: number,
    level: number,
    type: OscillatorType | 'noise' = 'sine',
    delay = 0,
  ) {
    const c = this.ctx!
    const t = c.currentTime + delay
    const gain = c.createGain()
    gain.gain.setValueAtTime(0.0001, t)
    gain.gain.linearRampToValueAtTime(level, t + 0.006)
    gain.gain.exponentialRampToValueAtTime(0.0001, t + duration)
    if (this.pan) {
      const panner = c.createStereoPanner()
      panner.pan.value = this.pan
      gain.connect(panner).connect(this.bus)
    } else gain.connect(this.bus)
    let source: AudioScheduledSourceNode
    let freq: AudioParam
    if (type === 'noise') {
      const noise = c.createBufferSource(),
        filter = c.createBiquadFilter()
      noise.buffer = this.noise
      noise.loop = duration > 0.75
      noise.playbackRate.value = 0.86 + Math.random() * 0.27
      filter.type = 'bandpass'
      filter.Q.value = 0.83
      noise.connect(filter).connect(gain)
      freq = filter.frequency
      source = noise
    } else {
      const osc = c.createOscillator()
      osc.type = type
      osc.connect(gain)
      freq = osc.frequency
      source = osc
    }
    freq.setValueAtTime(from, t)
    freq.exponentialRampToValueAtTime(to, t + duration)
    this.start(source)
    source.start(t)
    source.stop(t + duration + 0.01)
  }
  play(cue: Cue, pan = 0, role?: Impact['role'], run?: Run) {
    if (!this.ctx || !this.enabled) return
    this.wake()
    this.pan = Math.max(-0.93, Math.min(0.93, pan))
    const n = this.note.bind(this)
    switch (cue) {
      case 'rewind':
        this.music.duck(0.16, 0.42)
        this.clip('tape', 0.39)
        this.clip('reverse', 0.33, 1.16 - Math.min(5, run?.circuit ?? 1) * 0.074)
        n(248, 61, 1.46, 0.26, 'triangle')
        for (let j = 0; j < 3; j++) n(988, 973 - j * 11, 0.39, 0.068, 'sine', 0.12 + j * 0.207)
        break
      case 'echo': {
        // Replay the gestures at the same offsets as the wall projection. Never duplicate tells.
        const cut = run?.projection?.cut
        if (cut) {
          const frames = cut.frames
          for (let j = 1; j < frames.length; j++) {
            const a = frames[j]
            if (a.move === frames[j - 1].move) continue
            const when = 0.1 + (1.2 * j) / (frames.length - 1)
            if (a.move === 'jab' || a.move === 'cross' || a.move === 'kick' || a.move === 'toss')
              this.clip(
                a.move === 'kick' ? 'snap' : 'cloth',
                0.105,
                0.66,
                when,
                this.pan + (a.x - cut.x) * 0.18,
              )
          }
          this.clip(cut.role === 'hero' ? 'fall' : 'bag', 0.135, 0.69, 1.31)
        }
        n(190, 840, 0.45, 0.068, 'noise')
        n(336, 167, 0.87, 0.075, 'triangle', 0.35)
        break
      }
      case 'resonance':
        this.clip('glass', 0.34, 0.77)
        n(140, 39, 0.59, 0.72)
        n(610, 1720, 0.34, 0.38, 'noise')
        for (let j = 0; j < 4; j++) n(450 + j * 102, 75, 0.32, 0.3 / (j + 1), 'triangle', j * 0.089)
        break
      case 'throw':
        this.voice(6, 0.3, 0.87)
        n(880, 108, 0.24, 0.47, 'noise')
        n(128, 59, 0.32, 0.22, 'triangle')
        break
      case 'vent':
        if (!this.clip('vent', 0.27)) n(680, 3400, 0.44, 0.34, 'noise')
        break
      case 'phase':
        this.music.duck(0.32, 0.24)
        if (run?.leader?.boss?.name === 'The Double') this.clip('reverse', 0.34, 1.44)
        n(177, 48, 0.84, 0.68, 'triangle')
        n(1500, 410, 0.55, 0.48, 'noise')
        n(284, 148, 0.38, 0.28, 'sawtooth', 0.12)
        break
      case 'slip':
        this.clip('cloth', 0.33, 0.86)
        n(310, 2150, 0.28, 0.42, 'noise')
        n(1260, 590, 0.38, 0.17, 'triangle', 0.09)
        n(83, 32, 0.44, 0.7)
        break
      case 'wrap':
        n(1600, 220, 0.31, 0.43, 'noise')
        n(320, 160, 0.23, 0.31, 'noise', 0.12)
        break
      case 'fracture':
        n(2900, 380, 0.34, 0.44, 'noise')
        n(1140, 955, 0.32, 0.11, 'triangle')
        break
      case 'flash':
        this.clip('camera', 0.62)
        n(5700, 180, 0.12, 0.64, 'noise')
        n(150, 42, 0.32, 0.5, 'triangle')
        n(410, 2700, 0.46, 0.09, 'sine', 0.06)
        break
      case 'surge':
        n(1820, 115, 0.74, 0.36, 'noise')
        n(86, 40, 0.65, 0.38)
        break
      case 'mend':
        n(465, 931, 0.13, 0.15, 'triangle')
        n(99, 41, 0.21, 0.58)
        break
      case 'stagger':
        n(1420, 308, 0.23, 0.28, 'triangle')
        n(2350, 730, 0.21, 0.18, 'triangle', 0.07)
        break
      case 'slam':
        this.clip('slam', 0.86, 0.95 + Math.random() * 0.09)
        this.music.duck(0.4, 0.13)
        n(132, 39, 0.46, 0.58)
        n(1200, 90, 0.24, 0.23, 'noise')
        break
      case 'domino':
        n(395 * this.pitch, 118, 0.17, 0.27, 'triangle')
        n(74, 32, 0.33, 0.54)
        break
      case 'elevator':
        this.clip(cue, 0.51)
        n(880, 878, 0.54, 0.075)
        n(659, 658, 0.6, 0.075, 'sine', 0.15)
        break
      case 'slide':
      case 'shutter':
      case 'door':
        if (!this.clip(cue, cue === 'door' ? 0.44 : 0.28, cue === 'slide' ? 1.27 : 1.07))
          n(185, 52, 0.26, 0.33, 'triangle')
        break
      case 'wood':
        this.clip('wood', 0.71)
        n(185, 45, 0.37, 0.43, 'triangle')
        break
      case 'whack':
        this.clip('wood', 0.6, 1.3)
        n(150, 58, 0.22, 0.42, 'triangle')
        break
      case 'smash':
        this.clip('glass', 0.78, 1.08)
        n(6200, 900, 0.42, 0.52, 'noise')
        break
      case 'clang':
        // Struck steel: a hard transient and inharmonic partials that ring out.
        this.clip('parry', 0.42, 0.7)
        for (const f of [415, 1131, 2213, 3407]) n(f, f * 0.99, 0.75, 0.1)
        break
      case 'electric':
      case 'glass':
        if (!this.clip('glass', 0.66, cue === 'electric' ? 1 : 0.91)) n(7450, 650, 0.48, 0.58, 'noise')
        if (cue === 'electric') {
          this.clip('electric', 0.29, 1.14, 0.06)
          n(152, 40, 0.55, 0.1, 'sawtooth')
        }
        break
      case 'wind':
        this.music.duck(0.17, 0.71)
        this.voice(9, 0.42, 0.78)
        n(93, 41, 0.74, 0.63)
        n(890, 85, 1.2, 0.5, 'noise')
        break
      case 'grip':
        n(730, 170, 0.24, 0.41, 'noise')
        n(260, 140, 0.39, 0.25, 'triangle')
        break
      case 'evade':
        n(2700, 620, 0.21, 0.34, 'noise')
        break
      case 'finish':
        n(75, 24, 0.68, 0.85, 'sine', 0.044)
        n(890, 72, 0.54, 0.64, 'noise', 0.097)
        break
      case 'crack':
      case 'hurt':
      case 'thud': {
        const big = cue !== 'thud',
          now = this.ctx.currentTime
        // Simultaneous hits already have their own reactions. Share one transient and bass pulse.
        if (now - this.lastHit < 0.026 && cue !== 'hurt') break
        this.pitch = now - this.lastHit < 0.66 ? Math.min(1.25, this.pitch * 1.04) : 1
        this.lastHit = now
        const speed = (0.94 + Math.random() * 0.12) * Math.sqrt(this.pitch)
        const move = run?.hero.move
        const kick = move === 'kick' || move === 'rear' || move === 'knee' || move === 'smash'
        const alt = this.hand++ % 2
        this.clip(big ? (alt ? 'body' : 'heavy') : alt ? 'jab2' : 'jab', big ? 0.77 : 0.55, speed)
        this.clip(kick ? 'kick' : alt ? 'bag' : 'bag2', kick ? 0.8 : big ? 0.6 : 0.4, speed, 0.006)
        n((big ? 148 : 193) * this.pitch, 36, big ? 0.34 : 0.21, big ? 0.49 : 0.36)
        if (!this.effects) n(big ? 2700 : 1460, 150, 0.15, 0.76, 'noise')
        if (big) {
          this.music.duck(0.58, 0.064)
          n(140, 36, 0.27, 0.19, 'triangle', 0.036)
        }
        if (cue === 'hurt') this.voice(0, 0.58, 0.94)
        else if (big) {
          if (role === 'tank') this.voice(9, 0.4, 0.73)
          else if (role === 'grab' || role === 'wolf') this.voice(6, 0.31, 0.8)
          else this.voice(3, 0.35, role === 'rush' ? 0.94 : 0.84)
        } else if (Math.random() < 0.23) this.voice(0, 0.2, 0.86)
        break
      }
      case 'counter':
      case 'break':
        this.clip('parry', 0.61, 0.96 + Math.random() * 0.09)
        n(8100, 740, 0.21, 0.72, 'noise')
        for (const f of [685, 1440, 2600]) n(f, f * 0.98, 0.51, 0.17)
        break
      case 'swing':
        if (
          !this.clip(
            (['cloth', 'snap', 'snap2'] as const)[this.sleeve++ % 3],
            0.24,
            1.24 + Math.random() * 0.22,
          )
        )
          n(540, 1980, 0.16, 0.26, 'noise')
        break
      case 'breaker':
        this.music.duck(0.31, 0.29)
        n(97, 237, 0.31, 0.32, 'triangle')
        n(380, 2500, 0.34, 0.24, 'noise')
        n(770, 3350, 0.18, 0.22, 'noise', 0.09)
        break
      case 'snare':
        this.music.duck(0.31, 0.29)
        n(329, 294, 0.32, 0.19, 'triangle')
        n(349, 294, 0.32, 0.14, 'sine')
        n(660, 441, 0.22, 0.13, 'triangle', 0.13)
        break
      case 'warning':
        this.music.duck(0.31, 0.29)
        n(142, 64, 0.34, 0.32, 'triangle')
        n(510, 280, 0.22, 0.16, 'triangle', 0.09)
        break
      case 'chase':
        n(210, 3250, 0.25, 0.52, 'noise')
        n(70, 146, 0.18, 0.27, 'triangle')
        break
      case 'feint':
        n(2300, 2900, 0.06, 0.07, 'triangle')
        break
      case 'bell':
        // Small brass bells: inharmonic partials with a slow decay.
        for (const [f, level] of [[1480, 0.07], [2210, 0.045], [3960, 0.03]] as const) {
          n(f, f * 0.996, 1.1, level)
          n(f * 1.012, f * 1.008, 0.9, level * 0.6, 'sine', 0.09)
        }
        break
      case 'danger':
        this.music.duck(0.34, 0.24)
        n(230, 580, 0.17, 0.22, 'triangle')
        n(1270, 1210, 0.16, 0.12)
        n(1960, 1890, 0.1, 0.078)
        break
      case 'step': {
        const step = this.foot++
        const wet = this.room === 3 || this.room === 7
        if (
          !this.clip(
            wet && step % 2 ? 'wet' : step % 2 ? 'foot2' : 'foot',
            0.26,
            0.94 + Math.random() * 0.15,
            0,
            step % 2 ? 0.14 : -0.14,
          )
        )
          n(1260, 330, 0.18, 0.15, 'noise')
        if (step % 5 === 1) this.clip('squeak', 0.09, 1.28)
        n(92, 43, 0.09, 0.058)
        break
      }
      case 'dash':
        this.clip('snap', 0.3, 0.91)
        n(2300, 150, 0.31, 0.37, 'noise')
        break
      case 'pickup':
        this.clip('cloth', 0.19, 1.38)
        n(530, 785, 0.115, 0.14, 'triangle')
        n(990, 990, 0.19, 0.105, 'sine', 0.08)
        n(1318, 1318, 0.24, 0.1, 'sine', 0.21)
        break
      case 'go':
        n(392, 392, 0.31, 0.15, 'triangle')
        n(587, 587, 0.39, 0.2, 'triangle', 0.086)
        break
      case 'charge':
        n(70, 690, 0.55, 0.25, 'sawtooth')
        n(1800, 150, 0.7, 0.33, 'noise')
        break
      case 'fall':
        this.music.stop(0.7)
        this.clip('fall', 0.59, 0.94, 0.16)
        n(128, 25, 1.54, 0.6, 'triangle')
        n(160, 120, 0.93, 0.46, 'noise')
    }
  }
  score(run: Run, slow = false, intro = false) {
    if (!this.ctx || !this.enabled || !run.hero.hp) return
    this.wake()
    const now = this.ctx.currentTime
    this.music.update(run, slow)
    const room = run.zone
    if (room !== this.room) {
      this.room = room
      this.echo.delayTime.setTargetAtTime(run.area.echo, now, 0.085)
    }
    this.pan = 0
    if (intro) {
      if (!this.intro && this.clip('train', 0.17, 1.24, 0, -0.23)) this.intro = true
      return
    }
    const low = run.hero.hp <= run.hero.max * 0.25
    const cutoff = run.freeze > 0.025 ? 2850 : run.wind > 0 || low ? 5900 : run.surge > 0 || slow ? 8100 : 19000
    if (cutoff !== this.cutoff) {
      this.filter.frequency.setTargetAtTime(cutoff, now, cutoff === 2850 ? 0.009 : 0.062)
      this.cutoff = cutoff
    }
    if (run.offer) return
    if (low && now > this.heartAt) {
      this.note(84, 42, 0.19, 0.36)
      this.note(76, 40, 0.19, 0.24, 'sine', 0.15)
      this.heartAt = now + (run.wind > 0 ? 0.48 : 0.73)
    }
    if (now > this.breathAt && (run.condition >= 2 || !run.inCombat)) {
      this.clip('breath', low ? 0.155 : 0.078, 0.94 + Math.random() * 0.13)
      this.breathAt = now + 3.95 - run.condition * 0.42
    }
  }
}
