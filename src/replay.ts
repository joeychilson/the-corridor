import { actions, Input, Run, step, type Impact } from './fight'

// Each two-second slice is an input change log. Retain fine seek points for
// the last exchange, then one every ten seconds for the rest of the film.
const block = Math.round(2 / step)
const recent = 5
export type Cut = 'last' | 'best' | 'full'
const weight: Partial<Record<Impact['kind'], number>> = {
  wind: 16,
  slam: 8,
  domino: 6,
  counter: 5,
  slip: 5,
  finish: 6,
  crack: 2,
  electric: 5,
  glass: 5,
  wood: 5,
  phase: 3,
}
type Slice = { start?: Run; data: number[]; frames: number }
export class Reel {
  private slices: Slice[] = []
  private lastX = 0
  private lastZ = 0
  private direction = 0
  private kick = 0
  private mask = 0
  private buffered = false
  private peak = 0
  private peakAt = 0
  private moments: { frame: number; score: number }[] = []
  mark(e: Impact, run: Run) {
    const grade = weight[e.kind]
    if (!grade) return
    const frame = this.total
    while (this.moments.length && this.moments[0].frame < frame - 4 / step) this.moments.shift()
    this.moments.push({ frame, score: grade })
    const score = this.moments.reduce(
      (sum, m) => sum + m.score,
      Math.min(run.combo, 15) * 0.5 + (run.hero.hp <= 20 ? 6 : 0),
    )
    if (score > this.peak) {
      this.peak = score
      this.peakAt = frame
    }
  }
  get highlight() {
    return this.peakAt * step
  }
  clear() {
    this.peak = this.peakAt = this.moments.length = 0
    this.slices.length = 0
  }
  record(run: Run, input: Input) {
    let slice = this.slices.at(-1)
    if (!slice || slice.frames === block) {
      const old = this.slices.length - recent
      if (old >= 0 && old % recent !== 0) this.slices[old].start = undefined
      slice = { start: run.fork(), data: [], frames: 0 }
      this.slices.push(slice)
    }
    const frame = slice.frames++
    let mask = 0
    for (let j = 0; j < actions.length; j++) if (input.held.has(actions[j])) mask |= 1 << j
    if (
      frame &&
      mask === this.mask &&
      input.x === this.lastX &&
      input.z === this.lastZ &&
      input.jabDir === this.direction &&
      input.kickDir === this.kick &&
      !this.buffered &&
      !input.buffer.size &&
      input.choice === undefined
    )
      return
    this.lastX = input.x
    this.lastZ = input.z
    this.direction = input.jabDir
    this.kick = input.kickDir
    this.mask = mask
    this.buffered = !!input.buffer.size
    const data = slice.data
    data.push(
      frame,
      input.x,
      input.z,
      input.jabDir,
      input.kickDir,
      mask,
      input.choice ?? -2,
      input.buffer.size,
    )
    for (const [action, time] of input.buffer) data.push(actions.indexOf(action), time)
  }
  get total() {
    return this.slices.length ? (this.slices.length - 1) * block + this.slices.at(-1)!.frames : 0
  }
  get frames() {
    return this.total - Math.max(0, this.slices.length - recent) * block
  }
  play(cue: (impact: Impact) => void, cut: Cut = 'last') {
    const slices = this.slices
    const length =
      cut === 'full' ? this.total : cut === 'last' ? this.frames : Math.min(this.total, 10 / step)
    const start =
      cut === 'best'
        ? Math.max(0, Math.min(this.total - length, this.peakAt - 7 / step))
        : this.total - length
    const end = start + length
    let run: Run
    const input = new Input()
    let frame = 0,
      cursor = 0
    function seek(relative: number) {
      const at = start + Math.min(length, Math.max(0, Math.round(relative)))
      let index = Math.min(Math.floor(at / block), slices.length - 1)
      while (!slices[index].start) index--
      frame = index * block
      run = slices[index].start!.fork((e) => {
        if (frame > at) cue(e)
      })
      while (frame < at) read()
    }
    seek(0)
    return {
      length,
      get run() {
        return run
      },
      get frame() {
        return frame - start
      },
      get remaining() {
        return (end - frame) * step
      },
      seek,
      tick: read,
    }
    function read() {
      if (frame === end) return
      const data = slices[Math.floor(frame / block)].data
      const local = frame++ % block
      if (!local) cursor = 0
      if (data[cursor] === local) {
        cursor++
        input.clear()
        input.x = data[cursor++]
        input.z = data[cursor++]
        input.jabDir = data[cursor++]
        input.kickDir = data[cursor++]
        const held = data[cursor++],
          choice = data[cursor++],
          n = data[cursor++]
        for (let j = 0; j < actions.length; j++) if (held & (1 << j)) input.held.add(actions[j])
        if (choice !== -2) input.choice = choice
        for (let j = 0; j < n; j++) input.buffer.set(actions[data[cursor++]], data[cursor++])
      }
      run.tick(input)
    }
  }
}
