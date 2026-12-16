import { describe, it, expect } from 'vitest'
import * as E from './engine'
import { artists, markets } from './roster'
import { beatFor } from './sound'
function campaign() {
  const g = E.fresh()
  for (const a of artists.slice(0, 2)) E.sign(g, a, a.requestedRoyalty, 30, a.requestedAdvance)
  return g
}
describe('Beat Hunter', () => {
  it('shows the actual signing cost in every country', () => {
    expect(new Set(artists.map((a) => a.country)).size).toBe(markets.length)
    expect(artists.length).toBeGreaterThan(950)
    for (const a of artists) {
      expect(E.demand(a, a.requestedRoyalty, 30)).toBe(a.requestedAdvance)
      expect(E.demand(a, 35, 30)).toBeGreaterThan(0)
    }
  })
  it('applies royalties, a collaboration and the promotion once', () => {
    const g = campaign(),
      [a, b] = g.team
    g.promo = 20
    E.publish(g, a.id, 'Soleil', beatFor(a.name, a.genre), false, 0, b.id)
    const t = g.tracks[0]
    expect(t.share).toBeCloseTo(1 - (a.requestedRoyalty + b.requestedRoyalty) / 100)
    expect(t.feat).toBe(b.id)
    expect(g.promo).toBe(0)
    const before = t.streams
    E.next(g)
    expect(t.streams).toBeGreaterThan(before)
    expect(() => E.publish(g, a.id, 'soleil', t.beat, false, 0, '')).toThrow()
    expect(E.restore(JSON.parse(JSON.stringify(g)))).toEqual(g)
  })
  it('books consecutive dates without overlap, pays once and accounts for fatigue', () => {
    const g = campaign(),
      a = g.team[0]
    E.book(g, a.id, ['Lyon', 'Toulouse'], 0)
    E.book(g, a.id, ['Paris'], 0)
    expect(g.bookings.map((b) => b.day)).toEqual([2, 3, 4])
    a.energy = 0
    const income = g.bookings[0].income
    E.next(g)
    expect(g.income).toBe(Math.round(income * 0.75))
    E.next(g)
    E.next(g)
    E.next(g)
    expect(a.shows).toBe(3)
    expect(g.bookings.length).toBe(0)
  })
  it('does not spend beyond a contract and retains progression after renewal', () => {
    const g = campaign(),
      a = g.team[0]
    E.train(g, a.id, 0)
    g.day = 30
    const cash = g.cash
    expect(() => E.book(g, a.id, ['Rio'], 1)).toThrow()
    expect(g.cash).toBe(cash)
    E.next(g)
    expect(() => E.train(g, a.id, 0)).toThrow()
    E.sign(g, a, a.requestedRoyalty, 30, a.requestedAdvance)
    expect(g.team).toHaveLength(2)
    expect(a.skills[0].experience).toBeGreaterThan(0)
    expect(E.active(g, a)).toBe(true)
  })
  it('limits each time-sensitive offer to one choice', () => {
    const g = campaign(),
      a = g.team[0]
    E.next(g)
    E.next(g)
    const before = a.fans,
      offer = E.opportunity(g)!
    E.decide(g, a.id, true)
    expect(a.fans).toBe(before + offer.audience)
    expect(() => E.decide(g, a.id, false)).toThrow()
  })
  it('imports a previous slot without modifying its contents and rejects invalid beats', () => {
    const old = {
      gameState: {
        day: 10,
        labelName: 'Original',
        budget: 5000,
        equipment: [{}],
        signedArtists: [
          {
            name: 'Clara Luneau',
            id: 'legacy',
            country: 'France',
            genre: 'Pop',
            releaseHistory: [{ id: 'one', songTitle: 'Premier titre' }],
          },
        ],
      },
    }
    const original = JSON.stringify(old)
    const g = E.restore(old)
    expect(JSON.stringify(old)).toBe(original)
    expect(g.team[0].until).toBe(39)
    expect(g.tracks[0].name).toBe('Premier titre')
    g.tracks[0].beat.bpm = -1
    expect(() => E.restore(g)).toThrow()
  })
})
