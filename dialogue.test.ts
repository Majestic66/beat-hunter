import { it, expect } from 'vitest'
import { fresh, sign, restore } from './engine'
import { artists } from './roster'
import { threads } from './threads'
import { exchange } from './dialogue'
function game(seed: string) {
  const g = fresh(),
    a = artists[0]
  g.chat.seed = seed
  sign(g, a, a.requestedRoyalty, 30, a.requestedAdvance)
  return g
}
it('diversifies requests and delivery dates across careers', () => {
  const games = Array.from({ length: 80 }, (_, i) => game('career-' + i))
  expect(new Set(games.map((g) => g.chat.next)).size).toBe(5)
  expect(new Set(games.map((g) => g.world.mail[0].question)).size).toBeGreaterThan(55)
})
it('persists read receipts without rejecting an undecided request', () => {
  const g = game('abc'),
    t = threads(g)[0]
  expect(t.unread).toBe(true)
  g.chat.seen[t.id] = t.key
  expect(threads(restore(JSON.parse(JSON.stringify(g))))[0]).toMatchObject({ unread: false, pending: true })
  exchange(g, g.team[0])
  expect(threads(g)[0].unread).toBe(true)
})
it('upgrades old saves and bounds history', () => {
  const g = game('abc')
  delete g.chat
  const old = restore(g)
  for (let i = 0; i < 200; i++) exchange(old, old.team[0], 'Un clip ?')
  expect(old.chat.history.length).toBe(180)
  expect(restore(JSON.parse(JSON.stringify(old))).chat).toEqual(old.chat)
})
import { next } from './engine'
import { reply } from './world'
import { expired, manager, rivalId, talk, suggestions } from './dialogue'
it('archives missed decisions, blocks late payouts and lets artists react', () => {
  const g = game('night'),
    id = g.team[0].id
  next(g)
  const balance = g.cash
  expect(g.world.mail.find((m) => m.day === 1).answer).toBe(expired)
  expect(() => reply(g, id, 1, true)).toThrow()
  expect(g.cash).toBe(balance)
  expect(g.chat.history.some((x) => x.id === id && x.topic === 'missed')).toBe(true)
  expect(threads(g).find((t) => t.id === manager).unread).toBe(true)
  next(g)
  expect(threads(g).find((t) => t.id === rivalId(1)).unread).toBe(true)
})
it('keeps the subject after why and resumes a different branch after reload', () => {
  const g = game('film'),
    a = g.team[0]
  exchange(g, a, 'On fait un clip ?')
  exchange(g, a, 'Pourquoi ?')
  const copy = restore(JSON.parse(JSON.stringify(g)))
  const [left, right] = suggestions(copy, a.id, a)
  exchange(g, a, left)
  exchange(copy, a, right)
  expect(g.chat.history.at(-1).text).toContain('hublot')
  expect(copy.chat.history.at(-1).text).toContain('prise')
  expect(g.chat.history.at(-1).stage).toBe(1)
})
it('keeps manager and competitor conversations separate without spending cash', () => {
  const g = game('industry'),
    balance = g.cash
  talk(g, manager, 'Le budget ?')
  talk(g, rivalId(0), 'Un duo ?')
  expect(suggestions(g, manager)[0]).toContain('réserve')
  expect(suggestions(g, rivalId(0))[0]).toContain('Chez')
  expect(g.cash).toBe(balance)
})
it('expires older saves immediately even for previously opened mail', () => {
  const g = game('save')
  g.day = 5
  expect(restore(g).world.mail[0].answer).toBe(expired)
})
import { tourManager } from './dialogue'
it('reacts to the tour schedule and explains a repeated budget question', () => {
  const g = game('show')
  g.bookings.push({ artist: g.team[0].id, city: 'Toulouse', day: 7, fee: 100, income: 120, crowd: 300 })
  talk(g, tourManager, 'Le concert ?')
  expect(g.chat.history.at(-1).text).toContain('Toulouse')
  talk(g, manager, 'Le budget ?')
  talk(g, manager, 'Le budget ?')
  expect(g.chat.history.at(-1).text).toContain('garantit')
  expect(g.chat.history.at(-1).text).not.toContain('en caisse')
})
