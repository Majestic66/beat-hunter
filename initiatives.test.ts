import { it, expect } from 'vitest'
import { fresh, sign, next, restore, book, cities } from './engine'
import { artists } from './roster'
import { answerRequest, discussRequest, finishRequests, inviteRequests } from './initiatives'
import * as B from './empire'
function start() {
  const g = fresh(),
    a = artists[0]
  g.chat.seed = 'initiatives'
  sign(g, a, a.requestedRoyalty, 30, a.requestedAdvance)
  next(g)
  return g
}
it('negotiates a new goal, persists a promise and limits late penalties', () => {
  const g = start(),
    r = g.agenda.open[0]
  expect(discussRequest(g, r.from, 'Quel budget ?')).toBe(true)
  answerRequest(g, r.from, r.created, 'counter')
  expect(r.kind).not.toBe(r.original)
  answerRequest(g, r.from, r.created, 'accept')
  const copy = restore(JSON.parse(JSON.stringify(g)))
  expect(copy.agenda).toEqual(g.agenda)
  copy.day = r.due
  finishRequests(copy)
  finishRequests(copy)
  expect(copy.agenda.past[0].result).toBe('rompu')
  expect(copy.team[0].relationship).toBe(53)
})
it('distinguishes rejection, silence and automatic delegation', () => {
  for (const mode of ['silence', 'decline', 'auto']) {
    const g = start(),
      r = g.agenda.open[0]
    if (mode === 'auto') {
      B.recruit(g, 2)
      g.empire.auto = true
    }
    if (mode === 'decline') answerRequest(g, r.from, r.created, 'decline')
    next(g)
    expect(g.team[0].relationship).toBe(mode === 'silence' ? 58 : 60)
    expect(() => answerRequest(g, r.from, r.created, 'accept')).toThrow()
  }
})
it('credits actual bookings once even without a formal answer', () => {
  const g = start(),
    a = g.team[0],
    r = g.agenda.open[0]
  r.kind = r.original = 'live'
  r.start = 0
  book(g, a.id, [cities[0]], 0)
  finishRequests(g)
  expect(g.agenda.past[0].result).toBe('tenu')
  expect(a.relationship).toBe(66)
  expect(() => answerRequest(g, r.from, r.created, 'claim')).toThrow()
})
it('rotates roles and priorities over a season with no simultaneous duplicate artist', () => {
  const g = start()
  g.team[0].until = 110
  for (let n = 0; n < 75; n++) {
    for (const r of g.agenda.open) answerRequest(g, r.from, r.created, 'decline')
    next(g)
  }
  const past = g.agenda.past
  expect(new Set(past.map((p) => p.kind)).size).toBeGreaterThanOrEqual(5)
  expect(new Set(past.map((p) => p.from)).size).toBeGreaterThanOrEqual(4)
  expect(g.agenda.open.length).toBeLessThanOrEqual(2)
})
it('limits deadline extensions by trust, contract and prior requests', () => {
  for (const trust of [30, 80]) {
    const g = start(),
      r = g.agenda.open[0]
    g.team[0].relationship = trust
    answerRequest(g, r.from, r.created, 'accept')
    const before = r.due
    g.team[0].until = before + 1
    answerRequest(g, r.from, r.created, 'delay')
    expect(r.due).toBe(before + Number(trust === 80))
    expect(() => answerRequest(g, r.from, r.created, 'delay')).toThrow()
  }
})
it('keeps mission credits after reload and counts fulfilled compromises once', () => {
  const g = start(),
    r = g.agenda.open[0]
  g.goals = ['m0', 'm11', 'm49']
  answerRequest(g, r.from, r.created, 'counter')
  answerRequest(g, r.from, r.created, 'accept')
  r.kind = 'audience'
  r.original = 'live'
  r.start = g.team[0].fans
  g.team[0].fans += 300
  finishRequests(g)
  finishRequests(g)
  const restored = restore(JSON.parse(JSON.stringify(g)))
  expect(restored.agenda.completed).toBe(1)
  expect(restored.agenda.compromises).toBe(1)
  expect(restored.goals).toEqual(['m0', 'm11', 'm49'])
})
