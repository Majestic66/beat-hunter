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
