import { describe, it, expect } from 'vitest'
import * as E from './engine'
import { artists } from './roster'
import * as L from './live'
import { edition } from './edition'
function signed() {
  const g = E.fresh(),
    a = artists[0]
  E.sign(g, a, a.requestedRoyalty, 30, a.requestedAdvance)
  return g
}
describe('Live Tour', () => {
  it('can play every venue and reach 24 stars on a restored save', () => {
    const g = E.restore(JSON.parse(JSON.stringify(signed())))
    const before = E.quote(g, g.team[0], 0).income
    L.venues.forEach((v, i) => {
      expect(L.destination(g)).toBe(i)
      const beat = L.festivalBeat(i)
      expect(beat.style).toBe(v.style)
      const chart = L.chart(i, beat),
        game = L.session(chart, i)
      expect(new Set(chart.map((c) => c.lane)).size).toBe(3)
      expect(chart.length).toBeGreaterThanOrEqual(24)
      for (const c of chart) expect(game.hit(c.lane, c.at)).toBe(2)
      expect(game.score()).toBe(100)
      expect(game.run.maxCombo).toBe(chart.length)
      expect(L.finishSet(g, i, game.score(), '').amount).toBe(3 * L.feePerStar(i))
    })
    expect(L.stars(E.restore(JSON.parse(JSON.stringify(g))))).toBe(24)
    expect(E.quote(g, g.team[0], 0).income).toBe(Math.round(before * 1.24))
  })
  it('counts each cue once and penalizes random taps', () => {
    const game = L.session(
      [
        { at: 1, lane: 1 },
        { at: 2, lane: 2 },
      ],
      0,
    )
    expect(game.hit(1, 1)).toBe(2)
    expect(game.hit(1, 1.1)).toBe(0)
    game.expire(2.4)
    expect(game.run.hits).toBe(1)
    expect(game.run.misses).toBe(1)
    expect(game.run.combo).toBe(0)
    expect(game.score()).toBeLessThan(50)
  })
  it('only rewards improvements, plus one catalog appearance per city', () => {
    const g = signed(),
      a = g.team[0]
    E.publish(g, a.id, 'Quai', L.festivalBeat(0), false, 0, '')
    const t = g.tracks[0],
      cash = g.cash,
      fans = a.fans,
      streams = t.streams
    L.finishSet(g, 0, 50, '')
    L.finishSet(g, 0, 49, t.id)
    expect(a.fans).toBe(fans)
    L.finishSet(g, 0, 75, t.id)
    L.finishSet(g, 0, 75, t.id)
    L.finishSet(g, 0, 56, t.id)
    expect(g.cash).toBe(cash + 2 * L.feePerStar(0))
    expect(a.fans).toBe(fans + L.fanReward(0))
    expect(t.streams).toBe(streams + 8 * L.fanReward(0))
    expect(L.best(g, 0)).toBe(75)
    const copy = E.restore(JSON.parse(JSON.stringify(g)))
    expect(L.finishSet(copy, 0, 92, t.id).newFans).toBe(0)
  })
  it('rejects invalid scores, skipped venues and unknown titles', () => {
    const g = signed()
    expect(() => L.finishSet(g, 1, 100, '')).toThrow()
    expect(() => L.finishSet(g, 0, 100, 'missing')).toThrow()
    expect(() => L.finishSet(g, 0, 101, '')).toThrow()
    expect(() => E.restore({ ...g, live: [0, 80, 0, 0, 0, 0, 0, 0] })).toThrow()
    expect(L.stars(g)).toBe(0)
  })
  it('unlocks an artist specialty through training', () => {
    const g = signed(),
      a = g.team[0]
    expect(L.identity(a)).toBe(0)
    expect(L.gift(a, 0)).toBe(false)
    for (let n = 0; n < 3; n++) E.train(g, a.id, 0)
    expect(L.gift(a, 0)).toBe(true)
    expect(L.gift(a, 1)).toBe(false)
  })
  it('keeps unique artist IDs and all six specialties', () => {
    const group = artists.filter((a) => edition.includes(a.id))
    expect(new Set(edition).size).toBe(edition.length)
    expect(group.length).toBe(edition.length)
    expect(new Set(group.map(L.identity)).size).toBe(6)
  })
})
