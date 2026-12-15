import type { Run } from './fight'

const keys = ['x', 'y', 'z', 'launch', 'camera', 'zoom'] as const
type Mover = Partial<Record<(typeof keys)[number], number>>
// Further than anything travels in one tick: a spawn or a placement, never a movement.
const jump = 0.5

// The fight ticks at 120 Hz. Few screens divide that evenly, and slow motion holds one tick over
// several frames, so drawing raw ticks makes the corridor lurch. Draw between the last two instead.
// The run holds the drawn positions only while it is being drawn: the sim never sees them.
export class Tween {
  private was = new Map<Mover, Mover>()
  clear() {
    this.was.clear()
  }
  // Call just before the last tick of a frame.
  mark(run: Run) {
    this.was.clear()
    for (const mover of [run, run.hero, ...run.foes, ...run.fallen, run.flying] as (Mover | undefined)[]) {
      if (!mover) continue
      const { x, y, z, launch, camera, zoom } = mover
      this.was.set(mover, { x, y, z, launch, camera, zoom })
    }
  }
  draw(t: number, render: () => void) {
    const truth: [Mover, (typeof keys)[number], number][] = []
    for (const [mover, was] of this.was)
      for (const key of keys) {
        const now = mover[key],
          then = was[key]
        if (now === undefined || then === undefined || now === then || Math.abs(now - then) > jump) continue
        truth.push([mover, key, now])
        mover[key] = then + (now - then) * t
      }
    try {
      render()
    } finally {
      for (const [mover, key, now] of truth) mover[key] = now
    }
  }
}
