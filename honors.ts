import type { Game } from './engine'
import * as I from './industry'
import * as W from './world'
import { credit, once } from './social'
import { hash } from './roster'
import { stars } from './live'
export const modes = ['Carrière', 'Créatif', 'Partir de rien', 'Défi 100 jours']
export const briefs = [
  '500 000 € · Parcours classique',
  '5 millions et tout le matériel',
  '5 000 € · Un talent local et des singles à tarif réduit',
  '250 000 € · Score final au jour 100, puis jeu libre',
]
export type Award = { season: number; winners: { name: string; mine: boolean; entry: string }[] }
export type Honors = {
  mode: number
  score?: number
  awards: Award[]
  covers: Record<string, number>
  unlocked: string[]
}
export const get = (g: Game) => (g.honors ??= { mode: 0, awards: [], covers: {}, unlocked: [] })
export const tasks: [string, string, (g: Game) => boolean][] = [
  [
    'Nouvelle vague',
    'Classe un titre dans le top 10 à la clôture',
    (g) => Object.values(g.industry?.best || {}).some((p) => p <= 10),
  ],
  ['En salle', 'Publie un clip sur un duo', (g) => g.tracks.some((t) => t.feat && t.clip)],
  [
    'Carte blanche',
    'Obtiens 85/100 sans promotion payante',
    (g) => g.tracks.some((t) => t.organic && t.score >= 85),
  ],
  [
    'Sans frontières',
    'Fais progresser trois pays en tournée',
    (g) => Object.keys(g.industry?.local || {}).length >= 3,
  ],
  [
    'Deuxième souffle',
    'Relance un morceau de plus de 10 jours avec un clip',
    (g) => g.tracks.some((t) => t.clip && t.clip.day >= t.day + 10),
  ],
  [
    'Le grand chelem',
    'Décroche 24 étoiles et un trophée de saison',
    (g) => stars(g) === 24 && !!g.honors?.awards.some((a) => a.winners.some((w) => w.mine)),
  ],
]
export const hidden: [string, string, (g: Game) => boolean][] = [
  [
    'Les inséparables',
    'Trois titres avec le même invité',
    (g) => g.tracks.some((t) => t.feat && g.tracks.filter((s) => s.feat === t.feat).length >= 3),
  ],
  ['Après minuit', 'Une sortie le soir des Awards', (g) => g.tracks.some((t) => t.day % 30 === 0)],
  ['Salle comble', 'Dix concerts avec un artiste', (g) => g.team.some((a) => a.shows >= 10)],
  ['Confidences', 'Gagne la confiance totale d’un artiste', (g) => g.team.some((a) => W.trust(a) === 100)],
  [
    'La passe de trois',
    'Trois disques de platine',
    (g) => g.tracks.filter((t) => t.streams >= 5e6).length >= 3,
  ],
]
export function unlock(g: Game) {
  const h = get(g)
  for (const [name, , check] of hidden)
    if (!h.unlocked.includes(name) && check(g)) {
      h.unlocked.push(name)
      g.rep += 5
      W.post(g, 'Secret débloqué', name + ' · +5 réputation')
    }
}
export function collect(g: Game, i: number) {
  if (!tasks[i]?.[2](g)) throw Error('Objectif incomplet.')
  once(g, 'quest' + i)
  credit(g, 12000)
  g.rep += 4
  return tasks[i][0] + ' · +12 000 €'
}
export function ballot(g: Game) {
  const n = I.season(g.day),
    songs = g.tracks.filter((t) => I.season(t.day) === n)
  const categories: [string, typeof songs, number][] = [
    ['Titre de la saison', songs, 78],
    ['Album', songs.filter((t) => t.album), 76],
    ['Duo', songs.filter((t) => t.feat), 80],
    ['Clip', g.tracks.filter((t) => t.clip && I.season(t.clip.day) === n), 74],
  ]
  return categories.map(([name, group, limit], i) => {
    const points = (t: (typeof songs)[number]) =>
      t.score + Math.min(14, Math.floor((i === 3 ? t.clip!.views : t.streams) / 30000))
    const top = [...group].sort((a, b) => points(b) - points(a))[0],
      base = limit + (hash(n + name) % 6)
    const other = [...(g.industry?.hits || [])]
      .filter((t) => t.day > g.day - 30)
      .sort((a, b) => b.power - a.power)[i]
    const min = base + Math.floor((other?.power || 0) / 35000)
    return {
      name,
      mine: !!top && points(top) >= min,
      entry: top?.name || '',
      points: top ? points(top) : 0,
      min,
      rival: other ? other.artist + ' · ' + other.name : W.rivals[i],
    }
  })
}
export function finish(g: Game) {
  if (g.day % 30) return
  const season = I.season(g.day),
    h = get(g)
  if (h.awards.some((a) => a.season === season)) return
  const winners = ballot(g).map(({ name, mine, entry, rival }) => ({
    name,
    mine,
    entry: mine ? entry : rival,
  }))
  const count = winners.filter((t) => t.mine).length
  h.awards.unshift({ season, winners })
  g.rep += count * 10
  credit(g, count * 15000)
  W.post(g, 'Beat Awards', 'Saison ' + season + ' · ' + count + ' trophée(s) pour ' + g.label)
}
export function valid(h: Honors) {
  return (
    h === undefined ||
    (!!h &&
      Number.isInteger(h.mode) &&
      !!modes[h.mode] &&
      (h.score === undefined || Number.isFinite(h.score)) &&
      Array.isArray(h.awards) &&
      h.awards.every(
        (a) =>
          Number.isInteger(a?.season) &&
          Array.isArray(a.winners) &&
          a.winners.length === 4 &&
          a.winners.every(
            (w) => typeof w?.mine === 'boolean' && typeof w.entry === 'string' && typeof w.name === 'string',
          ),
      ) &&
      Array.isArray(h.unlocked) &&
      h.unlocked.every((t) => typeof t === 'string') &&
      !!h.covers &&
      Object.values(h.covers).every((n) => Number.isInteger(n) && n >= 0 && n < 9))
  )
}
