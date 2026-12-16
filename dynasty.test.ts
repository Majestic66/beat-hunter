import { it, expect } from 'vitest'
import * as E from './engine'
import * as D from './dynasty'
import * as I from './industry'
import * as S from './social'
import * as V from './soul'
import { artists } from './roster'
import { cases } from './episodes'
function start() {
  const g = E.fresh()
  for (const a of artists.slice(0, 2)) E.sign(g, a, a.requestedRoyalty, 30, a.requestedAdvance)
  return g
}
it('ages, honors outstanding contracts and renews generations', () => {
  const g = start(),
    a = g.team[0]
  a.age = D.limit(a) - 1
  a.until = 62
  g.day = 60
  E.next(g)
  expect(a.age).toBe(D.limit(a))
  expect(D.retired(g, a.id)).toBe(false)
  const t = D.wave(g)[0]
  E.sign(g, t, t.requestedRoyalty, 30, t.requestedAdvance)
  expect(D.wave(g)).toHaveLength(3)
  E.next(g)
  E.next(g)
  expect(D.retired(g, a.id)).toBe(true)
  expect(() => E.sign(g, a, 20, 30, 200000)).toThrow()
  expect(E.restore(JSON.parse(JSON.stringify(g))).team[2].id).toBe(t.id)
})
it('blocks bankrupt labels and reopens them after two weeks', () => {
  const g = start()
  const l = g.world.labels[1]
  l.budget = 0
  D.finance(g)
  expect(I.roster(g, 1)).toHaveLength(0)
  expect(() => S.sell(g, g.team[0].id, 1)).toThrow()
  for (let n = 0; n < 14; n++) E.next(g)
  expect(l.budget).toBeGreaterThan(0)
  expect(I.roster(g, 1).length).toBeGreaterThan(0)
})
it('resolves personal tensions', () => {
  const g = start(),
    [a, b] = g.team
  a.fans = 1e6
  g.day = 6
  E.next(g)
  const c = S.chemistry(g, a, b)
  expect(D.bond(g, a.id, b.id)).toBeLessThan(-25)
  D.mediate(g, a.id, b.id)
  expect(S.chemistry(g, a, b)).toBeGreaterThan(c)
})
it('rotates 150 distinct situations through a save', () => {
  expect(new Set(cases.flat()).size).toBe(150)
  let g = start()
  g.team[0].until = 1100
  g.day = 2
  const seen = new Set()
  for (let n = 0; n < 150; n++) {
    const item = V.nextStory(g)
    seen.add(item.lines[1])
    V.answer(g, false)
    g.day += 3
    V.resolve(g)
    g.day += 2
    if (n === 70) g = E.restore(JSON.parse(JSON.stringify(g)))
  }
  expect(seen.size).toBe(150)
})
import { beatFor } from './sound'
it('separates EP and free mixtape from full album credits', () => {
  const g = start(),
    a = g.team[0],
    b = beatFor('Beat', 'Pop')
  E.publish(g, a.id, 'Short', b, true, 0, '', undefined, I.sides(b, 'Short').slice(0, 2), 'EP')
  E.publish(g, a.id, 'Tape', b, true, 0, '', undefined, I.sides(b, 'Tape'), 'Mixtape')
  expect(g.tracks).toHaveLength(10)
  expect(g.tracks[0].income).toBe(0)
  expect(S.releasesSince(g, 0)).toBe(2)
  expect(g.tracks.some((t) => t.album)).toBe(false)
})
it('protects retirement from auto renewal and ends alliances on bankruptcy', () => {
  const g = start(),
    a = g.team[0]
  g.day = 29
  a.age = D.limit(a)
  g.empire = B.empty()
  B.recruit(g, 2)
  g.empire.auto = true
  D.alliance(g, 0)
  g.world.labels[0].budget = 0
  D.finance(g)
  expect(D.allied(g)).toBeUndefined()
  E.next(g)
  E.next(g)
  expect(D.retired(g, a.id)).toBe(true)
})
import * as B from './empire'
it('charges delayed credit once, creates a persistent duo', () => {
  const g = start(),
    [a, b] = g.team
  D.borrow(g)
  D.reschedule(g)
  expect(() => D.reschedule(g)).toThrow()
  for (let n = 0; n < 4; n++) E.next(g)
  expect(g.dynasty.loan).toBe(53000)
  D.mediate(g, a.id, b.id)
  D.form(g, a.id, b.id, 'Orage')
  expect(D.group(E.restore(JSON.parse(JSON.stringify(g))), b.id, a.id)).toBe('Orage')
})
it('makes exhaustion and a refused contract temporary', () => {
  const g = start(),
    a = g.team[0]
  for (let n = 0; n < 3; n++) {
    a.energy = 0
    E.next(g)
  }
  expect(() => E.train(g, a.id, 0)).toThrow()
  E.next(g)
  E.next(g)
  E.train(g, a.id, 0)
  a.relationship = 20
  a.until = g.day
  E.next(g)
  expect(() => E.sign(g, a, a.requestedRoyalty, 30, a.requestedAdvance)).toThrow()
  for (let n = 0; n < 14; n++) E.next(g)
  E.sign(g, a, a.requestedRoyalty, 30, a.requestedAdvance)
  expect(a.relationship).toBe(45)
})
