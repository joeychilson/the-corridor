// All profiles play the production loop with buffered controls and the same seeds.
// 'read cues' models human reaction time; faster profiles are upper bounds.
import { Input, Run, step, type Action } from '../src/fight'
import { district, hash } from '../src/corridor'

const styles = [
  'hold punch',
  'repeat kick',
  'mix',
  'parry',
  'read cues',
  'forward jab',
  'clinch',
  'composed',
  'expert',
  'fast reads',
  'footwork',
] as const
type Style = (typeof styles)[number]
const runs = Number(process.argv[2] ?? 24)
if (!Number.isSafeInteger(runs) || runs < 1) throw Error('Expected a positive seed count')
const limit = Number(process.argv[3] ?? 60)
if (!Number.isSafeInteger(limit) || limit < 5 || limit % 5)
  throw Error('Expected a positive multiple of five waves')

function play(style: Style, seed: number) {
  const patient = style === 'composed' || style === 'expert'
  const tools = style === 'clinch' || patient
  let feint = false
  let throws = 0,
    slams = 0,
    chains = 0
  const run = new Run((e) => {
    if (e.kind === 'feint' && run.wave === 5) feint = true
    if (e.kind === 'throw') throws++
    if (e.kind === 'slam') slams++
    if (e.kind === 'domino') chains++
  }, seed)
  const input = new Input()
  function tap(action: Action) {
    input.press(action)
    input.held.delete(action)
  }
  const reads = tools || style === 'read cues' || style === 'fast reads' || style === 'footwork'
  const trained = reads || style === 'parry'
  const delay = style === 'expert' ? 3 : tools || style === 'read cues' ? 5 : trained ? 10 : 16
  const waves: { damage: number; seconds: number }[] = []
  let wear = 0,
    last = 0,
    kick = 0,
    reactAt = 0,
    signals = 0
  let seen: typeof run.hero | undefined
  if (style !== 'repeat kick') input.press('jab')
  for (let tick = 0; run.hero.hp; tick++) {
    if (run.wave > waves.length + 1) {
      waves.push({ damage: run.wear - wear, seconds: (tick - last) * step })
      wear = run.wear
      last = tick
    }
    if (run.wave > limit) break
    if (run.offer)
      input.choice =
        style === 'forward jab'
          ? -1
          : run.hero.hp < run.hero.max * 0.52
            ? 0
            : tools && run.hero.hp > 85
              ? 2
              : 1
    if (style === 'forward jab') input.x = 1
    else if (tick % delay === 0) {
      const foes = run.foes.filter((f) => f.hp)
      const hero = run.hero
      input.x = foes.length ? 0 : 1
      if (tools || style === 'footwork') {
        const pin = foes.find((f) => f.move === 'wind' && f.threat === 'snare')
        input.z = pin && Math.abs(hero.z - pin.z) < 0.48 ? (pin.z > 0 ? -1 : 1) : 0
      }
      if (run.near && run.pockets.includes(null)) tap('loot')
      // Readers take what the corridor leaves them, and swing it until it breaks.
      else if (reads && !run.armed && run.reachable) tap('loot')
      run.pockets.forEach((p, i) => {
        if (p && (p.item === 0 ? hero.hp <= hero.max - 35 : foes.length)) tap(i ? 'two' : 'one')
      })
      const danger = trained ? foes.find((f) => run.imminent(f)) : undefined
      if (patient) {
        // Sample a response once per visible tell, with more misses in a crowd.
        if (!danger || danger.feint) {
          reactAt = Infinity
          seen = undefined
        } else if (seen !== danger) {
          seen = danger
          const roll = hash(seed * 97 + signals++)
          const expert = style === 'expert'
          const missed = roll % 100 < (expert ? 2 : 5) + Math.max(0, foes.length - 3)
          reactAt = missed ? Infinity : tick + (expert ? 11 : 15) + ((roll >>> 8) % (expert ? 8 : 12))
        }
      } else if (!danger) reactAt = 0
      // Sample response latency once on seeing the flash. No lookahead or move cancellation.
      else if (!reactAt)
        reactAt = tools || style === 'read cues' ? tick + 10 + (hash(seed * 97 + signals++) % 16) : tick
      if (!foes.length) kick = tick
      else if (run.escapeReady && trained) tap('dash')
      else if (run.heat === 100) tap('rush')
      else if (danger && tick >= reactAt) {
        if (reads && danger.threat === 'break') {
          input.x = Math.sign(danger.x - hero.x)
          tap('dash')
        } else tap('guard')
      } else if (tools && run.field && Math.abs(hero.x - run.field.x) < run.field.radius + 0.2) {
        input.x = run.right - hero.x > hero.x - run.left ? 1 : -1
        if (run.field.age > -0.48) tap('dash')
      } else if (run.grip) {
        input.x = foes.filter((f) => f.x > hero.x).length >= foes.length / 2 ? 1 : -1
        if (throws % 2) input.press('jab')
        else tap('kick')
      } else if (style === 'clinch' && run.grabbable) tap('loot')
      else if (trained && run.rush === 1 && foes.some((f) => Math.abs(f.x - hero.x) < 1.95))
        input.press('jab')
      else if (style !== 'hold punch' && !run.armed && tick >= kick && foes.some((f) => Math.abs(f.x - hero.x) < 1.78)) {
        tap('kick')
        kick = tick + (style === 'repeat kick' ? 35 : 84)
      }
    }
    run.tick(input)
    const patch = run.field
    if (patch) {
      const room = patch.fire ? 'Flashover' : 'Pressure Works'
      if (district(patch.x - patch.radius).name !== room || district(patch.x + patch.radius).name !== room)
        throw Error(`Hazard outside ${room} at ${patch.x}m, seed ${seed} wave ${run.wave}`)
    }
    if (run.fallen.length > 16 || run.scars.length > 10 || !Number.isFinite(run.camera))
      throw Error('Invalid scene')
    for (const enemy of run.foes) {
      if (enemy.hp && !(enemy.x >= run.left && enemy.x <= run.right && enemy.z >= -0.84 && enemy.z <= 0.85))
        throw Error('Unreachable ' + enemy.role + ' seed ' + seed + ' wave ' + run.wave)
    }
    if ((tick - last) * step > 100) throw Error('Stalled ' + style + ' seed ' + seed + ' wave ' + run.wave)
  }
  return { feint, waves, meters: run.farthest, throws, slams, chains }
}

function median(xs: number[]) {
  xs.sort((a, b) => a - b)
  const mid = xs.length / 2
  return (xs[Math.floor(mid)] + xs[Math.ceil(mid) - 1]) / 2
}
console.log(
  runs +
    ' seeds per style. Each column shows % of runs past the wave, then mean damage / seconds per cleared wave in that group of five.',
)
for (const style of styles) {
  const data = Array.from({ length: runs }, (_, i) => play(style, i + 1))
  const split = (end: number) => {
    const clear = Math.round((100 * data.filter((r) => r.waves.length >= end).length) / runs) + '%'
    const values = data.flatMap((r) => r.waves.slice(end - 5, end))
    const avg = (key: 'damage' | 'seconds') =>
      Math.round(values.reduce((a, b) => a + b[key], 0) / values.length)
    return 'W' + end + ' ' + clear + (values.length ? ' ' + avg('damage') + '/' + avg('seconds') : '')
  }
  console.log(
    style.padEnd(12),
    'clear 2',
    Math.round((100 * data.filter((r) => r.waves.length >= 2).length) / runs) + '%',
    'median clears',
    median(data.map((r) => r.waves.length)),
    Math.round(median(data.map((r) => r.meters))) + 'm',
    'W5 feints',
    data.filter((r) => r.feint).length + '/' + data.filter((r) => r.waves.length >= 4).length,
    'throws/slams/dominoes',
    ...(['throws', 'slams', 'chains'] as const).map((k) => data.reduce((n, r) => n + r[k], 0)),
    ...Array.from({ length: limit / 5 }, (_, i) => split((i + 1) * 5)),
  )
}
