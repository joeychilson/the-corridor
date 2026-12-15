import { test, expect } from 'bun:test'
import { bay, circuitLength, Street } from '../src/corridor'
import { Run } from '../src/fight'

test('Destroyed scenery survives streaming, with one impact per return and independent replay state', () => {
  for (let seed = 0; seed < 16; seed++) {
    const live = new Run(() => {}, seed)
    const copy = live.fork()
    const broken = new Set<number>()
    for (let x = 0; x < 3 * circuitLength; x += bay) {
      copy.street.tick(0.1, x)
      for (const f of copy.street.fixtures) {
        if (f.x < x || f.x >= x + bay) continue
        const location = Math.round((f.x % circuitLength) * 1000)
        if (f.x < circuitLength) {
          if ((seed + f.index) % 3 !== 0) {
            f.broken = true
            broken.add(location)
          }
        } else {
          const destroyed = broken.has(location)
          if (f.broken !== destroyed || f.echo !== destroyed) throw Error('Scenery changed at ' + f.x)
          if (destroyed) {
            expect(copy.street.target(f.x, 1, 0.1)).toBeUndefined()
            expect(copy.street.target(f.x, 1, 0.1, true)).toBe(f)
            f.echo = false
            expect(copy.street.target(f.x, 1, 0.1, true)).toBeUndefined()
          }
        }
      }
    }
    expect(broken.size).toBeGreaterThan(0)
    expect(live.street).toEqual(new Street(seed))
  }
})
