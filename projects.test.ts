import { it, expect, vi, afterEach } from 'vitest'
import * as E from './engine'
import * as P from './projects'
import { sell } from './social'
import { artists } from './roster'
import { beatFor } from './sound'
import { advice, deadlines, overnight, suggestTitle, draftFromMessage } from './guidance'
import { context } from './persona'
import { manager } from './dialogue'
import { reply } from './world'

const reload = (g: E.Game) => E.restore(JSON.parse(JSON.stringify(g)))
function campaign() {
  const g = E.fresh()
  g.chat.seed = 'projects'
  for (const a of artists.slice(0, 3)) E.sign(g, a, a.requestedRoyalty, 30, a.requestedAdvance)
  const [a, b, c] = g.team
  const beat = beatFor(a.name, a.genre)
  E.publish(g, a.id, 'Intro', beat, false, 0, '')
  return { g, a, b, c, beat }
}
function advance(g: E.Game, to: number) {
  while (g.day < to) E.next(g)
}
afterEach(() => {
  vi.restoreAllMocks()
})

it('only accepts projects that fit the contract, rejects concurrent projects and protects the lead from transfers', () => {
  const { g, a, b } = campaign()
  expect(() => P.begin(g, b.id, 'stage')).toThrow()
  a.until = 6
  expect(P.eligible(g)).toHaveLength(0)
  a.until = 7
  P.begin(g, a.id, 'stage')
  expect(() => P.begin(g, a.id, 'duo')).toThrow()
  expect(() => sell(g, a.id, 0)).toThrow()
  expect(reload(g)).toEqual(g)
  expect(() => P.choose(g, 'partner')).toThrow()
  advance(g, 8)
  expect(g.projects.history[0].won).toBe(false)
  expect(reload(g).projects.history).toHaveLength(1)
})
it('counts performances, allows the partner choice once and retains an earned bonus through a new project', () => {
  const { g, a } = campaign()
  E.book(g, a.id, ['Paris', 'Lyon'], 0)
  P.begin(g, a.id, 'stage')
  expect(P.progress(g).count).toBe(0)
  expect(P.progress(g).booked).toBe(2)
  advance(g, 4)
  const copy = reload(g)
  expect(P.progress(copy).decision).toBe(true)
  expect(P.progress(copy).ready).toBe(true)
  P.choose(copy, 'partner')
  expect(P.progress(copy).ready).toBe(false)
  expect(() => P.choose(copy, 'indie')).toThrow()
  E.book(copy, a.id, ['Toulouse'], 0)
  advance(copy, 7)
  const last = reload(copy)
  E.next(copy)
  expect(copy.projects.history[0]).toMatchObject({ choice: 'partner', count: 3, target: 3, won: true })
  expect(copy.team[0].fans - last.team[0].fans).toBeGreaterThanOrEqual(5000)
  expect(overnight(last, copy).notes.join(' ')).toContain('billetterie')
  expect(P.rank(copy, 'stage')).toBe(1)
  expect(P.targetFor(copy, 'stage')).toBe(3)
  expect(advice(copy, a.id, 'Notre dernier projet ?')).toContain('J7')
  E.next(copy)
  expect(copy.projects.history).toHaveLength(1)
  P.begin(copy, a.id, 'stage')
  expect(P.progress(copy).count).toBe(0)
  expect(reload(copy)).toEqual(copy)
})
it('counts unique days after the decision, not a prior song, album sides or another artist', () => {
  const { g, a, b, beat } = campaign()
  P.begin(g, a.id, 'studio')
  E.publish(g, b.id, 'Pas moi', beat, false, 0, '')
  expect(P.progress(g).count).toBe(0)
  E.publish(g, a.id, 'Un album', beat, true, 0, '')
  expect(P.progress(g).count).toBe(1)
  advance(g, 7)
  expect(deadlines(g).some((d) => d.title.includes('Journal sonore'))).toBe(true)
  expect(() => P.choose(g, 'partner')).toThrow()
  E.publish(g, a.id, 'Dernière minute', beat, false, 0, '')
  expect(P.progress(g).ready).toBe(true)
  expect(deadlines(g).some((d) => d.title.includes('Journal sonore'))).toBe(false)
  E.next(g)
  expect(g.projects.history[0]).toMatchObject({ choice: 'indie', count: 2, target: 2, won: true })
})
it('counts unique collaborators and limits the project context to its artist and management', () => {
  const { g, a, b, c, beat } = campaign()
  P.begin(g, a.id, 'duo')
  E.publish(g, a.id, 'Premier', beat, false, 0, b.id)
  E.publish(g, a.id, 'Même partenaire', beat, false, 0, b.id)
  expect(P.progress(g).count).toBe(1)
  expect(context(g, c.id, 'Notre projet ?').facts.projet).toBeUndefined()
  expect(context(g, manager, 'Notre projet ?').facts.projet.réalisé).toBe(1)
  expect(advice(g, a.id, 'Notre projet ?')).toContain('objectif')
  advance(g, 4)
  P.choose(g, 'partner')
  E.publish(g, a.id, 'Autre duo', beat, false, 0, c.id)
  advance(g, 8)
  expect(g.projects.wins.duo).toBe(1)
})
it('gives a trusted artist a paid compromise once with no permanent reward', () => {
  const { g, a } = campaign()
  P.begin(g, a.id, 'stage')
  advance(g, 4)
  a.relationship = 69
  expect(() => P.choose(g, 'light')).toThrow()
  a.relationship = 70
  g.cash = P.lightCost - 1
  expect(() => P.choose(g, 'light')).toThrow()
  g.cash += 3000
  P.choose(g, 'light')
  expect(g.cash).toBe(2999)
  expect(() => P.choose(g, 'light')).toThrow()
  E.book(g, a.id, ['Paris'], 0)
  const copy = reload(g)
  advance(copy, 8)
  expect(copy.projects.history[0]).toMatchObject({ target: 1, choice: 'light', won: true })
  expect(copy.projects.wins.stage).toBe(0)
  expect(reload(copy)).toEqual(copy)
})
it('applies exactly one trust loss for an unmet stretch goal and remembers it after reload', () => {
  const { g, a } = campaign()
  P.begin(g, a.id, 'stage')
  advance(g, 4)
  P.choose(g, 'partner')
  advance(g, 7)
  g.agenda.open = []
  a.relationship = 65
  E.next(g)
  expect(a.relationship).toBe(53)
  expect(reload(g).projects.history[0]).toMatchObject({ won: false, choice: 'partner' })
  expect(P.rank(g, 'stage')).toBe(0)
})
it('uses actual capped level bonuses in previews, launch quality and listens', () => {
  vi.spyOn(Math, 'random').mockReturnValue(0.25)
  const { g, a, b, beat } = campaign()
  const boosted = reload(g)
  boosted.projects = { wins: { studio: 3, stage: 20, duo: 3 }, history: [] }
  const base = E.quote(g, a, 0)
  expect(E.quote(boosted, a, 0).income).toBeCloseTo(base.income * 1.12, -1)
  const duet = reload(g)
  duet.projects = { wins: { stage: 0, studio: 0, duo: 3 }, history: [] }
  for (const s of [g, boosted, duet]) E.publish(s, a.id, 'Deux', beat, false, 0, b.id)
  expect(boosted.tracks[0].score).toBe(Math.min(100, g.tracks[0].score + 3))
  expect(duet.tracks[0].streams).toBeCloseTo(g.tracks[0].streams * 1.18, -1)
})
it('does not silently corrupt saves or award a duplicate claim', () => {
  const { g, a } = campaign()
  expect(reload(g).projects).toBeUndefined()
  const original = g.cash
  expect(() => E.collectMissions(g, [0, 0])).toThrow()
  expect(() => E.collectMissions(g, [0, 2])).toThrow()
  expect(g.cash).toBe(original)
  E.collectMissions(g, [0, 1])
  expect(g.cash).toBe(original + 25000)
  expect(() => E.collectMissions(g, [0])).toThrow()
  P.begin(g, a.id, 'stage')
  for (const bad of [
    { path: '__proto__' },
    { start: -1 },
    { id: 'missing' },
    { tier: 2 },
    { baseline: 1e6 },
    { choice: 'partner' },
  ]) {
    const copy = structuredClone(g)
    Object.assign(copy.projects.active, bad)
    expect(() => reload(copy)).toThrow()
  }
})
it('gives specific advice offline and updates reminders as soon as the player acts', () => {
  const { g, a } = campaign()
  const prev = structuredClone(g)
  expect(deadlines(g).some((d) => d.id === a.id)).toBe(true)
  expect(advice(g, a.id, 'Tu me conseilles quoi ?')).toContain('attente')
  expect(g).toEqual(prev)
  reply(g, a.id, g.day, false)
  expect(deadlines(g).some((d) => d.id === a.id)).toBe(false)
  E.book(g, a.id, ['Toulouse'], 0)
  expect(advice(g, a.id, 'On fait quoi ?')).toContain('Toulouse')
  const title = suggestTitle(g, a.id, '')
  expect(suggestTitle(g, a.id, title)).not.toBe(title)
})
it('plays 30 consecutive weeks including renewals, seasonal awards and limited history', () => {
  let { g, a } = campaign()
  g.cash = 1e7
  for (let week = 0; week < 30; week++) {
    const lead = g.team[0]
    if (lead.until < g.day) {
      E.sign(g, lead, lead.requestedRoyalty, 30, lead.requestedAdvance)
    }
    if (lead.until < g.day + 6) {
      lead.relationship = 80
      advance(g, lead.until + 1)
      E.sign(g, lead, lead.requestedRoyalty, 30, lead.requestedAdvance)
    }
    P.begin(g, a.id, 'stage')
    const n = P.targetFor(g, 'stage')
    E.book(g, a.id, E.cities.slice(0, n), 0)
    for (let d = 0; d < 7; d++) {
      E.next(g)
      g = reload(g)
    }
  }
  expect(g.day).toBeGreaterThan(210)
  expect(g.projects.history).toHaveLength(24)
  expect(g.projects.wins.stage).toBe(30)
  expect(P.rank(g, 'stage')).toBe(3)
  expect(g.honors.awards.length).toBeGreaterThanOrEqual(7)
})
it('converts an informal city or duet request to an accurate draft, without booking or paying', () => {
  const { g, a, b } = campaign()
  const snapshot = structuredClone(g)
  const date = draftFromMessage(g, a.id, 'Ça te dit de jouer à Toulouse ?')
  const quote = E.quote(g, a, 0, 'Toulouse')
  expect(date.city).toBe('Toulouse')
  expect(date.line).toContain(E.money(quote.income - quote.fee))
  expect(draftFromMessage(g, manager, 'Une date à Montreal avec ' + b.name + ' ?')).toMatchObject({
    city: 'Montréal',
    artist: b.id,
  })
  expect(draftFromMessage(g, a.id, 'Un feat avec ' + b.name + ' ?')).toMatchObject({
    partner: b.id,
    artist: a.id,
  })
  expect(draftFromMessage(g, a.id, 'Un concert à Kyoto ?')).toBeUndefined()
  expect(g).toEqual(snapshot)
  E.book(g, a.id, ['Toulouse'], 0)
  expect(draftFromMessage(g, a.id, 'Un concert à Toulouse ?').page).toBe('Calendrier')
})
