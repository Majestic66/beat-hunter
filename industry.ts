import * as Dyn from './dynasty'
import type { Game, Track } from './engine'
import { artists, hash, Artist } from './roster'
import { Beat, compose, profiles, styleOf } from './music'
import { rivals, post } from './world'
export type Song = { name: string; beat: Beat }
export const season = (day: number) => 1 + Math.floor((day - 1) / 30)
export const week = (day: number) => 1 + Math.floor((day - 1) / 7)
export const location = [
  'France',
  'France',
  'France',
  'Royaume-Uni',
  'Nigeria',
  'Allemagne',
  'Japon',
  'Corée du Sud',
  'Canada',
  'États-Unis',
  'Brésil',
  'Espagne',
]
export const countries = [
  'France',
  'États-Unis',
  'Japon',
  'Brésil',
  'Nigeria',
  'Corée du Sud',
  'Royaume-Uni',
  'Colombie',
  'Allemagne',
  'Afrique du Sud',
  'Canada',
  'Australie',
  'Inde',
  'Mexique',
  'Italie',
  'Espagne',
]
export function songwriting(beat: Beat) {
  const p = profiles[styleOf(beat)]
  const [kick, clap, hat, bass, lead] = beat.rows
  const count = (r: boolean[]) => r.filter(Boolean).length
  const hit = (r: boolean[], s: boolean[]) => count(r.filter((_, i) => s[i]))
  const groove =
    Number(kick[0]) +
    Number(count(clap) > 0 && !hit(kick, clap)) +
    Number(count(hat) >= 3 && count(hat) <= 12) +
    Number(hit(kick, bass) > 0)
  const melody =
    Number(count(lead) >= 3 && count(lead) <= 9) +
    Number(count(bass) >= 2 && count(bass) <= 8) +
    Number(lead.some((v, i) => v && i % 2 === 1)) +
    Number(lead.slice(8).some((v, i) => v !== lead[i]))
  const style =
    Number(beat.bpm >= p.min && beat.bpm <= p.max) +
    Number(beat.rows.every((r) => count(r) > 0 && count(r) < 14))
  return { groove, melody, style, total: groove + melody + style }
}
const names = [
  'Prélude',
  'Interligne',
  'Sans détour',
  'Nuit blanche',
  'Gravité',
  'À rebours',
  'Éclipse',
  'Coda',
  'Dernier métro',
  'Sillage',
  'Mirage',
  'Ailleurs',
  'Vague',
  'Velours',
  'Au large',
  'Retour',
  'Jusqu’ici',
  'Onde',
  'Fin de nuit',
]
export function sides(beat: Beat, title: string): Song[] {
  return names.slice(0, 6).map((name, i) => ({
    name: name + ' · ' + title.slice(0, 28),
    beat: compose(styleOf(beat), hash(title + beat.key + i)),
  }))
}
const acts = artists.slice(-40)
export function roster(g: Game, i: number) {
  if (Dyn.closed(g, i)) return []
  return [
    ...g.team.filter((a) => g.life?.departures[a.id] === i),
    ...acts.filter((a, j) => j % 5 === i && !g.team.some((t) => t.id === a.id)).slice(0, 3),
  ]
}
const first = [
  'Crimson',
  'After',
  'Digital',
  'Velvet',
  'No',
  'Slow',
  'Pale',
  'Golden',
  'Late',
  'Silver',
  'Midnight',
  'Deep',
  'Electric',
  'Blue',
  'Last',
  'Lost',
  'Purple',
  'Red',
  'New',
  'Secret',
]
const last = [
  'Summer',
  'Hours',
  'Signal',
  'Drive',
  'Gravity',
  'Season',
  'Echoes',
  'Rain',
  'Light',
  'Radio',
  'Bloom',
  'Day',
  'City',
  'Moon',
  'Dream',
  'Waves',
  'Lines',
  'Lights',
  'Heart',
  'Storm',
]
type RivalTrack = { id: string; name: string; artist: string; label: number; day: number; power: number }
export type Entry = { day: number; name: string; inflow: number; out: number; balance: number }
export type Industry = {
  local: Record<string, number>
  visits: Record<string, number>
  ledger: Entry[]
  opening: number
  spent: number
  earned: number
  hits: RivalTrack[]
  base: Record<string, number>
  previous: Record<string, number>
  best: Record<string, number>
  weeks: Record<string, number>
}
function rivalSong(g: Game, j: number, day: number): RivalTrack {
  const label = j % 5,
    pool = roster(g, label),
    a = pool[Math.floor(j / 5) % pool.length]
  return {
    id: 'r' + j,
    name:
      first[j % 20] +
      ' ' +
      last[(Math.floor(j / 20) + j * 3) % 20] +
      (j >= 400 ? ' ' + Math.floor(j / 400) : ''),
    artist: a?.name || rivals[label],
    label,
    day,
    power: 20000 + (hash('radio' + j) % 215000),
  }
}
export function createIndustry(g: Game): Industry {
  return {
    local: {},
    visits: {},
    ledger: [],
    opening: g.cash,
    spent: 0,
    earned: 0,
    hits: Array.from({ length: 105 }, (_, i) => rivalSong(g, i, g.day - 1 - (i % 28))),
    base: {},
    previous: {},
    best: {},
    weeks: {},
  }
}
export const state = (g: Game) => (g.industry ??= createIndustry(g))
export function ledger(before: Game, g: Game, name: string) {
  const x = (g.industry ??= createIndustry(before))
  const net = g.cash - before.cash,
    inflow = Math.max(0, net, g.income - before.income),
    out = inflow - net
  if (!inflow && !out) return
  x.earned += inflow
  x.spent += out
  x.ledger.unshift({ day: g.day, name, inflow, out, balance: g.cash })
  x.ledger.length = Math.min(500, x.ledger.length)
}
export function popularity(g: Game, a: Artist, country: string) {
  return Math.min(
    100,
    (country === a.country ? 58 : 14 + (hash(country + a.name) % 22)) + (g.industry?.local[country] || 0),
  )
}
export function charts(g: Game) {
  const x = g.industry ?? createIndustry(g)
  const rivalsList = x.hits.map((t) => ({
    ...t,
    mine: false,
    plays: Math.round(
      (t.power *
        (1 + Math.min(3, (g.world?.labels[t.label]?.score || 0) / 180000)) *
        (0.84 + (hash(t.id + week(g.day)) % 40) / 100)) /
        Math.pow(1 + Math.max(0, g.day - t.day) / 7, 1.4),
    ),
  }))
  const mine = g.tracks.map((t) => ({
    name: t.name,
    id: t.id,
    artist: g.team.find((a) => a.id === t.artist)?.name || g.label,
    label: -1,
    day: t.day,
    mine: true,
    plays: Math.max(0, t.streams - (x.base[t.id] ?? 0)),
  }))
  return [...mine, ...rivalsList].sort((a, b) => b.plays - a.plays || a.id.localeCompare(b.id)).slice(0, 100)
}
export function closeWeek(g: Game) {
  const x = state(g)
  if (g.day % 7) return
  const top = charts(g)
  x.previous = {}
  top.forEach((t, i) => {
    x.previous[t.id] = i + 1
    if (t.mine) {
      x.best[t.id] = Math.min(i + 1, x.best[t.id] || 101)
      x.weeks[t.id] = (x.weeks[t.id] || 0) + 1
    }
  })
  x.base = Object.fromEntries(g.tracks.map((t) => [t.id, t.streams]))
  post(
    g,
    'BEAT 100',
    'Semaine ' + week(g.day) + ' · ' + top[0].artist + ' en tête avec « ' + top[0].name + ' ».',
  )
}
export function newRelease(g: Game) {
  const x = state(g),
    index = (g.day - 2) % 5,
    label = g.world!.labels[index]
  if (Dyn.closed(g, index)) return
  const song = rivalSong(g, 105 + g.day - 2, g.day)
  song.power = Math.round(
    song.power *
      (label.action.includes('tournée') ? 0.65 : label.action.startsWith('Organise') ? 0.45 : 1.15),
  )
  x.hits.unshift(song)
  x.hits.length = Math.min(140, x.hits.length)
  if (g.day % 2 === 0) post(g, label.name, song.artist + ' sort « ' + song.name + ' ».')
}
export function valid(x: Industry) {
  if (x === undefined) return true
  const numbers = (o: object) => !!o && typeof o === 'object' && Object.values(o).every(Number.isFinite)
  return (
    !!x &&
    [x.opening, x.spent, x.earned].every(Number.isFinite) &&
    [x.base, x.previous, x.best, x.weeks, x.visits, x.local].every(numbers) &&
    Array.isArray(x.hits) &&
    x.hits.length >= 100 &&
    x.hits.every(
      (t) =>
        typeof t?.id === 'string' &&
        typeof t.name === 'string' &&
        typeof t.artist === 'string' &&
        [t.day, t.power, t.label].every(Number.isFinite) &&
        !!rivals[t.label],
    ) &&
    Array.isArray(x.ledger) &&
    x.ledger.every(
      (e) => typeof e?.name === 'string' && [e.day, e.inflow, e.out, e.balance].every(Number.isFinite),
    )
  )
}
