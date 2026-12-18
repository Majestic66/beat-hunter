import * as Projects from './projects'
import { Agenda, validAgenda, finishRequests, inviteRequests } from './initiatives'
import { Chat, freshChat, validChat, expire, dailyVoices } from './dialogue'
import * as L from './legacy'
import * as Dyn from './dynasty'
import * as V from './soul'
import * as Business from './empire'
import * as H from './honors'
import * as Social from './social'
import * as I from './industry'
import * as Prod from './production'
import * as W from './world'
import { gift, stars, validScores } from './live'
import { Artist, artists, skills, countries, markets } from './roster'
import { Beat, beatFor } from './sound'
import { INITIAL_BUDGET, INITIAL_REPUTATION } from './constants'
import { applyExperience } from './utils/artistProgression'
import {
  addSkillXPWithReport,
  allocateSkillXPForRelease,
  allocateSkillXPForEvent,
} from './utils/skillsService'

export type Track = {
  format?: string
  organic?: boolean
  release?: string
  position?: number
  invite?: Prod.Offer
  clip?: Prod.Video
  id: string
  name: string
  artist: string
  feat: string
  day: number
  streams: number
  income: number
  score: number
  beat: Beat
  album: boolean
  share: number
}
type Booking = { artist: string; city: string; day: number; fee: number; income: number; crowd: number }
export type Game = {
  projects?: Projects.Projects
  agenda?: Agenda
  chat?: Chat
  memories?: L.Memories
  dynasty?: Dyn.Dynasty
  heritage?: string[]
  training?: number[]
  rollout?: V.Rollout
  journal?: V.Journal
  version: 2
  industry?: I.Industry
  life?: Social.Life
  empire?: Business.Empire
  honors?: H.Honors
  world?: W.World
  live?: number[]
  label: string
  day: number
  cash: number
  rep: number
  income: number
  team: Artist[]
  tracks: Track[]
  bookings: Booking[]
  gear: string[]
  likes: string[]
  goals: string[]
  log: string[]
  history: number[]
  challenge: number
  record: number
  events: string[]
  promo: number
}
export const fresh = (label = 'Empire Records'): Game => ({
  chat: freshChat(),
  version: 2,
  label,
  day: 1,
  cash: INITIAL_BUDGET,
  rep: INITIAL_REPUTATION,
  income: 0,
  team: [],
  tracks: [],
  bookings: [],
  gear: [],
  likes: [],
  goals: [],
  log: [],
  history: [INITIAL_BUDGET],
  challenge: 0,
  record: 0,
  events: [],
  promo: 0,
})
export function career(label: string, mode: number) {
  const g = fresh(label)
  H.get(g).mode = mode
  if (mode === 1) {
    g.cash = 5e6
    g.gear = gear.map((t) => t.id)
  }
  if (mode === 2) {
    const a = artists[0]
    sign(g, a, a.requestedRoyalty, 30, a.requestedAdvance)
    g.cash = 5000
    g.rep = 0
    g.team[0].fans = 75
    g.team[0].currentContract.advance = 0
  }
  if (mode === 3) g.cash = 250000
  g.history = [g.cash]
  return g
}
export const fmt = (n: number) => Math.round(n).toLocaleString('fr-FR')
export const money = (n: number) => fmt(n) + ' €'
export const short = (n: number) =>
  Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
export const sum = (arr: number[]) => arr.reduce((s, n) => s + n, 0)
export const fans = (g: Game) => sum(g.team.filter((a) => a.until >= g.day).map((a) => a.fans))
export const streams = (g: Game) => sum(g.tracks.map((t) => t.streams))
export const shows = (g: Game) => sum(g.team.map((a) => a.shows))
export const active = (g: Game, a: Artist) => a.until >= g.day
export const trend = (g: Game) =>
  ['R&B', 'Pop', 'Hip-Hop', 'Électro', 'Trap', 'Rock', 'Afrobeat', 'House', 'K-Pop', 'Reggaeton'][
    Math.floor((g.day - 1) / 3) % 10
  ]
export const skill = (a: Artist, n: number) => a.skills.find((s) => s.type === skills[n])?.level || 1
export const trainingPrice = (a: Artist, n: number) => 1000 + skill(a, n) * 2000
export const gear = [
  { id: 'mic', name: 'Micro à lampe', cost: 45000, desc: '+8 points de qualité sur chaque sortie.' },
  { id: 'desk', name: 'Console analogique', cost: 84000, desc: '−25 % sur les frais de production.' },
  { id: 'light', name: 'Scène immersive', cost: 72000, desc: '+25 % de recettes sur les prochaines dates.' },
  { id: 'room', name: 'Salon privé', cost: 63000, desc: '+15 d’énergie par artiste chaque nuit.' },
  { id: 'radio', name: 'Réseau radio', cost: 95000, desc: '+30 % d’écoutes au lancement.' },
  {
    id: 'academy',
    name: 'Salle de répétition',
    cost: 36000,
    desc: 'Double les points de compétence des entraînements.',
  },
]
export const goals: [string, number, (g: Game) => number, number, string][] = [
  ['Signe ton premier artiste', 1, (g) => g.team.length, 10000, 'Explorer'],
  ['Publie ton premier titre', 1, (g) => g.tracks.length, 15000, 'Studio'],
  ['Donne deux concerts', 2, shows, 25000, 'Tournées'],
  ['Réunis 25 000 fans', 25000, fans, 30000, 'Artistes'],
  ['Produis une collaboration', 1, (g) => g.tracks.filter((t) => t.feat).length, 40000, 'Studio'],
  ['Atteins un million d’écoutes', 1e6, streams, 100000, 'Studio'],
  ['Donne dix concerts', 10, shows, 120000, 'Tournées'],
  ['Gagne un million d’euros', 1e6, (g) => g.income, 150000, 'Studio'],
  ['Deviens le premier label', 1, (g) => (rankings(g)[0].mine ? 1 : 0), 250000, 'Classement'],
]
// Keep original mission keys stable across imported careers.
const milestones: [string, number[], (g: Game) => number, string][] = [
  ['Artistes signés', [2, 4, 8], (g) => g.team.length, 'Explorer'],
  ['Titres publiés', [5, 15, 35, 75, 150], (g) => g.tracks.length, 'Studio'],
  ['Albums publiés', [2, 6, 15], (g) => g.tracks.filter((t) => t.album).length, 'Studio'],
  ['Duos produits', [4, 12, 30], (g) => g.tracks.filter((t) => t.feat).length, 'Studio'],
  ['Pays représentés', [3, 6, 10], (g) => new Set(g.team.map((a) => a.country)).size, 'Explorer'],
  ['Étoiles en live', [1, 6, 12, 18, 24], stars, 'Live Tour'],
  ['Concerts donnés', [6, 30, 75, 160], shows, 'Tournées'],
  ['Équipements acquis', [1, 3, 6], (g) => g.gear.length, 'Matériel'],
  ['Fans du label', [100000, 500000, 2000000, 5000000], fans, 'Tournées'],
  ['Écoutes cumulées', [10000000, 50000000, 250000000], streams, 'Studio'],
  [
    'Niveau de ton meilleur artiste',
    [2, 4, 6],
    (g) => Math.max(0, ...g.team.map((a) => a.level)),
    'Artistes',
  ],
  ['Disques d’or ou mieux', [3, 15], (g) => g.tracks.filter((t) => t.streams >= 1e6).length, 'Studio'],
]
for (let step = 0; step < 5; step++)
  for (const [name, targets, fn, page] of milestones) {
    const target = targets[step]
    if (target) goals.push([name + ' · ' + short(target), target, fn, 6000 * (step + 1), page])
  }

// Append only: original indices m0…m49 remain attached to their mission families.
const endurance: typeof milestones = [
  ['Demandes satisfaites', [5, 25, 75], (g) => g.agenda?.completed ?? 0, 'Messages'],
  ['Promesses tenues après négociation', [3, 10, 30], (g) => g.agenda?.compromises ?? 0, 'Messages'],
  [
    'Artistes avec 85 de confiance ou plus',
    [2, 5, 10],
    (g) => g.team.filter((a) => W.trust(a) >= 85).length,
    'Artistes',
  ],
  ['Clips publiés', [4, 18, 50], (g) => g.tracks.filter((t) => t.clip).length, 'Plateformes'],
  [
    'Jours distincts avec une sortie',
    [10, 45, 120],
    (g) => new Set(g.tracks.map((t) => t.day)).size,
    'Studio',
  ],
  [
    'Semaines distinctes avec une sortie',
    [4, 12, 30],
    (g) => new Set(g.tracks.map((t) => Math.floor((t.day - 1) / 7))).size,
    'Studio',
  ],
  [
    'Artistes ayant donné dix concerts',
    [2, 5, 10],
    (g) => g.team.filter((a) => a.shows >= 10).length,
    'Tournées',
  ],
  [
    'Invités différents sur tes titres',
    [4, 12, 25],
    (g) => new Set(g.tracks.filter((t) => t.feat).map((t) => t.feat)).size,
    'Studio',
  ],
  [
    'Artistes avec un album',
    [2, 6, 12],
    (g) => new Set(g.tracks.filter((t) => t.album).map((t) => t.artist)).size,
    'Studio',
  ],
  [
    'Artistes avec 100 000 fans',
    [2, 6, 12],
    (g) => g.team.filter((a) => a.fans >= 100000).length,
    'Artistes',
  ],
]
for (let step = 0; step < 3; step++)
  for (const [name, targets, fn, page] of endurance) {
    const n = targets[step]
    goals.push([name + ' · ' + n, n, fn, [18000, 42000, 90000][step], page])
  }
export function collectMissions(g: Game, ids: number[]) {
  if (
    !ids.length ||
    new Set(ids).size !== ids.length ||
    ids.some(
      (i) => !Number.isInteger(i) || !goals[i] || g.goals.includes('m' + i) || goals[i][2](g) < goals[i][1],
    )
  )
    throw Error('Mission indisponible.')
  const reward = sum(ids.map((i) => goals[i][3]))
  g.goals.push(...ids.map((i) => 'm' + i))
  g.cash += reward
  return (
    (ids.length === 1 ? 'Mission accomplie' : ids.length + ' missions accomplies') + ' · +' + money(reward)
  )
}
export function rankings(g: Game) {
  return [
    ...(g.world?.labels ?? W.initial(g.day)).map((l) => ({ ...l, mine: false })),
    { name: g.label, mine: true, score: fans(g) },
  ].sort((a, b) => b.score - a.score)
}
export const addLog = (g: Game, text: string) => {
  g.log = ['J' + g.day + ' · ' + text, ...g.log].slice(0, 40)
}
function pay(g: Game, amount: number) {
  if (!Number.isFinite(amount) || amount < 0 || amount > g.cash) throw Error('Budget insuffisant.')
  g.cash -= amount
}
function earn(g: Game, amount: number) {
  g.cash += amount
  g.income += amount
}
function get(g: Game, id: string) {
  const a = g.team.find((a) => a.id === id)
  if (!a || !active(g, a)) throw Error('Renouvelle le contrat dans Artistes.')
  return a
}
function work(a: Artist, effort: number) {
  if (a.energy < effort) throw Error('Énergie insuffisante. Passe au jour suivant.')
  a.energy -= effort
}
function xp(a: Artist, n: number) {
  Object.assign(a, applyExperience(a, n))
}
export const demand = (a: Artist, rate: number, duration: number) =>
  Math.max(
    500,
    Math.ceil(
      (a.requestedAdvance * (1 + (a.requestedRoyalty - rate) * 0.034) * (duration === 60 ? 1.32 : 1)) / 500,
    ) * 500,
  )
export function buy(g: Game, id: string, i: number) {
  const a = I.roster(g, i).find((t) => t.id === id)
  if (!a) throw Error('Artiste indisponible.')
  const cost = Social.transferCost(g, a, i)
  if (g.cash < cost) throw Error('Budget insuffisant.')
  const l = Social.life(g)
  delete l.departures[id]
  const message = sign(g, a, a.requestedRoyalty, 30, cost, true)
  const rival = g.world!.labels[i]
  rival.budget += cost
  rival.score = Math.max(0, rival.score - a.fans)
  Social.rapport(g, i, 4)
  return message
}
export function sign(g: Game, a: Artist, rate: number, duration: number, price: number, transfer = false) {
  if (g.dynasty?.leave?.[a.id] >= g.day) throw Error('Renégociation possible J' + (g.dynasty.leave[a.id] + 1))
  if (Dyn.retired(g, a.id) || g.team.some((t) => t.id === a.id && t.age >= Dyn.limit(t)))
    throw Error('Artiste à la retraite.')
  if (!transfer && W.rivals.some((_, i) => I.roster(g, i).some((t) => t.id === a.id)))
    throw Error('Passe par le marché des transferts.')
  if (transfer && !g.world) W.post(g, g.label, 'Accord de transfert')
  const present = g.team.find((t) => t.name === a.name)
  if (present && active(g, present)) throw Error('Artiste déjà sous contrat.')
  if (!transfer && price < demand(a, rate, duration))
    throw Error('Offre refusée. Augmente la prime ou les royalties.')
  pay(g, price)
  const member = present || structuredClone(a)
  if (!present) {
    g.team.push(member)
    W.invite(g, member)
    W.post(g, member.name, 'Je rejoins ' + g.label + ' !', member.id)
  }
  if (present && W.trust(member) < 35) member.relationship = 45
  member.until = g.day + duration - 1
  member.currentContract = { artistId: member.id, advance: price, royalty: rate, duration, status: 'active' }
  g.rep += present ? 1 : 5
  g.likes = g.likes.filter((id) => id !== a.id)
  return member.name + ' signe pour ' + duration + ' jours · −' + money(price)
}
export function train(g: Game, id: string, n: number) {
  const a = get(g, id),
    price = trainingPrice(a, n)
  if (g.dynasty?.breaks?.[id] >= g.day) throw Error('Repos obligatoire.')
  if (skill(a, n) >= 10) throw Error('Compétence au maximum.')
  work(a, 15)
  pay(g, price)
  Object.assign(
    a,
    addSkillXPWithReport(
      a,
      skills[n],
      (40 + skill(a, n) * 30) * ((g.gear.includes('academy') ? 2 : 1) * (gift(a, 5) ? 2 : 1)),
    ).artist,
  )
  const lessons = (V.journal(g).lessons ??= {})
  lessons[id] = (lessons[id] || 0) + 1
  xp(a, 40)
  return a.name + ' · Entraînement terminé · −' + money(price)
}
export const cost = (g: Game, album: boolean, promo: number, format = '') =>
  ((album
    ? format === 'EP'
      ? 30000
      : format === 'Mixtape'
        ? 18000
        : 52000
    : g.honors?.mode === 2 && g.tracks.length < 3
      ? 2400
      : 12000) *
    (g.gear.includes('desk') ? 0.75 : 1) *
    (100 - (g.training?.[1] || 0) * 3)) /
    100 +
  promo
export function publish(
  g: Game,
  id: string,
  title: string,
  beat: Beat,
  album: boolean,
  promo: number,
  guest: string,
  invite?: Prod.Offer,
  extra?: I.Song[],
  format = '',
) {
  const ep = album && format === 'EP',
    tape = album && format === 'Mixtape'
  const effort = album ? (ep || tape ? 45 : 60) : 30
  const a = get(g, id),
    feat = invite ? Prod.checkOffer(g, a, guest, invite) : guest ? get(g, guest) : null
  if (g.dynasty?.breaks?.[id] >= g.day || g.dynasty?.breaks?.[guest] >= g.day)
    throw Error('Repos obligatoire avant de revenir au studio.')
  if (!title.trim() || title.length > 48 || feat === a) throw Error('Vérifie le titre et la collaboration.')
  if (g.tracks.some((t) => t.name.toLowerCase() === title.trim().toLowerCase() && t.artist === id))
    throw Error('Ce titre figure déjà au catalogue.')
  const more = album ? (extra ?? I.sides(beat, title)) : []
  if (
    album &&
    (more.length < (ep || tape ? 2 : 6) ||
      more.length > (ep ? 5 : 19) ||
      new Set([...more.map((m) => m.name.trim().toLowerCase()), title.trim().toLowerCase()]).size !==
        more.length + 1 ||
      more.some(
        (m) =>
          !m.name.trim() ||
          m.name.length > 48 ||
          !m.beat.rows.flat().some(Boolean) ||
          g.tracks.some((t) => t.artist === id && t.name.toLowerCase() === m.name.trim().toLowerCase()),
      ))
  )
    throw Error('Vérifie les titres et les pistes de cet album.')
  const density = sum(beat.rows.map((r) => r.filter(Boolean).length))
  if (!density) throw Error('Ajoute des notes au séquenceur.')
  if (a.energy < effort || (!invite && feat && feat.energy < 20)) throw Error('Énergie insuffisante.')
  const price = cost(g, album, promo, format) + (invite?.fee || 0)
  pay(g, price)
  work(a, effort)
  if (feat && !invite) work(feat, 20)
  const quality =
    Projects.rank(g, 'studio') +
    (g.training?.[0] || 0) +
    a.potential * 0.32 +
    a.charisma * 0.14 +
    skill(a, 0) * 2 +
    skill(a, 1) * 1.5 +
    skill(a, 5) +
    (W.level(g) - 1) * 0.5 +
    (W.trust(a) >= 80 ? 3 : 0) +
    a.level +
    (g.gear.includes('mic') ? 8 : 0) +
    (trend(g) === a.genre ? 9 : 0) +
    (feat ? (Social.chemistry(g, a, feat) - 35) / 5 : 0) +
    ((a.mood ?? 90) - 90) / 5 +
    (Business.hired(g, 1) ? 4 : 0) +
    (gift(a, 1) ? 5 : 0) +
    I.songwriting(beat).total * 2 +
    Math.floor(Math.random() * 8)
  const score = Math.min(100, Math.round(quality))
  const boostLaunch = V.bonus(g, id)
  const reach =
    (g.training?.[2] || 0) * 0.04 +
    1 +
    (g.empire?.branches.length || 0) * 0.025 +
    promo / 35000 +
    (g.gear.includes('radio') ? 0.3 : 0) +
    skill(a, 3) * 0.035 +
    g.promo * 0.01
  const listens = Math.round(
    (Math.sqrt(a.fans) * 490 + Math.sqrt(feat?.fans || 0) * 260 + score ** 2 * 10) *
      reach *
      (1 + boostLaunch) *
      (feat ? 1 + Projects.rank(g, 'duo') * 0.06 : 1) *
      (Dyn.group(g, id, guest) && Dyn.bond(g, id, guest) >= 0 ? 1.15 : 1) *
      (Dyn.allied(g) ? 1.12 : 1) *
      (gift(a, 2) ? 1.2 : 1) *
      (tape ? 3 : ep ? 2 : album ? 3.4 : 1),
  )
  const share =
    1 - (a.currentContract.royalty + (invite?.royalty ?? feat?.currentContract.royalty ?? 0)) / 100
  const income = tape
    ? 0
    : Math.round(listens * 0.014 * share + score ** 2 * (ep ? 4.5 : album ? 8 : 2.4) * share)
  const track = {
    id: crypto.randomUUID(),
    name: title.trim(),
    artist: id,
    feat: guest,
    organic: promo === 0,
    format,
    ...(invite ? { invite: { ...invite } } : {}),
    day: g.day,
    streams: listens,
    income,
    score,
    beat: feat ? { ...beat, duet: artists.findIndex((x) => x.id === guest) + 1 } : beat,
    album,
    share,
  }
  if (album) {
    const songs = [{ name: title, beat: track.beat }, ...more]
    const weights = songs.map((t, i) => (i === 0 ? 2 : 1) * (4 + I.songwriting(t.beat).total))
    const totalWeight = sum(weights)
    let left = listens,
      cash = income
    const albumTracks = songs.map((song, i) => {
      const fraction = weights[i] / totalWeight
      const streams = i === songs.length - 1 ? left : Math.floor(listens * fraction),
        take = i === songs.length - 1 ? cash : Math.floor(income * fraction)
      left -= streams
      cash -= take
      return {
        ...track,
        name: song.name.trim(),
        beat: song.beat,
        album: i === 0 && !ep && !tape,
        feat: i === 0 ? guest : '',
        invite: i === 0 ? invite : undefined,
        release: track.id,
        position: i + 1,
        id: i ? crypto.randomUUID() : track.id,
        streams,
        income: take,
        score: Math.max(
          1,
          Math.min(100, score + 2 * (I.songwriting(song.beat).total - I.songwriting(beat).total)),
        ),
      }
    })
    g.tracks.unshift(...albumTracks)
  } else g.tracks.unshift(track)
  if (boostLaunch) {
    delete g.rollout
    W.post(
      g,
      'BeatStream',
      title + ' · campagne réussie · +' + Math.round(boostLaunch * 100) + ' % au lancement',
      id,
    )
  }
  if (invite && feat) W.post(g, feat.name, 'En featuring avec ' + a.name + ' sur « ' + track.name + ' » !')
  const partner = Dyn.allied(g)
  if (partner) g.world.labels[partner.i].budget += Math.round(income * 0.05)
  earn(g, income)
  g.promo = 0
  g.rep += Math.ceil(score / 17)
  const boost = feat && (gift(a, 3) || gift(feat, 3)) ? 1.4 : 1
  a.fans += Math.round(listens * 0.036 * boost)
  a.totalRevenue = (a.totalRevenue || 0) + income
  Object.assign(
    a,
    allocateSkillXPForRelease(a, { buzz: score, revenue: income, collaborators: guest ? [guest] : [] })
      .artist,
  )
  xp(a, album ? 160 : 85)
  if (feat && !invite) {
    Dyn.change(g, id, feat.id, 18)
    feat.fans += Math.round(listens * 0.018 * boost)
    xp(feat, 55)
  }
  return title + ' · ' + fmt(listens) + ' écoutes · +' + money(income)
}
export const cities = [
  'Paris',
  'Toulouse',
  'Lyon',
  'Londres',
  'Lagos',
  'Berlin',
  'Tokyo',
  'Séoul',
  'Montréal',
  'New York',
  'Rio',
  'Madrid',
]
export const venues = [
  { name: 'Club', fee: 2400, cap: 480, price: 16 },
  { name: 'Festival', fee: 19600, cap: 2400, price: 19 },
  { name: 'Arena', fee: 148000, cap: 15000, price: 20 },
]
export function quote(g: Game, a: Artist, n: number, city = cities[0], ticket = 100) {
  const country = I.location[cities.indexOf(city)] || a.country,
    local = I.popularity(g, a, country)
  const last = Math.max(
    g.industry?.visits[a.id + city] || -100,
    ...g.bookings.filter((b) => b.artist === a.id && b.city === city).map((b) => b.day),
  )
  const demand = (0.42 + local / 90) * (last > g.day - 7 ? 0.6 : 1) * (2.25 - ticket / 80)
  const v = venues[n],
    crowd = Math.min(
      v.cap,
      Math.round(demand * (a.fans * 0.085 + skill(a, 2) * 100 + a.charisma * 1.6) * (1 + skill(a, 4) * 0.03)),
    )
  return {
    ...v,
    crowd,
    local,
    country,
    income: Math.round(
      Math.round((crowd * v.price * ticket) / 100) *
        (g.gear.includes('light') ? 1.25 : 1) *
        (gift(a, 0) ? 1.15 : 1) *
        (1 + stars(g) / 100) *
        (1 + Projects.rank(g, 'stage') * 0.04),
    ),
  }
}
export function book(g: Game, id: string, route: string[], n: number, ticket = 100) {
  if (![80, 100, 120].includes(ticket) || route.some((c) => !cities.includes(c)) || !venues[n])
    throw Error('Circuit invalide.')
  const a = get(g, id)
  if (!route.length || new Set(route).size !== route.length) throw Error('Choisis des villes différentes.')
  const first = Math.max(g.day, ...g.bookings.filter((b) => b.artist === a.id).map((b) => b.day)) + 1
  if (first + route.length - 1 > a.until) throw Error('La tournée dépasse la fin du contrat.')
  const fest = g.empire?.festival
  if (fest?.ids.includes(id) && fest.date >= first && fest.date < first + route.length)
    throw Error('Un festival est déjà prévu à cette date.')
  pay(g, venues[n].fee * route.length)
  route.forEach((city, i) => {
    const { fee, income, crowd } = quote(g, a, n, city, ticket)
    g.bookings.push({ artist: id, city, day: first + i, fee, income, crowd })
  })
  return (
    a.name +
    ' · ' +
    route.length +
    (route.length === 1 ? ' date réservée' : ' dates réservées') +
    ' dès J' +
    first
  )
}
export function next(g: Game) {
  const opening = g.cash
  finishRequests(g)
  Projects.finishProject(g)
  H.finish(g)
  if (g.day === 100 && g.honors?.mode === 3) g.honors.score = fans(g) + Math.round(g.cash / 10) + g.rep * 100
  I.closeWeek(g)
  g.day++
  Dyn.calendar(g)
  W.tick(g)
  Dyn.finance(g)
  dailyVoices(g)
  I.newRelease(g)
  Social.follow(g)
  let revenue = 0
  for (const a of g.team) {
    a.energy = Math.min(100, a.energy + (g.gear.includes('room') ? 45 : 30) + (gift(a, 4) ? 12 : 0))
    if (!active(g, a)) a.currentContract.status = 'expired'
  }
  const sizes = new Map<string, number>()
  for (const t of g.tracks) if (t.release) sizes.set(t.release, (sizes.get(t.release) || 0) + 1)
  for (const t of g.tracks) {
    if (t.clip && g.day - t.clip.day <= 6)
      Prod.addViews(g, t, Math.round(Prod.expected(t, t.clip.scene) / (1 + g.day - t.clip.day)))
    const count = Math.floor(
      (1250 * t.score) / Math.sqrt(t.release ? sizes.get(t.release)! : 1) / (g.day - t.day + 2) ** 1.35,
    )
    const amount = t.format === 'Mixtape' ? 0 : Math.round(count * 0.009 * t.share)
    t.streams += count
    t.income += amount
    revenue += amount
  }
  const today = g.bookings.filter((b) => b.day === g.day)
  for (const b of today) {
    const a = get(g, b.artist)
    W.post(g, a.name, 'Merci ' + b.city + ' pour ce concert !', a.id)
    const takings = Math.round(b.income * (a.energy < 45 ? 0.75 : 1))
    a.energy = Math.max(0, a.energy - 22)
    a.fans += Math.round(b.crowd * 0.45)
    a.shows++
    const region = I.location[cities.indexOf(b.city)]
    if (region) {
      const x = I.state(g)
      x.visits[a.id + b.city] = g.day
      x.local[region] = Math.min(80, (x.local[region] || 0) + 4)
    }
    Object.assign(a, allocateSkillXPForEvent(a, { type: 'Concert', rewards: { experience: 50 } }).artist)
    xp(a, 60)
    g.rep += 3
    revenue += takings
    addLog(g, b.city + ' · ' + a.name + ' · +' + money(takings))
  }
  g.bookings = g.bookings.filter((b) => b.day > g.day)
  earn(g, revenue)
  if (g.dynasty.loan && g.dynasty.dues < g.day) Dyn.repay(g)
  Business.operate(g)
  V.resolve(g)
  L.tick(g)
  V.deadline(g)
  inviteRequests(g)
  Projects.projectNews(g)
  H.unlock(g)
  g.history = [...g.history, g.cash].slice(-28)
  return (
    'Jour ' +
    g.day +
    ' · ' +
    (today.length ? today.length + (today.length === 1 ? ' concert · ' : ' concerts · ') : '') +
    (g.cash >= opening ? '+' : '') +
    money(g.cash - opening) +
    ' · Énergie restaurée'
  )
}
// Every three days, the player gets one time-limited choice between cash and growth.
const deals = [
  ...W.deals,
  [
    'Une radio locale veut une session live',
    'Prends le cachet ou finance la diffusion nationale.',
    8500,
    5500,
    2400,
  ],
  [
    'Un festival propose une première partie',
    'Choisis un cachet garanti ou investis dans une scénographie qui attire du public.',
    14500,
    8500,
    3700,
  ],
  [
    'Un collectif veut remixer ton catalogue',
    'Cède une licence ou partage gratuitement le remix pour élargir ton public.',
    12000,
    0,
    1800,
  ],
  [
    'Une marque propose une campagne',
    'Accepte le partenariat ou organise un concert indépendant pour tes fans.',
    21000,
    12000,
    5600,
  ],
] as const
export function opportunity(g: Game) {
  if (g.day % 3 !== 0 || g.events.includes('deal' + g.day) || !g.team.some((a) => active(g, a))) return null
  const [title, desc, fee, cost, audience] = deals[g.world?.offers[0] ?? (g.day / 3 - 1) % deals.length]
  return { title, desc, fee, cost, audience }
}
export function decide(g: Game, id: string, growth: boolean) {
  const deal = opportunity(g),
    artist = get(g, id)
  if (!deal) throw Error('Proposition expirée.')
  if (growth) {
    pay(g, deal.cost)
    artist.fans += deal.audience
    g.rep += 4
  } else earn(g, deal.fee)
  g.events.push('deal' + g.day)
  return (
    artist.name +
    ' · ' +
    (growth ? '+' + fmt(deal.audience) + ' fans · +4 de réputation' : '+' + money(deal.fee))
  )
}
export function restore(raw: any): Game {
  const old = raw?.gameState || raw
  if (!old || !Number.isInteger(old.day) || old.day < 1) throw Error('Fichier de partie invalide.')
  if (old.version === 2) {
    if (
      !['cash', 'income', 'record', 'rep', 'challenge', 'promo'].every((k) => Number.isFinite(old[k])) ||
      typeof old.label !== 'string' ||
      !['team', 'tracks', 'gear', 'history', 'bookings', 'goals', 'likes', 'log', 'events'].every((k) =>
        Array.isArray(old[k]),
      ) ||
      (old.journal !== undefined &&
        (!old.journal?.chapter ||
          (old.journal.seed !== undefined &&
            (!Number.isInteger(old.journal.seed) || old.journal.seed < 0 || old.journal.seed >= 150)) ||
          (old.journal.cursor !== undefined &&
            (!Number.isSafeInteger(old.journal.cursor) || old.journal.cursor < 0)) ||
          !Object.values(old.journal.chapter).every((n: number) => Number.isInteger(n) && n >= 0) ||
          !Array.isArray(old.journal.entries) ||
          !old.journal.entries.every((t) => typeof t === 'string') ||
          (old.journal.pending &&
            (!old.team.some((a) => a.id === old.journal.pending.id) ||
              !Number.isInteger(old.journal.pending.k) ||
              !V.objectives[old.journal.pending.k] ||
              (old.journal.pending.episode === undefined
                ? old.journal.pending.k >= 5
                : !Number.isInteger(old.journal.pending.episode) ||
                  old.journal.pending.episode < 0 ||
                  old.journal.pending.episode >= 150) ||
              !Number.isInteger(old.journal.pending.due))))) ||
      (old.rollout !== undefined &&
        (!old.team.some((a) => a.id === old.rollout?.id) ||
          !Number.isInteger(old.rollout.start) ||
          typeof old.rollout.teaser !== 'boolean')) ||
      (old.training !== undefined &&
        (!Array.isArray(old.training) ||
          old.training.length !== 3 ||
          !old.training.every((n) => Number.isInteger(n) && n >= 0 && n <= 5))) ||
      (old.heritage !== undefined &&
        (!Array.isArray(old.heritage) || !old.heritage.every((t) => typeof t === 'string'))) ||
      !Projects.validProjects(old) ||
      !validAgenda(old.agenda) ||
      !validChat(old.chat) ||
      !L.valid(old) ||
      !Dyn.valid(old.dynasty) ||
      !Business.valid(old.empire) ||
      (old.empire?.festival &&
        (!old.empire.festival.ids.every((id: string) =>
          old.team.some((a: any) => a.id === id && a.until >= old.empire.festival.date),
        ) ||
          old.empire.festival.date <= old.day)) ||
      !H.valid(old.honors) ||
      !Social.valid(old.life) ||
      (old.life?.story && !old.team.some((a: any) => a.id === old.life.story.id)) ||
      !I.valid(old.industry) ||
      !W.valid(old.world) ||
      !validScores(old.live) ||
      !old.history.every(Number.isFinite) ||
      old.history.length > 28 ||
      !old.log.every((l: any) => typeof l === 'string') ||
      !old.team.every(
        (a: any) =>
          typeof a?.name === 'string' &&
          typeof a.id === 'string' &&
          typeof a.genre === 'string' &&
          typeof a.bio === 'string' &&
          typeof a.avatar === 'string' &&
          Array.isArray(a.skills) &&
          a.skills.every((v: any) => v && Number.isFinite(v.level) && Number.isFinite(v.experience)) &&
          Number.isFinite(a.currentContract?.royalty) &&
          [
            'energy',
            'fans',
            'shows',
            'until',
            'potential',
            'charisma',
            'level',
            'requestedRoyalty',
            'requestedAdvance',
          ].every((k) => Number.isFinite(a[k])),
      ) ||
      !old.bookings.every(
        (b: any) =>
          typeof b?.city === 'string' &&
          old.team.some((a: any) => a.id === b.artist && a.until >= b.day) &&
          Number.isFinite(b.income) &&
          Number.isFinite(b.crowd),
      ) ||
      !old.tracks.every(
        (t: any) =>
          (t?.format === undefined || ['', 'EP', 'Album', 'Mixtape'].includes(t.format)) &&
          typeof t?.name === 'string' &&
          typeof t.id === 'string' &&
          old.team.some((a: any) => a.id === t.artist) &&
          (t.organic === undefined || typeof t.organic === 'boolean') &&
          (t.release === undefined ||
            (typeof t.release === 'string' &&
              Number.isInteger(t.position) &&
              t.position >= 1 &&
              t.position <= 20)) &&
          (t.invite === undefined || (Prod.validOffer(t.invite) && t.invite.id === t.feat)) &&
          (t.clip === undefined ||
            (Prod.validClip(t.clip) &&
              t.clip.day <= old.day &&
              old.team.some((a: any) => a.id === t.artist))) &&
          ['score', 'streams', 'day', 'share', 'income'].every((k) => Number.isFinite(t[k])) &&
          t.day <= old.day &&
          Array.isArray(t.beat?.rows) &&
          t.beat.rows.length === 5 &&
          t.beat.rows.every(
            (row: any) =>
              Array.isArray(row) && row.length === 16 && row.every((v: any) => typeof v === 'boolean'),
          ) &&
          Number.isInteger(t.beat.key) &&
          t.beat.key >= 0 &&
          t.beat.key < 12 &&
          Number.isInteger(t.beat.bpm) &&
          t.beat.bpm >= 65 &&
          t.beat.bpm <= 180,
      )
    )
      throw Error('Partie incomplète.')
    if (!old.chat) {
      old.chat = freshChat()
      if (old.journal?.cursor) old.chat.legacyOrder = true
    }
    expire(old)
    return old
  }
  if (!Array.isArray(old.signedArtists) || !Number.isFinite(old.budget) || typeof old.labelName !== 'string')
    throw Error('Format non reconnu.')
  const g = fresh(old.labelName)
  g.cash = old.budget
  g.day = old.day
  g.rep = old.reputation || 10
  g.income = old.totalEarnings || 0
  g.history = [g.cash]
  g.team = old.signedArtists.map((a: any) => {
    const base = artists.find((x) => x.name === a.name) || artists[0]
    const member = {
      ...base,
      ...a,
      skills: a.skills?.length ? a.skills : base.skills,
      avatar: base.avatar || '',
      portrait: base.name === a.name ? base.portrait : undefined,
      country: markets[countries.indexOf(a.country)] || a.country,
      fans: Math.max(a.fans || 0, Math.round((old.fans || 0) / old.signedArtists.length), a.fame * 147 || 0),
      until: g.day + 29,
      shows: 0,
      currentContract: {
        ...base.currentContract,
        ...a.currentContract,
        status: 'active',
        duration: 30,
        royalty: Math.min(40, a.currentContract?.royalty ?? 15),
      },
    }
    for (const t of a.releaseHistory || [])
      g.tracks.push({
        id: t.id,
        artist: a.id,
        feat: '',
        name: t.songTitle,
        day: g.day,
        streams: t.streams || 0,
        income: t.revenue || 0,
        score: t.buzz || 50,
        beat: beatFor(a.name, a.genre),
        share: 0.85,
        album: t.type === 'album',
      })
    return member
  })
  g.gear = gear.slice(0, old.equipment?.length || 0).map((e) => e.id)
  return restore(g)
}
export function successor(g: Game, name: string) {
  if (!g.honors?.awards.length) throw Error('Termine une saison.')
  const next = career(name, 0)
  const top = [...g.tracks].sort((a, b) => b.streams - a.streams)[0]
  const wins = sum(g.honors.awards.map((a) => a.winners.filter((t) => t.mine).length))
  next.heritage = [
    g.label +
      ' · ' +
      wins +
      ' trophées · ' +
      (top ? top.name + ' · ' + fmt(top.streams) + ' écoutes' : 'Aucune sortie'),
    ...(g.heritage || []),
  ].slice(0, 20)
  next.rep += 5
  return next
}
