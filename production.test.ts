import { it, expect } from 'vitest'
import * as E from './engine'
import * as P from './production'
import { artists } from './roster'
import { beatFor } from './sound'
function setup() {
  const g = E.fresh(),
    [lead, guest] = artists
  E.sign(g, lead, lead.requestedRoyalty, 30, lead.requestedAdvance)
  const price = P.ask(g, lead, guest, 10)
  const release = (fee: number) =>
    E.publish(g, lead.id, 'Night', beatFor(lead.name, lead.genre), false, 0, guest.id, {
      id: guest.id,
      fee,
      royalty: 10,
    })
  return { g, lead, guest, price, release }
}
it('negotiates an external feature and preserves artist data', () => {
  const { g, lead, guest, price, release } = setup()
  const copy = structuredClone(guest),
    before = g.cash
  expect(() => release(price - 500)).toThrow()
  expect(g.cash).toBe(before)
  expect(P.ask(g, lead, guest, 15)).toBeLessThan(price)
  release(price)
  expect(g.cash).toBe(before - price - 12000 + g.tracks[0].income)
  expect(g.tracks[0].share).toBeCloseTo(1 - (lead.requestedRoyalty + 10) / 100)
  expect(g.tracks[0].beat.duet).toBeTruthy()
  expect(g.team).toHaveLength(1)
  expect(guest).toEqual(copy)
  expect(P.ask(g, lead, guest, 10)).toBeLessThan(price)
})
it('prevents double shoots and caps the campaign at seven days', () => {
  const { g, release, price } = setup()
  release(price)
  const t = g.tracks[0]
  P.shoot(g, t.id, 2, 1)
  const first = t.clip!.views
  expect(() => P.shoot(g, t.id, 0, 0)).toThrow()
  for (let n = 0; n < 6; n++) E.next(g)
  const total = t.clip!.views
  expect(total).toBeGreaterThan(first)
  E.next(g)
  expect(t.clip!.views).toBe(total)
  expect(E.restore(JSON.parse(JSON.stringify(g)))).toEqual(g)
})
