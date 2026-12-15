import { expect, test } from 'bun:test'
import { Input, Run, step, type Impact } from '../src/fight'
import { Reel } from '../src/replay'

test('A tap during impact freeze directs the follow-up even after release', () => {
  for (const back of [false, true]) {
    const hits: number[] = []
    const run = new Run((e) => {
      if (e.kind === 'finish') hits.push(e.dir)
    }, 42)
    const input = new Input()
    let kicked = false,
      followed = false
    for (let frame = 0; frame < 3 / step && !hits.length; frame++) {
      if (!kicked && run.foes[0].x < 1.72) {
        input.press('kick')
        kicked = true
      } else if (!followed && run.canChase && run.freeze > 0) {
        input.press('jab', back ? -1 : 0)
        followed = true
      }
      input.held.clear()
      run.tick(input)
    }
    expect(hits).toEqual([back ? -1 : 1])
  }
})

test('A rolling replay reproduces every impact and final state without touching the live fight', () => {
  const reel = new Reel()
  const impacts: Impact[][] = []
  const run = new Run((e) => impacts.at(-1)!.push(e), 42)
  const input = new Input()
  input.press('jab')
  for (let frame = 0; frame < 13 / step; frame++) {
    impacts.push([])
    input.x = run.foes.some((f) => f.hp) ? 0 : 1
    input.z = Math.sin(frame * 0.021) * 0.38
    if (run.canChase) input.press('jab', -run.hero.dir)
    reel.record(run, input)
    run.tick(input)
  }
  expect(reel.frames).toBeGreaterThanOrEqual(8 / step)
  expect(reel.frames).toBeLessThanOrEqual(10 / step)
  const recorded = impacts.slice(-reel.frames)
  const expected = recorded.flat()
  expect(expected.some((e) => e.kind === 'chase')).toBe(true)
  const end = JSON.stringify(run)
  for (const start of [0, Math.floor(reel.frames * 0.63)]) {
    const events: Impact[] = []
    const replay = reel.play((e) => events.push(e))
    if (start) {
      replay.seek(reel.frames)
      replay.seek(start)
    }
    for (let frame = start; frame < reel.frames; frame++) replay.tick()
    expect(replay.remaining).toBe(0)
    expect(events).toEqual(recorded.slice(start).flat())
    expect(replay.run.hero).toEqual(run.hero)
    expect(replay.run.foes).toEqual(run.foes)
    expect(replay.run.street).toEqual(run.street)
    expect(JSON.stringify(run) === end).toBe(true)
  }
})

test('The full film can seek across retired snapshots, checkpoint choices and buffered attacks', () => {
  const reel = new Reel()
  const run = new Run((e) => reel.mark(e, run), 42)
  const input = new Input()
  input.press('jab')
  // He parries, so he reaches a checkpoint whatever the balance of the day.
  for (let frame = 0; frame < 60 / step && run.hero.hp; frame++) {
    input.x = run.foes.some((f) => f.hp) ? 0 : 1
    if (run.offer) input.choice = 1
    if (run.foes.some((f) => f.hp && f.move === 'wind' && f.length - f.time < 0.12)) {
      input.press('guard')
      input.held.delete('guard')
    }
    if (run.canChase) input.press('jab', -run.hero.dir)
    reel.record(run, input)
    run.tick(input)
  }
  expect(run.trained.size).toBeGreaterThan(0)
  const film = reel.play(() => {}, 'full')
  expect(film.length).toBe(reel.total)
  const best = reel.play(() => {}, 'best')
  expect(best.length).toBe(10 / step)
  expect(reel.highlight).toBeGreaterThan(0)
  const start = best.run.elapsed
  best.seek(best.length)
  film.seek(Math.round(reel.highlight / step))
  expect(film.run.elapsed).toBeGreaterThanOrEqual(start)
  expect(film.run.elapsed).toBeLessThanOrEqual(best.run.elapsed)
  for (const frame of [0, 2789, 951]) {
    film.seek(frame)
    while (film.remaining) film.tick()
    expect(film.run.hero).toEqual(run.hero)
    expect(film.run.foes).toEqual(run.foes)
    expect(film.run.fallen).toEqual(run.fallen)
    expect(film.run.trained).toEqual(run.trained)
    expect(film.run.street).toEqual(run.street)
  }
})
