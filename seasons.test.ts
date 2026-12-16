import { it, expect } from 'vitest'
import * as E from './engine'
import * as I from './industry'
import { artists } from './roster'
import { beatFor } from './sound'
function campaign() {
  const g = E.fresh(),
    a = artists[0]
  E.sign(g, a, a.requestedRoyalty, 30, a.requestedAdvance)
  const b = beatFor(a.name, a.genre)
  E.publish(g, a.id, 'Clair de lune', b, true, 0, '')
  return g
}
it('allocates album earnings across independent songs and charts a week', () => {
  const g = campaign()
  expect(g.tracks).toHaveLength(7)
  expect(new Set(g.tracks.map((t) => t.beat.seed)).size).toBe(7)
  expect(E.sum(g.tracks.map((t) => t.income))).toBe(g.income)
  expect(I.charts(g)).toHaveLength(100)
  const old = structuredClone(g)
  for (let i = 0; i < 7; i++) E.next(g)
  I.ledger(old, g, 'Semaine')
  expect(Object.keys(g.industry!.previous)).toHaveLength(100)
  expect(g.industry!.opening + g.industry!.earned - g.industry!.spent).toBe(g.cash)
  expect(E.restore(JSON.parse(JSON.stringify(g))).tracks).toHaveLength(7)
})
it('adapts forecasts by city and ticket price', () => {
  const g = campaign(),
    a = g.team[0]
  expect(E.quote(g, a, 2, 'Paris').crowd).toBeGreaterThan(E.quote(g, a, 2, 'Lagos').crowd)
  expect(E.quote(g, a, 2, 'Paris', 80).crowd).toBeGreaterThan(E.quote(g, a, 2, 'Paris', 120).crowd)
})
import * as S from './social'
it('settles a partnership and interview once and transfers a real contract', () => {
  const g = campaign(),
    a = g.team[0]
  const newcomer = I.roster(g, 0)[0]
  E.buy(g, newcomer.id, 0)
  expect(() => E.buy(g, newcomer.id, 0)).toThrow()
  S.partner(g, 0)
  S.interview(g, a.id, true)
  E.book(g, a.id, ['Paris'], 0)
  E.publish(g, newcomer.id, 'Duo', g.tracks[0].beat, false, 0, '')
  for (let i = 0; i < 4; i++) E.next(g)
  expect(g.life?.story).toBeUndefined()
  expect(g.life?.sponsor).toBeUndefined()
  S.sell(g, newcomer.id, 0)
  expect(I.roster(g, 0)[0].id).toBe(newcomer.id)
  expect(() => S.sell(g, newcomer.id, 0)).toThrow()
  expect(E.restore(JSON.parse(JSON.stringify(g))).tracks.length).toBe(8)
})
import * as H from './honors'
it('makes awards permanent and never pays twice', () => {
  const g = campaign()
  g.day = 30
  g.tracks[0].score = 100
  H.finish(g)
  const balance = g.cash
  H.finish(g)
  expect(g.cash).toBe(balance)
  expect(g.honors?.awards[0].winners.some((w) => w.mine)).toBe(true)
})
it('can start from nothing, issue a single and finish the 100 day mode', () => {
  const g = E.career('Club', 2)
  expect(g.cash).toBe(5000)
  E.publish(g, g.team[0].id, 'Test', beatFor('Test', 'Pop'), false, 0, '')
  expect(g.tracks).toHaveLength(1)
  const d = E.career('Test', 3)
  for (let n = 0; n < 100; n++) E.next(d)
  expect(d.honors?.score).toBeGreaterThan(0)
  expect(d.honors?.awards).toHaveLength(3)
})
import * as B from './empire'
it('settles payroll, merchandise, international reach and an exclusive festival', () => {
  const g = campaign(),
    a = g.team[0]
  B.upgrade(g)
  B.recruit(g, 0)
  B.order(g, 1)
  B.branch(g, 'France')
  B.festival(g, 'Garonne', [a.id], 'France', 35)
  expect(() => E.book(g, a.id, ['Paris', 'Lyon', 'Berlin'], 0)).toThrow()
  E.next(g)
  E.next(g)
  E.next(g)
  expect(g.empire?.festival).toBeUndefined()
  expect(a.shows).toBe(1)
  expect(g.empire!.sold[1]).toBeGreaterThan(0)
  expect(g.industry!.local.France).toBe(3)
  B.fund(g)
  expect(() => B.fund(g)).toThrow()
  const old = structuredClone(g)
  S.credit(g, 20000)
  B.dividend(old, g)
  expect(g.empire?.debt).toBe(127000)
})
it('keeps a full year of label activity balanced and playable after reload', () => {
  const g = E.career('Le Club', 1)
  const artist = artists[0]
  function run(fn: () => unknown) {
    const before = { ...g }
    fn()
    B.dividend(before, g)
    I.ledger(before, g, 'Test')
    expect(g.cash).toBeGreaterThanOrEqual(0)
    expect(g.industry!.opening + g.industry!.earned - g.industry!.spent).toBe(g.cash)
  }
  run(() => E.sign(g, artist, artist.requestedRoyalty, 30, artist.requestedAdvance))
  run(() => B.upgrade(g))
  run(() => B.upgrade(g))
  run(() => B.recruit(g, 2))
  run(() => B.recruit(g, 3))
  run(() => B.acquire(g, 0))
  run(() => B.branch(g, 'France'))
  g.empire!.auto = true
  g.empire!.restock = true
  for (let n = 0; n < 365; n++) {
    if (n % 14 === 0)
      run(() => E.publish(g, artist.id, 'Saison ' + n, beatFor('Saison ' + n, artist.genre), true, 0, ''))
    if (n % 3 === 0) run(() => E.book(g, artist.id, [E.cities[n % 12]], 0))
    run(() => E.next(g))
  }
  const restored = E.restore(JSON.parse(JSON.stringify(g)))
  expect(restored.day).toBe(366)
  expect(restored.team[0].until).toBeGreaterThanOrEqual(366)
  expect(restored.honors?.awards.length).toBe(12)
  expect(restored.industry?.ledger.length).toBe(500)
  expect(restored.industry?.hits.length).toBe(140)
  expect(restored.tracks.length).toBe(189)
  expect(I.charts(restored).length).toBe(100)
  expect(JSON.stringify(restored).length).toBeLessThan(1500000)
})
it('rejects broken album links, incomplete ceremonies and invalid team assignments', () => {
  const g = campaign()
  g.tracks[0].artist = 'missing'
  expect(() => E.restore(g)).toThrow()
  g.tracks[0].artist = g.team[0].id
  g.day = 30
  H.finish(g)
  g.honors!.awards[0].winners.pop()
  expect(() => E.restore(g)).toThrow()
  g.honors!.awards = []
  B.office(g).staff = [2, 2]
  expect(() => E.restore(g)).toThrow()
})
it('uses each city forecast and the chosen ticket for actual dates and payouts', () => {
  const g = E.fresh()
  const a = artists[0]
  E.sign(g, a, a.requestedRoyalty, 30, a.requestedAdvance)
  const route = ['Lagos', 'Paris']
  const dates = route.map((city) => E.quote(g, g.team[0], 2, city, 120))
  E.book(g, a.id, route, 2, 120)
  expect(g.bookings.map((b) => b.income)).toEqual(dates.map((q) => q.income))
  expect(g.bookings.map((b) => b.crowd)).toEqual(dates.map((q) => q.crowd))
  const prev = g.cash
  E.next(g)
  E.next(g)
  expect(g.cash - prev).toBe(dates[0].income + dates[1].income)
})
