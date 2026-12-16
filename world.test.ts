import { it, expect } from 'vitest'
import * as E from './engine'
import * as W from './world'
import { artists } from './roster'
import { beatFor } from './sound'
function start() {
  const g = E.fresh(),
    a = artists[0]
  E.sign(g, a, a.requestedRoyalty, 30, a.requestedAdvance)
  return g
}
it('keeps 80 unique goals with 13 reachable ranks', () => {
  expect(E.goals).toHaveLength(80)
  expect(new Set(E.goals.map((t) => t[0])).size).toBe(80)
  expect(W.gates.at(-1)).toBe(E.goals.length)
  expect(W.titles.length).toBe(W.gates.length)
  const g = E.fresh()
  W.gates.forEach((value, i) => {
    g.goals = E.goals.slice(0, value).map((_, k) => 'm' + k)
    expect(W.level(g)).toBe(i + 1)
  })
})
it('restores legacy careers and runs rivals without repeating recent offers', () => {
  const g = start()
  delete g.world
  const s = E.restore(JSON.parse(JSON.stringify(g)))
  for (let i = 0; i < 27; i++) {
    E.next(s)
    if (s.day % 3 === 0) expect(E.opportunity(s)?.title).toBeTruthy()
    expect(new Set(s.world!.offers).size).toBe(s.world!.offers.length)
  }
  expect(s.world!.labels.every((l) => l.budget >= 0 && l.action !== 'Prépare sa saison')).toBe(true)
  expect(E.restore(JSON.parse(JSON.stringify(s)))).toEqual(s)
})
it('does not duplicate message rewards', () => {
  const g = start(),
    a = g.team[0],
    fans = a.fans,
    boost = W.audience(a)
  W.reply(g, a.id, 1, true)
  expect(a.fans).toBe(fans + boost)
  expect(() => W.reply(g, a.id, 1, false)).toThrow()
  expect(W.trust(a)).toBe(70)
})
it('announces new certifications only once', () => {
  const g = start(),
    a = g.team[0]
  E.publish(g, a.id, 'Pulse', beatFor(a.name, a.genre), false, 0, '')
  g.tracks[0].streams = 999999
  const copy = structuredClone(g)
  g.tracks[0].streams++
  expect(W.celebrate(copy, g)).toContain('Disque Or')
  expect(W.celebrate(g, g)).toBeUndefined()
  expect(W.medal(2e7)).toBe(5)
})
