import { expect, test } from 'bun:test'
import { Input, Run, step } from '../src/fight'

function checkBounds(run: Run) {
  for (const f of [run.hero, ...run.foes]) {
    if (f.hp && !(run.left <= f.x && f.x <= run.right && f.z >= -0.84 && f.z <= 0.85)) {
      throw Error(`Wave ${run.wave}: ${f.role} at (${f.x}, ${f.z}) outside the playable floor`)
    }
  }
}

test('A crowd stays reachable when pushed to the edge or dashed through', () => {
  for (const dash of [false, true]) {
    const run = new Run(() => {}, 42)
    const input = new Input()
    input.x = 1
    for (let frame = 0; frame < 10 / step && run.wave === 1; frame++) {
      if (dash && (frame === 0 || frame === 90)) input.press('dash')
      if (frame === 2 / step) input.press('jab')
      run.tick(input)
      checkBounds(run)
    }
    expect(run.wave).toBe(2)
  }
})

test('A run can cross a boss wave with only player inputs, then end in a single knockout', () => {
  const input = new Input()
  const events: string[] = []
  const run = new Run((e) => events.push(e.kind), 42)
  const tap = (action: Parameters<Input['press']>[0]) => {
    input.press(action)
    input.held.delete(action)
  }
  input.press('jab')
  let distance = 0
  for (let frame = 0; frame < 120 / step && run.wave <= 5 && run.hero.hp; frame++) {
    if (run.offer) {
      const hp = run.hero.max,
        distance = run.farthest
      expect(run.foes.every((f) => !f.hp)).toBe(true)
      for (let i = 0; i < 6 / step; i++) run.tick(input)
      expect(run.farthest).toBeGreaterThan(distance)
      expect(run.offer).toBe(true)
      input.choice = 2
      run.tick(input)
      expect(run.duel).toBe(true)
      expect(run.leader?.boss?.name).toBe('The Warden')
      expect(run.hero.max).toBe(hp)
    }
    const alive = run.foes.filter((f) => f.hp)
    input.x = alive.length ? 0 : 1
    if (run.near) tap('loot')
    if (run.hero.hp < 65) tap('one')
    if (alive.length && run.pockets[1]) tap('two')
    if (run.heat >= 100) tap('rush')
    if (
      run.escapeReady ||
      alive.some((f) => run.imminent(f) && (f.threat === 'break' || f.threat === 'snare'))
    )
      tap('dash')
    else if (alive.some((f) => run.imminent(f))) tap('guard')
    else if (run.rush === 1) input.press('jab')
    if (alive.some((f) => f.role === 'tank' && Math.abs(run.hero.x - f.x) < 1.9)) tap('kick')
    run.tick(input)
    checkBounds(run)
    if (!Number.isFinite(run.camera) || !(run.farthest >= distance))
      throw Error('Invalid position or lost distance')
    distance = run.farthest
  }
  expect(run.wave).toBe(6)
  expect(run.hero.max).toBeGreaterThan(100)
  expect(run.trained.size).toBeGreaterThan(0)
  expect(events).toContain('electric')
  expect(events).toContain('pickup')
  expect(events).toContain('charge')
  input.clear()
  for (let frame = 0; frame < 35 / step; frame++) run.tick(input)
  expect(run.hero.hp).toBe(0)
  expect(events.filter((e) => e === 'fall')).toHaveLength(1)
})
