import { it, expect } from 'vitest'
import * as E from './engine'
import * as S from './social'
import * as B from './empire'
import { artists } from './roster'
import { beatFor } from './sound'
function start() {
  const g = E.fresh(),
    a = artists[0]
  E.sign(g, a, a.requestedRoyalty, 30, a.requestedAdvance)
  return g
}
it('counts active fans, distinct releases and keeps affordable employees', () => {
  const g = start(),
    a = g.team[0]
  S.partner(g, 2)
  E.publish(g, a.id, 'A', beatFor('A', 'Pop'), true, 0, '')
  E.next(g)
  expect(g.life.sponsor).toBeDefined()
  B.upgrade(g)
  B.recruit(g, 0)
  B.recruit(g, 1)
  g.cash = 450
  B.operate(g)
  expect(g.empire.staff).toEqual([0])
  g.day = 31
  expect(E.fans(g)).toBe(0)
})
import * as V from './soul'
it('settles rival offers at the displayed price once', () => {
  const g = start(),
    a = artists[1]
  E.sign(g, a, a.requestedRoyalty, 30, a.requestedAdvance)
  const b = V.bids(g)[0],
    cash = g.cash,
    l = g.world.labels[b.i],
    budget = l.budget
  V.deal(g, b.i, b.a.id, b.price)
  expect(g.cash - cash).toBe(b.price)
  expect(budget - l.budget).toBe(b.price)
  expect(() => V.deal(g, b.i, b.a.id, b.price)).toThrow()
})
it('remembers a promise across reloads and settles once', () => {
  let g = start()
  E.next(g)
  V.answer(g, false)
  g = E.restore(JSON.parse(JSON.stringify(g)))
  for (let i = 0; i < 4; i++) E.next(g)
  expect(g.journal.entries).toHaveLength(1)
  expect(g.journal.pending).toBeUndefined()
})
it('limits a launch window to one release', () => {
  const g = start(),
    id = g.team[0].id
  V.launch(g, id)
  E.next(g)
  V.tease(g)
  expect(() => V.tease(g)).toThrow()
  E.next(g)
  E.next(g)
  expect(V.bonus(g, id)).toBe(0.55)
  E.publish(g, id, 'A', beatFor('A', 'Pop'), false, 0, '')
  expect(V.bonus(g, id)).toBe(0)
})
it('limits skill points to seasons and applies business training', () => {
  const g = start()
  g.day = 30
  E.next(g)
  V.train(g, 1)
  expect(E.cost(g, true, 0)).toBe(50440)
  expect(() => V.train(g, 1)).toThrow()
})
it('preserves previous records without duplicating money or artists', () => {
  const g = start()
  g.day = 30
  E.next(g)
  const n = E.successor(g, 'Nouveau')
  expect(n.team.length).toBe(0)
  expect(n.cash).toBe(E.fresh().cash)
  expect(E.restore(n).heritage[0]).toContain(g.label)
})
