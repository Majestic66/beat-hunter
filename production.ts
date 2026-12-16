import type { Game, Track } from './engine'
import { artists, Artist } from './roster'
import { post } from './world'
export type Offer = { id: string; fee: number; royalty: number }
export const guests = new Map(artists.map((a) => [a.id, a]))
export const network = (g: Game, id: string) => g.tracks.filter((t) => t.invite?.id === id).length
export function ask(g: Game, lead: Artist, guest: Artist, royalty: number) {
  const discount = Math.min(3, network(g, guest.id)) * 0.06 + (lead.genre === guest.genre ? 0.08 : 0)
  const base = guest.requestedAdvance * 0.32
  return Math.max(1000, Math.ceil((base * (1 - discount + (10 - royalty) * 0.055)) / 500) * 500)
}
export const validOffer = (o: Offer) =>
  !!o &&
  guests.has(o.id) &&
  Number.isInteger(o.fee) &&
  o.fee >= 1000 &&
  o.fee <= 100000 &&
  Number.isInteger(o.royalty) &&
  o.royalty >= 0 &&
  o.royalty <= 25
export function checkOffer(g: Game, a: Artist, id: string, o: Offer) {
  const guest = guests.get(id)
  if (
    !guest ||
    !validOffer(o) ||
    o.id !== id ||
    g.team.some((t) => t.id === id || t.name === guest.name) ||
    o.fee < ask(g, a, guest, o.royalty)
  )
    throw Error('Renégocie cette invitation.')
  return guest
}
export const shoots = [
  { name: 'Session live', price: 4500, reach: 24000, style: 'Studio intime' },
  { name: 'Nuit urbaine', price: 14000, reach: 95000, style: 'Ville et néons' },
  { name: 'Grand spectacle', price: 35000, reach: 280000, style: 'Festival et lasers' },
]
export const palettes = [
  ['Lime', '#ceff62', '#1f706f'],
  ['Ultraviolet', '#f99eff', '#4925f1'],
  ['Solaire', '#ffda7a', '#df3948'],
]
export type Video = { scene: number; palette: number; day: number; views: number; gain: number }
export const validClip = (c: Video) =>
  !!c &&
  Number.isInteger(c.scene) &&
  !!shoots[c.scene] &&
  Number.isInteger(c.palette) &&
  !!palettes[c.palette] &&
  Number.isInteger(c.day) &&
  c.day > 0 &&
  Number.isSafeInteger(c.views) &&
  c.views >= 0 &&
  Number.isSafeInteger(c.gain) &&
  c.gain >= 0
export function addViews(g: Game, t: Track, views: number) {
  const c = t.clip!
  const a = g.team.find((a) => a.id === t.artist)!
  const streams = Math.round(views * 0.25),
    fans = Math.round(views * 0.018)
  const cash = Math.round((views * 0.004 + streams * 0.009) * t.share)
  c.views += views
  c.gain += cash
  t.streams += streams
  t.income += cash
  g.income += cash
  g.cash += cash
  a.fans += fans
  a.totalRevenue = (a.totalRevenue || 0) + cash
}
export const expected = (t: Track, scene: number) =>
  Math.round(shoots[scene].reach * (0.45 + t.score / 100) * (t.feat ? 1.18 : 1))
export function shoot(g: Game, id: string, scene: number, palette: number) {
  const t = g.tracks.find((t) => t.id === id),
    c = { scene, palette, day: g.day, views: 0, gain: 0 }
  if (!t || t.clip || !validClip(c) || !g.team.some((a) => a.id === t.artist))
    throw Error('Clip indisponible.')
  if (g.cash < shoots[scene].price) throw Error('Budget insuffisant.')
  g.cash -= shoots[scene].price
  t.clip = c
  addViews(g, t, expected(t, scene))
  post(g, g.label, 'Le clip de « ' + t.name + ' » est disponible · ' + shoots[scene].name, t.artist)
  return 'Clip publié · ' + c.views.toLocaleString('fr-FR') + ' vues'
}
