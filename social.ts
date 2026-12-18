import * as Dyn from './dynasty'
import type { Game } from './engine'
import { Artist, hash } from './roster'
import * as W from './world'
import * as I from './industry'
export type Life = {
  affinity: Record<string, number>
  departures: Record<string, number>
  sponsor?: { name: string; until: number; goal: number; reward: number; start: number }
  story?: { id: string; day: number; mode: number; promise: boolean; initial: number }
  posts: number
  press: number
}
export const life = (g: Game) => (g.life ??= { affinity: {}, departures: {}, posts: 0, press: 0 })
export function valid(x: Life) {
  return (
    x === undefined ||
    (!!x &&
      !!x.departures &&
      Object.values(x.departures).every((i) => Number.isInteger(i) && !!W.rivals[i]) &&
      !!x.affinity &&
      Object.values(x.affinity).every(Number.isFinite) &&
      [x.posts, x.press].every(Number.isFinite) &&
      (!x.sponsor ||
        (typeof x.sponsor.name === 'string' &&
          [x.sponsor.goal, x.sponsor.start, x.sponsor.reward, x.sponsor.until].every(Number.isFinite))) &&
      (!x.story ||
        (typeof x.story.id === 'string' &&
          [x.story.day, x.story.mode, x.story.initial].every(Number.isFinite))))
  )
}
export function once(g: Game, id: string) {
  if (g.events.includes(id)) throw Error('Action déjà effectuée.')
  g.events.push(id)
}
export function pay(g: Game, n: number) {
  if (!Number.isFinite(n) || n < 0 || g.cash < n) throw Error('Budget insuffisant.')
  g.cash -= n
}
export function credit(g: Game, n: number) {
  if (!Number.isFinite(n) || n < 0) throw Error('Montant invalide.')
  g.cash += n
  g.income += n
}
export const working = (g: Game) => g.team.filter((a) => a.until >= g.day)
export const relation = (g: Game, i: number) => g.life?.affinity[i] || 0
export function rapport(g: Game, i: number, delta: number) {
  life(g).affinity[i] = Math.max(-100, Math.min(100, relation(g, i) + delta))
}
export const chemistry = (g: Game, a: Artist, b: Artist) =>
  Math.min(
    100,
    35 +
      Math.round(Dyn.bond(g, a.id, b.id) * 0.3) +
      (hash([a.id, b.id].sort().join(':')) % 30) +
      (a.genre === b.genre ? 12 : 4) +
      (a.personality === b.personality ? 10 : 0) +
      Math.min(
        25,
        g.tracks.filter(
          (t) => (t.artist === a.id && t.feat === b.id) || (t.artist === b.id && t.feat === a.id),
        ).length * 8,
      ),
  )
export function ambition(g: Game, a: Artist) {
  const t = g.tracks.filter((t) => t.artist === a.id)
  const kinds: [string, number, number][] = [
    ['Mon premier concert', a.shows, 1],
    ['Deux titres à moi', t.length, 2],
    ['Un vrai duo', t.filter((t) => t.feat).length, 1],
    ['Mes premiers fans', a.fans, 6000],
    ['Mon clip', t.filter((t) => t.clip).length, 1],
  ]
  const [name, n, target] = kinds[(hash(a.personality) + a.level - 1) % kinds.length]
  return { name, n, target, id: 'wish' + a.id + '-' + a.level }
}
export function grant(g: Game, id: string) {
  const a = working(g).find((a) => a.id === id)
  if (!a) throw Error('Contrat inactif.')
  const m = ambition(g, a)
  if (m.n < m.target) throw Error('Objectif incomplet.')
  once(g, m.id)
  a.relationship = Math.min(100, W.trust(a) + 12)
  a.mood = 100
  g.rep += 6
  W.post(g, a.name, 'Objectif atteint · ' + m.name, a.id)
  return a.name + ' · +12 confiance · +6 réputation'
}
export function publishPost(g: Game, text: string, artist: string) {
  const a = working(g).find((a) => a.id === artist)
  if (!a || !text.trim() || text.length > 140) throw Error('Choisis un artiste et écris un message.')
  once(g, 'post' + g.day)
  life(g).posts++
  if (g.journal) {
    const posts = (g.journal.posts ??= {})
    posts[artist] = (posts[artist] || 0) + 1
  }
  const n = 80 + Math.round(W.trust(a) * 1.8) + Math.min(1500, Math.floor(a.fans * 0.003))
  a.fans += n
  W.post(g, g.label, text.trim(), a.id)
  const p = g.world!.posts[0]
  p.reactions = n * 3
  p.comments = [
    '@' +
      ['IndieClub', 'NovaFM', 'LeStudio', 'BassLine'][hash(text) % 4] +
      ' · ' +
      [
        'On veut une date à Toulouse !',
        'Ce son en live, ça va être fou.',
        'On attend la suite !',
        'Grosse découverte pour moi.',
      ][hash(text + g.day) % 4],
  ]
  return 'Publication · +' + n + ' fans'
}
export function comment(g: Game, i: number, text: string) {
  const p = g.world?.posts[i]
  if (!p || !text.trim() || text.length > 100) throw Error('Réponse invalide.')
  if (p.replied) throw Error('Déjà envoyé.')
  p.replied = true
  ;(p.comments ??= []).push(g.label + ' · ' + text.trim())
  const j = W.rivals.indexOf(p.name)
  if (j >= 0) rapport(g, j, 2)
  return 'Réponse publiée'
}
const stories = [
  [
    'Un journaliste te demande qui mérite la première partie.',
    'Promettre une date',
    'Laisser le public choisir',
  ],
  ['Une radio réclame du son inédit.', 'Annoncer une sortie', 'Partager les coulisses'],
  ['Une rumeur de clash circule.', 'Annoncer un duo', 'Démentir calmement'],
  ['Une équipe veut filmer le studio.', 'Annoncer un clip', 'Protéger la vie privée'],
]
export const story = (g: Game) => stories[(I.week(g.day) - 1) % stories.length]
function counter(g: Game, a: Artist, k: number) {
  if (k === 0) return a.shows
  return g.tracks.filter((t) => t.artist === a.id && (k === 1 || (k === 2 && t.feat) || (k === 3 && t.clip)))
    .length
}
export function interview(g: Game, id: string, promise: boolean) {
  const a = working(g).find((a) => a.id === id)
  if (!a || g.life?.story) throw Error('Interview indisponible.')
  once(g, 'press' + I.week(g.day))
  const mode = (I.week(g.day) - 1) % stories.length
  life(g).press++
  life(g).story = { id, day: g.day + 4, mode, promise, initial: counter(g, a, mode) }
  W.post(g, 'Studio Presse', a.name + ' · ' + stories[mode][promise ? 1 : 2], id)
  return 'Interview publiée · bilan J' + (g.day + 4)
}
export const patrons = ['Echo Audio', 'Cobalt Wear', 'Pulse Radio']
export function partner(g: Game, i: number) {
  if (!patrons[i] || g.life?.sponsor) throw Error('Partenariat indisponible.')
  once(g, 'brand' + I.week(g.day))
  const goal = [1, 2, 3][i]
  life(g).sponsor = { name: patrons[i], start: g.tracks.length, until: g.day + 6, goal, reward: 9500 * goal }
  return patrons[i] + ' · campagne signée'
}
export function follow(g: Game) {
  const l = life(g),
    s = l.story
  if (s && g.day >= s.day) {
    const a = g.team.find((a) => a.id === s.id)!
    const kept = counter(g, a, s.mode) > s.initial
    const result = !s.promise
      ? 'Réponse appréciée · +3 réputation'
      : kept
        ? 'Promesse tenue · +3 500 fans'
        : 'Promesse manquée · −8 confiance'
    if (!s.promise) g.rep += 3
    else if (kept) a.fans += 3500
    a.relationship = Math.min(100, Math.max(0, W.trust(a) + (!s.promise ? 3 : kept ? 10 : -8)))
    a.mood = Math.max(0, Math.min(100, (a.mood ?? 90) + (s.promise && !kept ? -20 : 6)))
    W.post(g, 'Studio Presse', a.name + ' · ' + result, a.id)
    delete l.story
  }
  const sponsor = l.sponsor
  if (sponsor && (releasesSince(g, sponsor.start) >= sponsor.goal || g.day > sponsor.until)) {
    const won = releasesSince(g, sponsor.start) >= sponsor.goal
    if (won) credit(g, sponsor.reward)
    W.post(
      g,
      sponsor.name,
      won ? 'Objectif atteint · +' + sponsor.reward + ' €' : 'Fin du partenariat sans prime.',
    )
    delete l.sponsor
  }
}
export function transferCost(g: Game, a: Artist, i: number) {
  return Math.round((a.requestedAdvance * 1.35 + a.fans * 2) * (1 - relation(g, i) / 500))
}
export function sale(g: Game, a: Artist, i: number) {
  return Math.min(
    Math.floor((g.world?.labels[i].budget || 0) * 0.8),
    Math.round((a.requestedAdvance * 0.45 + a.fans * 1.2) * Math.min(1, (a.until - g.day + 1) / 15)),
  )
}
export function sell(g: Game, id: string, i: number) {
  const a = working(g).find((t) => t.id === id),
    label = g.world?.labels[i]
  if (
    !label ||
    !a ||
    working(g).length < 2 ||
    g.bookings.some((b) => b.artist === id) ||
    g.empire?.festival?.ids.includes(id) ||
    g.projects?.active?.id === id ||
    g.rollout?.id === id ||
    g.memories?.lesson?.student === id ||
    g.journal?.pending?.id === id ||
    g.life?.story?.id === id
  )
    throw Error('Garde un artiste actif et honore les engagements en cours.')
  if (Dyn.closed(g, i)) throw Error('Label en faillite.')
  const price = sale(g, a, i)
  if (price <= 0) throw Error('Aucune offre.')
  label.budget -= price
  label.score += a.fans
  credit(g, price)
  life(g).departures[id] = i
  a.until = g.day - 1
  a.currentContract.status = 'expired'
  rapport(g, i, 6)
  W.post(g, label.name, a.name + ' nous rejoint.')
  return 'Contrat cédé · +' + price + ' €'
}
export function releasesSince(g: Game, start: number) {
  return g.tracks.slice(0, Math.max(0, g.tracks.length - start)).filter((t) => !t.release || t.position === 1)
    .length
}
