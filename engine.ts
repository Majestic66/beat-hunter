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
  version: 2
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
export const fmt = (n: number) => Math.round(n).toLocaleString('fr-FR')
export const money = (n: number) => fmt(n) + ' €'
export const short = (n: number) =>
  Intl.NumberFormat('fr-FR', { notation: 'compact', maximumFractionDigits: 1 }).format(n)
export const sum = (arr: number[]) => arr.reduce((s, n) => s + n, 0)
export const fans = (g: Game) => sum(g.team.map((a) => a.fans))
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
  ['Joue dans dix salles', 10, shows, 120000, 'Tournées'],
  ['Gagne un million d’euros', 1e6, (g) => g.income, 150000, 'Studio'],
  ['Deviens le premier label', 1, (g) => (rankings(g)[0].mine ? 1 : 0), 250000, 'Classement'],
]
export function rankings(g: Game) {
  const rivals = [
    'Starlight Entertainment',
    'Underground Beats',
    'Electric Sounds',
    'Velvet Club',
    'Midnight FM',
  ]
  return [
    ...rivals.map((name, i) => ({
      name,
      mine: false,
      score: [105000, 67000, 32000, 17000, 6000][i] + Math.floor((g.day - 1) * (460 - i * 60)),
    })),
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
export function sign(g: Game, a: Artist, rate: number, duration: number, price: number) {
  const present = g.team.find((t) => t.name === a.name)
  if (present && active(g, present)) throw Error('Artiste déjà sous contrat.')
  if (price < demand(a, rate, duration)) throw Error('Offre refusée. Augmente la prime ou les royalties.')
  pay(g, price)
  const member = present || structuredClone(a)
  if (!present) g.team.push(member)
  member.until = g.day + duration - 1
  member.currentContract = { artistId: member.id, advance: price, royalty: rate, duration, status: 'active' }
  g.rep += present ? 1 : 5
  g.likes = g.likes.filter((id) => id !== a.id)
  return member.name + ' signe pour ' + duration + ' jours · −' + money(price)
}
export function train(g: Game, id: string, n: number) {
  const a = get(g, id),
    price = trainingPrice(a, n)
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
  xp(a, 40)
  return a.name + ' · Entraînement terminé · −' + money(price)
}
export const cost = (g: Game, album: boolean, promo: number) =>
  (album ? 52000 : 12000) * (g.gear.includes('desk') ? 0.75 : 1) + promo
export function publish(
  g: Game,
  id: string,
  title: string,
  beat: Beat,
  album: boolean,
  promo: number,
  guest: string,
) {
  const a = get(g, id),
    feat = guest ? get(g, guest) : null
  if (!title.trim() || title.length > 48 || feat === a) throw Error('Vérifie le titre et la collaboration.')
  if (g.tracks.some((t) => t.name.toLowerCase() === title.trim().toLowerCase() && t.artist === id))
    throw Error('Ce titre figure déjà au catalogue.')
  const density = sum(beat.rows.map((r) => r.filter(Boolean).length))
  if (!density) throw Error('Ajoute des notes au séquenceur.')
  const price = cost(g, album, promo)
  pay(g, price)
  work(a, album ? 60 : 30)
  if (feat) work(feat, 20)
  const quality =
    a.potential * 0.42 +
    a.charisma * 0.14 +
    skill(a, 0) * 2 +
    skill(a, 1) * 1.5 +
    skill(a, 5) +
    a.level +
    (g.gear.includes('mic') ? 8 : 0) +
    (trend(g) === a.genre ? 9 : 0) +
    (feat ? 7 : 0) +
    (gift(a, 1) ? 5 : 0) +
    (density >= 12 && density <= 48 ? 5 : 0) +
    Math.floor(Math.random() * 14)
  const score = Math.min(100, Math.round(quality))
  const reach =
    1 + promo / 35000 + (g.gear.includes('radio') ? 0.3 : 0) + skill(a, 3) * 0.035 + g.promo * 0.01
  const listens = Math.round(
    (Math.sqrt(a.fans) * 490 + Math.sqrt(feat?.fans || 0) * 260 + score ** 2 * 10) *
      reach *
      (gift(a, 2) ? 1.2 : 1) *
      (album ? 3.4 : 1),
  )
  const share = 1 - (a.currentContract.royalty + (feat?.currentContract.royalty || 0)) / 100
  const income = Math.round(listens * 0.014 * share + score ** 2 * (album ? 8 : 2.4) * share)
  const track = {
    id: crypto.randomUUID(),
    name: title.trim(),
    artist: id,
    feat: guest,
    day: g.day,
    streams: listens,
    income,
    score,
    beat,
    album,
    share,
  }
  g.tracks.unshift(track)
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
  if (feat) {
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
  { name: 'Festival', fee: 10800, cap: 2400, price: 24 },
  { name: 'Arena', fee: 64000, cap: 15000, price: 38 },
]
export function quote(g: Game, a: Artist, n: number) {
  const v = venues[n],
    crowd = Math.min(
      v.cap,
      Math.round((a.fans * 0.12 + skill(a, 2) * 100 + a.charisma * 1.6) * (1 + skill(a, 4) * 0.03)),
    )
  return {
    ...v,
    crowd,
    income: Math.round(
      crowd *
        v.price *
        (g.gear.includes('light') ? 1.25 : 1) *
        (gift(a, 0) ? 1.15 : 1) *
        (1 + stars(g) / 100),
    ),
  }
}
export function book(g: Game, id: string, route: string[], n: number) {
  const a = get(g, id),
    q = quote(g, a, n)
  if (!route.length) throw Error('Choisis une ville.')
  const first = Math.max(g.day, ...g.bookings.filter((b) => b.artist === a.id).map((b) => b.day)) + 1
  if (first + route.length - 1 > a.until) throw Error('La tournée dépasse la fin du contrat.')
  pay(g, q.fee * route.length)
  route.forEach((city, i) =>
    g.bookings.push({ artist: id, city, day: first + i, fee: q.fee, income: q.income, crowd: q.crowd }),
  )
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
  g.day++
  let revenue = 0
  for (const a of g.team) {
    a.energy = Math.min(100, a.energy + (g.gear.includes('room') ? 45 : 30) + (gift(a, 4) ? 12 : 0))
    if (!active(g, a)) a.currentContract.status = 'expired'
  }
  for (const t of g.tracks) {
    const count = Math.floor((1250 * t.score) / (g.day - t.day + 2) ** 1.35)
    const amount = Math.round(count * 0.009 * t.share)
    t.streams += count
    t.income += amount
    revenue += amount
  }
  const today = g.bookings.filter((b) => b.day === g.day)
  for (const b of today) {
    const a = get(g, b.artist)
    const takings = Math.round(b.income * (a.energy < 45 ? 0.75 : 1))
    a.energy = Math.max(0, a.energy - 22)
    a.fans += Math.round(b.crowd * 0.45)
    a.shows++
    Object.assign(a, allocateSkillXPForEvent(a, { type: 'Concert', rewards: { experience: 50 } }).artist)
    xp(a, 60)
    g.rep += 3
    revenue += takings
    addLog(g, b.city + ' · ' + a.name + ' · +' + money(takings))
  }
  g.bookings = g.bookings.filter((b) => b.day > g.day)
  earn(g, revenue)
  g.history = [...g.history, g.cash].slice(-28)
  return (
    'Jour ' +
    g.day +
    ' · ' +
    (today.length ? today.length + (today.length === 1 ? ' concert · ' : ' concerts · ') : '') +
    '+' +
    money(revenue) +
    ' · Énergie restaurée'
  )
}
// Every three days, the player gets one time-limited choice between cash and growth.
const deals = [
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
  const [title, desc, fee, cost, audience] = deals[(g.day / 3 - 1) % deals.length]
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
          typeof t?.name === 'string' &&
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
