import { it, expect } from 'vitest'
import * as E from './engine'
import * as V from './soul'
import * as L from './legacy'
import * as S from './social'
import * as D from './dynasty'
import { artists } from './roster'
import { beatFor } from './sound'
function start() {
  const g = E.fresh()
  for (const a of artists.slice(0, 2)) E.sign(g, a, a.requestedRoyalty, 30, a.requestedAdvance)
  E.next(g)
  return g
}
it('recalls a private conversation after seven days across reloads exactly once', () => {
  let g = start()
  V.answer(g, false)
  for (let i = 0; i < 10; i++) E.next(g)
  g = E.restore(JSON.parse(JSON.stringify(g)))
  const e = g.memories.echoes[0]
  expect(e.day).toBe(g.day)
  expect(e.outcome).toBe('quiet')
  const cash = g.cash
  L.respond(g, e.artist, e.day, 0)
  expect(g.cash).toBe(cash - 2000)
  expect(() => L.respond(g, e.artist, e.day, 0)).toThrow()
})
it('distinguishes a broken promise from a successful performance and expires both', () => {
  for (const success of [false, true]) {
    const g = start()
    V.journal(g).seed = 0
    V.answer(g, true)
    if (success) E.book(g, g.team[0].id, ['Paris'], 0)
    for (let n = 0; n < 10; n++) E.next(g)
    expect(g.memories.echoes[0].outcome).toBe(success ? 'win' : 'miss')
    for (let n = 0; n < 4; n++) E.next(g)
    expect(g.memories.echoes).toHaveLength(0)
  }
})
it('keeps new artist and mentor linked across season boundary and reload', () => {
  let g = start()
  const a = g.team[0]
  a.age = D.limit(a)
  a.until = 2
  E.next(g)
  g.day = 28
  const t = artists[2]
  E.sign(g, t, t.requestedRoyalty, 30, t.requestedAdvance)
  L.mentor(g, a.id, t.id)
  expect(() => S.sell(g, t.id, 0)).toThrow()
  E.publish(g, t.id, 'Transmission', beatFor('Passage', 'Pop'), false, 0, '')
  g = E.restore(JSON.parse(JSON.stringify(g)))
  for (let n = 0; n < 7; n++) E.next(g)
  expect(g.memories.trained).toEqual([t.id])
  expect(() => L.mentor(g, a.id, t.id)).toThrow()
})
