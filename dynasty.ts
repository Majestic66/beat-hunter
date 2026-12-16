import type { Game } from './engine'
import { artists, hash, Artist } from './roster'
import * as W from './world'
export type Dynasty = {
  fatigue?: Record<string, number>
  breaks?: Record<string, number>
  leave?: Record<string, number>
  groups?: Record<string, string>
  partner?: { i: number; end: number }
  retired: Record<string, number>
  bonds: Record<string, number>
  closed: number[]
  history: string[]
  playlist: string[]
  saved: string[]
  dues: number
  loan: number
}
export function state(g: Game): Dynasty {
  return (g.dynasty ??= {
    retired: {},
    bonds: {},
    closed: [0, 0, 0, 0, 0],
    history: [],
    playlist: [],
    saved: [],
    dues: 0,
    loan: 0,
  })
}
export const closed = (g: Game, i: number) => (g.dynasty?.closed[i] || 0) > g.day
export const retired = (g: Game, id: string) => !!g.dynasty?.retired[id]
export const limit = (a: Artist) => 55 + (hash(a.id) % 11)
export const face = (id: string) => (id.startsWith('wave:') ? id.split(':')[2] : id)
const names = [
  'Iro',
  'June',
  'Sora',
  'Ori',
  'Sia',
  'Nilo',
  'Milo',
  'Yuna',
  'Ama',
  'Noor',
  'Ari',
  'Sam',
  'Lua',
  'Jo',
  'Rin',
  'Isa',
  'Mika',
  'Sol',
  'Elo',
  'Nima',
]
const surnames = [
  'Mercure',
  'Haze',
  'Ondes',
  'Sable',
  'Sunset',
  'Indigo',
  'Vega',
  'Fleur',
  'Echo',
  'Cloud',
  'Bass',
  'Moon',
  'Fade',
  'Ray',
  'Bleu',
  'Orion',
  'Rose',
  'Neon',
  'Atlas',
  'Quartz',
]
export function wave(g: Game) {
  const n = Math.floor((g.day - 1) / 30)
  if (!n) return []
  return Array.from({ length: 4 }, (_, i) => {
    const j = (n - 1) * 4 + i,
      seed = hash('rookie' + j),
      base = artists[12 + ((j * 137) % (artists.length - 12))],
      id = 'wave:' + j + ':' + base.id
    return {
      ...base,
      id,
      name:
        names[j % 20] +
        ' ' +
        surnames[(Math.floor(j / 20) + j * 7) % 20] +
        (j >= 400 ? ' ' + (1 + Math.floor(j / 400)) : ''),
      age: 18 + (seed % 5),
      potential: 70 + (seed % 29),
      fans: 100 + (seed % 900),
      requestedAdvance: 2500 + (seed % 20) * 500,
      currentContract: { ...base.currentContract, artistId: id },
      bio:
        'Promotion ' +
        (n + 1) +
        ' · ' +
        [
          'Repéré sur une scène ouverte',
          'Premier EP enregistré dans une chambre',
          'Découverte des radios étudiantes',
          'Issu du circuit des clubs',
        ][i] +
        ' · ' +
        base.genre,
    }
  }).filter((a) => !g.team.some((t) => t.id === a.id || t.name === a.name))
}
const key = (a: string, b: string) => [a, b].sort().join('|')
export const bond = (g: Game, a: string, b: string) => g.dynasty?.bonds[key(a, b)] || 0
export function change(g: Game, a: string, b: string, n: number) {
  state(g).bonds[key(a, b)] = Math.max(-100, Math.min(100, bond(g, a, b) + n))
}
export function mediate(g: Game, a: string, b: string) {
  const pair = g.team.filter((t) => [a, b].includes(t.id) && t.until >= g.day)
  if (pair.length !== 2 || pair.some((t) => t.energy < 15) || g.cash < 2000 || bond(g, a, b) >= 100)
    throw Error('Prévois 15 énergie par artiste et 2 000 €.')
  g.cash -= 2000
  pair.forEach((t) => (t.energy -= 15))
  change(g, a, b, 35)
  return 'Session commune · +35 entente'
}
function news(g: Game, msg: string) {
  const h = state(g).history
  h.unshift('J' + g.day + ' · ' + msg)
  h.splice(60)
  W.post(g, 'BeatNews', msg)
}
export function calendar(g: Game) {
  const d = state(g)
  for (const a of g.team) {
    if (retired(g, a.id)) continue
    const fatigue = (d.fatigue ??= {}),
      breaks = (d.breaks ??= {}),
      leave = (d.leave ??= {})
    if (a.until >= g.day - 1) {
      fatigue[a.id] = a.energy < 20 ? (fatigue[a.id] || 0) + 1 : 0
      if (fatigue[a.id] >= 3) {
        breaks[a.id] = g.day + 1
        fatigue[a.id] = 0
        a.mood = Math.max(0, (a.mood ?? 90) - 10)
        news(g, a.name + ' est à bout. Deux jours de repos en studio, les dates sont maintenues.')
      }
      if (a.until === g.day - 1 && W.trust(a) < 35 && a.age < limit(a)) {
        leave[a.id] = g.day + 13
        news(g, a.name + ' refuse de prolonger. Discussions possibles dans deux semaines.')
      }
    }
    if ((g.day - 1) % 60 === 0) a.age = (a.age || 25) + 1
    if (a.age >= limit(a) && a.until < g.day) {
      d.retired[a.id] = g.day
      if (g.life) delete g.life.departures[a.id]
      if (g.world) g.world.mail = g.world.mail.filter((m) => m.id !== a.id || m.answer)
      news(g, a.name + ' quitte la scène à ' + a.age + ' ans. Son catalogue continue de vivre.')
    }
  }
  if ((g.day - 1) % 30 === 0) news(g, 'Nouvelle promotion · quatre talents à découvrir dans Explorer.')
  if (g.day % 7 === 0) {
    const team = g.team.filter((a) => a.until >= g.day).sort((a, b) => b.fans - a.fans)
    if (team.length > 1) {
      const a = team[0],
        b = team[1 + (hash('pair' + g.day) % (team.length - 1))]
      const before = bond(g, a.id, b.id)
      const delta = a.fans > b.fans * 1.35 ? -28 : 10
      change(g, a.id, b.id, delta)
      if (before > -25 && before + delta <= -25)
        news(
          g,
          b.name +
            ' reproche à ' +
            a.name +
            ' de monopoliser les affiches. Une session commune peut désamorcer le conflit.',
        )
      if (before + delta <= -25) b.mood = Math.max(0, (b.mood ?? 90) - 6)
    }
  }
}
export function finance(g: Game) {
  const d = state(g)
  g.world.labels.forEach((l, i) => {
    if (closed(g, i)) return
    if (d.closed[i] === g.day) {
      l.budget = 40000
      l.score = 3000
      l.action = 'Reprise indépendante'
      news(g, l.name + ' revient avec une nouvelle direction.')
      return
    }
    const cost = 170 + i * 50 + Math.floor(l.score * 0.0015)
    l.budget = Math.max(0, l.budget - cost)
    if (!l.budget) {
      if (d.partner?.i === i) delete d.partner
      d.closed[i] = g.day + 14
      l.score = 0
      l.action = 'Faillite · reprise J' + d.closed[i]
      if (g.life) for (const a of g.team) if (g.life.departures[a.id] === i) delete g.life.departures[a.id]
      if (g.empire) g.empire.owned = g.empire.owned.filter((v) => v !== i)
      news(g, l.name + ' dépose le bilan. Contrats libérés, parts perdues. Reprise J' + d.closed[i] + '.')
    }
  })
}
export function valid(d: Dynasty) {
  const nums = (x: object) => x && Object.values(x).every(Number.isFinite)
  return (
    d === undefined ||
    (!!d &&
      [d.fatigue, d.breaks, d.leave].every((r) => r === undefined || nums(r)) &&
      (!d.groups || Object.values(d.groups).every((n) => typeof n === 'string')) &&
      (!d.partner ||
        (Number.isInteger(d.partner.end) && Number.isInteger(d.partner.i) && !!W.rivals[d.partner.i])) &&
      nums(d.retired) &&
      nums(d.bonds) &&
      Array.isArray(d.closed) &&
      d.closed.length === 5 &&
      nums(d.closed) &&
      [d.history, d.playlist, d.saved].every(
        (a) => Array.isArray(a) && a.every((s) => typeof s === 'string'),
      ) &&
      [d.dues, d.loan].every((n) => Number.isFinite(n) && n >= 0))
  )
}
export function borrow(g: Game) {
  const d = state(g)
  if (d.loan) throw Error('Crédit en cours.')
  d.loan = 54000
  g.cash += 50000
  return 'Prêt reçu · +50 000 €'
}
export function repay(g: Game, all = false) {
  const d = state(g)
  if (!d.loan) return 'Aucun crédit'
  if (all && g.cash < d.loan) throw Error('Trésorerie insuffisante.')
  const paid = Math.min(g.cash, d.loan, all ? d.loan : 2000)
  g.cash -= paid
  d.loan -= paid
  if (!d.loan) news(g, 'Le prêt du label est soldé.')
  return 'Remboursement · −' + paid + ' €'
}
export function reschedule(g: Game) {
  const d = state(g)
  if (!d.loan || d.dues >= g.day || g.events.includes('delay' + Math.floor((g.day - 1) / 30)))
    throw Error('Report indisponible.')
  g.events.push('delay' + Math.floor((g.day - 1) / 30))
  d.loan += 1000
  d.dues = g.day + 3
  return 'Trois échéances reportées · +1 000 € de dette'
}
export function form(g: Game, id: string, partner: string, name: string) {
  const keyPair = key(id, partner)
  if (
    !name.trim() ||
    name.length > 32 ||
    bond(g, id, partner) < 30 ||
    g.team.filter((a) => [id, partner].includes(a.id) && a.until >= g.day).length !== 2
  )
    throw Error('Il faut deux artistes amis sous contrat.')
  const groups = (state(g).groups ??= {})
  if (groups[keyPair]) throw Error('Duo existant.')
  groups[keyPair] = name.trim()
  news(g, name.trim() + ' · nouveau duo officiel. +15 % de portée sur leurs titres communs.')
  return 'Duo créé · ' + name.trim()
}
export const group = (g: Game, id: string, partner: string) => g.dynasty?.groups?.[key(id, partner)]
export function alliance(g: Game, i: number) {
  const d = state(g)
  if (
    !g.world?.labels[i] ||
    closed(g, i) ||
    d.partner?.end >= g.day ||
    g.cash < 9000 ||
    g.empire?.owned.includes(i) ||
    (g.life?.affinity[i] || 0) < 0
  )
    throw Error('Alliance indisponible.')
  g.cash -= 9000
  d.partner = { i, end: g.day + 6 }
  news(g, 'Accord de distribution avec ' + W.rivals[i] + ' jusqu’au jour ' + d.partner.end)
  return 'Alliance · −9 000 €'
}
export function allied(g: Game) {
  const p = g.dynasty?.partner
  return p && p.end >= g.day && !closed(g, p.i) ? p : undefined
}
