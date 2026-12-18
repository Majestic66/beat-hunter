import { recordChoice } from './dialogue'
import { memory } from './legacy'
import { alternatives } from './episodes'
import { cases, themes, endings } from './episodes'
import type { Game } from './engine'
import * as S from './social'
import * as W from './world'
import { hash } from './roster'
export const styles = ['Vedettes', 'Révélations', 'Tendances', 'International', 'Fidélité']
export function bids(g: Game) {
  const acts = S.working(g)
  if (acts.length < 2) return []
  return (g.world?.labels || [])
    .flatMap((l, i) => {
      if (g.empire?.owned.includes(i) || l.budget < 5000) return []
      const value = (a: (typeof acts)[number]) =>
        [
          a.fans / 2000,
          a.potential - a.level * 4,
          g.tracks.filter((t) => t.artist === a.id && g.day - t.day < 7).length * 12,
          a.shows * 6 + (a.country !== 'France' ? 10 : 0),
          W.trust(a),
        ][i]
      const a = acts
        .filter(
          (t) =>
            !g.bookings.some((b) => b.artist === t.id) &&
            !g.empire?.festival?.ids.includes(t.id) &&
            g.projects?.active?.id !== t.id &&
            g.rollout?.id !== t.id &&
            g.memories?.lesson?.student !== t.id &&
            g.journal?.pending?.id !== t.id &&
            g.life?.story?.id !== t.id,
        )
        .sort((a, b) => value(b) - value(a))[0]
      if (!a) return []
      const key = 'bid' + i + '-' + Math.floor((g.day - 1) / 7)
      if (g.events.includes(key)) return []
      const price = Math.min(
        Math.floor(l.budget * 0.92),
        Math.round(
          S.sale(g, a, i) * (1.22 + Math.min(0.6, Math.max(0, value(a)) / 150) + S.relation(g, i) / 500),
        ),
      )
      return [{ i, a, price, key, name: l.name }]
    })
    .sort((a, b) => b.price - a.price)
}
export function deal(g: Game, i: number, id: string, price: number) {
  const b = bids(g).find((t) => t.i === i && t.a.id === id && t.price === price)
  if (!b) throw Error('Offre expirée.')
  const base = S.sale(g, b.a, i)
  S.sell(g, id, i)
  S.once(g, b.key)
  g.world.labels[i].budget -= price - base
  S.credit(g, price - base)
  return b.a.name + ' rejoint ' + b.name + ' · +' + price + ' €'
}
const stories = [
  [
    'La première salle',
    'Le patron du bar où j’ai débuté nous propose de revenir. On avait joué devant huit personnes.',
    'Monter sur scène',
    'La salle entière a repris le refrain. Cette fois, ma mère était au premier rang.',
    'La date est passée. Je lui ai écrit pour m’excuser.',
    'Garder la soirée pour nous',
    'On a ressorti les vieilles démos dans le salon.',
  ],
  [
    'La face B',
    'J’ai retrouvé un mémo vocal sur mon ancien téléphone. On entend la pluie derrière ma voix.',
    'En faire un titre',
    'On a gardé la pluie au mixage. Tout le monde me demande comment on a fait.',
    'La boucle tourne encore dans mon téléphone. On aurait dû prendre le temps.',
    'Garder le mémo privé',
    'Certaines chansons peuvent rester à nous. Merci.',
  ],
  [
    'Deux voix',
    'Mon ancien collectif dit que j’ai oublié les autres. Et si je partageais la lumière ?',
    'Enregistrer un duo',
    'Au deuxième couplet, on a arrêté de compter les prises. On était redevenus une équipe.',
    'J’ai attendu quelqu’un au studio toute la nuit.',
    'Rappeler le collectif',
    'On a parlé jusqu’à deux heures. Ça faisait longtemps.',
  ],
  [
    'Hors champ',
    'Mon frère a filmé tout le quartier au caméscope. Je voudrais montrer d’où je viens.',
    'Produire un clip',
    'Mon père a reconnu notre ancienne fenêtre dans le clip. Il a regardé trois fois.',
    'Mon frère a remballé la caméra. Je lui avais promis.',
    'Organiser une projection privée',
    'Tout le quartier est venu. Même les voisins qui se plaignaient du bruit.',
  ],
  [
    'Le vertige',
    'Je ne dors plus avant les concerts. J’ai peur que vous me remplaciez si je ralentis.',
    'Me laisser récupérer',
    'J’ai retrouvé ma voix. Et surtout, l’envie de chanter.',
    'Je suis encore à bout. Il faut qu’on en parle.',
    'Trouver un coach vocal',
    'On a commencé par respirer. Ça paraît idiot, mais ça aide.',
  ],
]
export type Journal = {
  seed?: number
  cursor?: number
  last?: number
  lessons?: Record<string, number>
  posts?: Record<string, number>
  chapter: Record<string, number>
  entries: string[]
  pending?: { episode?: number; id: string; k: number; due: number; base: number; bold: boolean }
}
export function journal(g: Game): Journal {
  return (g.journal ??= { chapter: {}, entries: [] })
}
export function nextStory(g: Game) {
  if (g.journal?.pending) return
  const acts = S.working(g).filter((a) => a.until >= g.day + 3)
  const a = acts.sort((a, b) => (g.journal?.chapter[a.id] || 0) - (g.journal?.chapter[b.id] || 0))[0]
  if (!a) return

  if (g.day < 2 || g.day < (g.journal?.last || -2) + 2) return
  const cursor = g.journal?.cursor ?? 0
  const episode =
    (cursor * (g.chat.legacyOrder ? 37 : [37, 43, 47, 53, 59, 61, 67, 71][hash(g.chat.seed + 'step') % 8]) +
      (g.journal?.seed ?? hash(g.chat.seed) % 150)) %
    150
  const k = episode % 10
  return {
    a,
    k,
    episode,
    lines: [
      themes[k],
      cases[k][Math.floor(episode / 10)],
      'Prendre cet engagement',
      '',
      '',
      alternatives[k][0],
    ],
  }
}
function metric(g: Game, id: string, k: number) {
  const a = g.team.find((t) => t.id === id)!
  if (k === 5) return g.journal?.lessons?.[id] || 0
  if (k === 6) return g.journal?.posts?.[id] || 0
  if (k === 7) return [...(g.empire?.stock || []), ...(g.empire?.sold || [])].reduce((x, y) => x + y, 0)
  if (k === 8) return g.tracks.filter((t) => t.artist === id && t.album).length
  if (k === 9) return a.fans
  return k === 0
    ? a.shows
    : k === 4
      ? a.energy
      : g.tracks.filter((t) => t.artist === id && (k === 1 || (k === 2 && t.feat) || (k === 3 && t.clip)))
          .length
}
export const objectives = [
  'Jouer un concert',
  'Publier un titre',
  'Publier un duo',
  'Sortir un clip',
  'Atteindre 90 % d’énergie',
  'Faire un entraînement',
  'Publier sur BeatFeed avec cet artiste',
  'Commander un lot en boutique',
  'Publier un album',
  'Gagner 100 fans',
]
export function answer(g: Game, bold: boolean) {
  const item = nextStory(g)
  if (!item) throw Error('Conversation terminée.')
  const { a, k } = item
  if (!bold) S.pay(g, 1500)
  recordChoice(g, a.id, item.lines[1], bold ? item.lines[2] : item.lines[5])
  journal(g).seed ??= hash(g.chat.seed) % 150
  journal(g).pending = { episode: item.episode, id: a.id, k, due: g.day + 3, base: metric(g, a.id, k), bold }
  return a.name + ' · rendez-vous J' + (g.day + 3)
}
export function storyMet(g: Game) {
  const p = g.journal?.pending
  if (!p) return false
  const value = metric(g, p.id, p.k)
  return p.k === 4 ? value >= 90 : value >= p.base + (p.k === 9 ? 100 : 1)
}
export function resolve(g: Game) {
  const p = g.journal?.pending
  if (!p || g.day < p.due) return
  const a = g.team.find((t) => t.id === p.id)!
  const win = storyMet(g)
  const trust = p.bold ? (win ? 12 : -6) : 6
  a.relationship = Math.min(100, Math.max(0, W.trust(a) + trust))
  if (p.bold && win) a.fans += 1800
  const line =
    p.episode === undefined
      ? stories[p.k][p.bold ? (win ? 3 : 4) : 6]
      : themes[p.k] +
        ' · ' +
        cases[p.k][Math.floor(p.episode / 10)] +
        ' — ' +
        (p.bold ? endings[p.k][win ? 0 : 1] : alternatives[p.k][1])
  const j = journal(g)
  j.chapter[p.id] = (j.chapter[p.id] || 0) + 1
  j.entries.unshift(
    'J' +
      g.day +
      ' · ' +
      a.name +
      ' — ' +
      line +
      ' · ' +
      (trust > 0 ? '+' : '') +
      trust +
      ' confiance' +
      (p.bold && win ? ' · +1 800 fans' : ''),
  )
  j.entries.length = Math.min(80, j.entries.length)
  if (p.episode !== undefined && a.until >= g.day + 7)
    memory(g).echoes.push({
      artist: a.id,
      day: g.day + 7,
      kind: p.k,
      outcome: !p.bold ? 'quiet' : win ? 'win' : 'miss',
    })
  j.cursor = (j.cursor || 0) + 1
  j.last = g.day
  delete j.pending
}
export type Rollout = { id: string; start: number; teaser: boolean }
export function launch(g: Game, id: string) {
  const a = S.working(g).find((t) => t.id === id)
  if (!a || a.until < g.day + 3 || g.rollout) throw Error('Prévois trois jours de contrat disponibles.')
  S.pay(g, 3500)
  g.rollout = { id, start: g.day, teaser: false }
  W.post(g, a.name, 'Rendez-vous dans trois jours. Je vous laisse deviner…', id)
  return 'Annonce publiée · −3 500 €'
}
export function tease(g: Game) {
  const r = g.rollout
  if (!r || r.teaser || g.day <= r.start || g.day >= r.start + 3) throw Error('Extrait indisponible.')
  S.pay(g, 2000)
  r.teaser = true
  W.post(g, g.label, 'Premier extrait dévoilé. Le compte à rebours commence.', r.id)
  return 'Extrait diffusé · −2 000 €'
}
export function bonus(g: Game, id: string) {
  const r = g.rollout
  return r?.id === id && g.day === r.start + 3 ? (r.teaser ? 0.55 : 0.25) : 0
}
export function deadline(g: Game) {
  const r = g.rollout
  if (!r) return
  if (g.day === r.start + 3)
    W.post(g, 'BeatStream', 'Sortie attendue aujourd’hui · le public est prêt.', r.id)
  if (g.day > r.start + 3) {
    W.post(g, 'BeatNews', 'Sortie reportée. La campagne se termine sans bonus.', r.id)
    delete g.rollout
  }
}
export const paths = ['Direction artistique', 'Affaires', 'Communication']
export function remaining(g: Game) {
  return (g.honors?.awards.length || 0) - (g.training || []).reduce((a, b) => a + b, 0)
}
export function train(g: Game, i: number) {
  const levels = (g.training ??= [0, 0, 0])
  if (!paths[i] || remaining(g) < 1 || levels[i] >= 5) throw Error('Palier indisponible.')
  levels[i]++
  return paths[i] + ' · niveau ' + levels[i]
}
export function challenge(g: Game) {
  const n = Math.floor((g.day - 1) / 30),
    start = n * 30 + 1
  const songs = g.tracks.filter((t) => t.day >= start)
  const target = 2 + (n % 4)
  const key = 'seasonGoal' + n
  const [name, count] = (
    [
      ['Duos', songs.filter((t) => t.feat).length],
      ['Clips', g.tracks.filter((t) => t.clip?.day >= start).length],
      ['Artistes publiés', new Set(songs.map((t) => t.artist)).size],
    ] as const
  )[n % 3]
  return { name, count, target, key }
}
export function claim(g: Game) {
  const q = challenge(g)
  if (q.count < q.target) throw Error('Défi incomplet.')
  S.once(g, q.key)
  S.credit(g, 12000)
  g.rep += 5
  return 'Saison réussie · +12 000 € · +5 réputation'
}
