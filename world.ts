import { proposal, exchange, expire } from './dialogue'
import * as Dyn from './dynasty'
import type { Game } from './engine'
import type { Artist } from './roster'
import { hash } from './roster'
export const titles = [
  'Bedroom Producer',
  'Indépendant',
  'Révélation locale',
  'Label régional',
  'Label national',
  'Hitmaker',
  'Major indépendante',
  'Empire international',
  'Légende musicale',
  'Icône mondiale',
  'Dynastie musicale',
  'Institution culturelle',
  'Label éternel',
]
export const gates = [0, 2, 5, 9, 14, 20, 27, 34, 42, 50, 60, 70, 80]
export const level = (g: Game) => gates.filter((x) => x <= g.goals.length).length
export const discs = ['Bronze', 'Argent', 'Or', 'Platine', 'Diamant', 'Légendaire', 'Immortel']
export const limits = [100000, 500000, 1e6, 5e6, 20e6, 1e8, 1e9]
export const medal = (n: number) => limits.filter((x) => n >= x).length
const traits = [
  'Ambition',
  'Humilité',
  'Ténacité',
  'Sens des affaires',
  'Vision',
  'Créativité',
  'Rébellion',
  'Charisme',
  'Perfectionnisme',
  'Sociabilité',
]
const keys = [
  'Ambitious',
  'Humble',
  'Stubborn',
  'Greedy',
  'Visionary',
  'Creative',
  'Rebellious',
  'Charismatic',
  'Perfectionist',
  'Social',
]
const prompts = [
  'Je rêve de jouer en tête d’affiche. On organise un showcase ?',
  'J’aimerais remercier les fans avec un concert intimiste.',
  'Je veux reprendre le refrain avec le groupe. Tu me suis ?',
  'Un sponsor nous propose un tournage. Je négocie une campagne ?',
  'Je vois bien une scène immersive pour la suite. On fait un essai ?',
  'J’ai une idée pour un clip en plan-séquence. On tente ?',
  'On improvise un concert sur un toit ce soir ?',
  'Je pourrais faire un live avec les fans. Tu m’aides ?',
  'Le mix manque de profondeur. Je réserve une session ?',
  'Je peux inviter un collectif local au studio ?',
]
const index = (a: Artist) => Math.max(0, keys.indexOf(a.personality))
export const trait = (a: Artist) => traits[index(a)]
export const trust = (a: Artist) =>
  Number.isFinite(a.relationship) ? Math.max(0, Math.min(100, a.relationship)) : 60
type Post = {
  reactions?: number
  comments?: string[]
  replied?: boolean
  day: number
  name: string
  text: string
  id?: string
  liked?: boolean
}
type Letter = { day: number; id: string; question: string; answer?: string }
export const rivals = [
  'Starlight Entertainment',
  'Underground Beats',
  'Electric Sounds',
  'Velvet Club',
  'Midnight FM',
]
export function initial(day: number) {
  return rivals.map((name, i) => ({
    name,
    score: [105000, 67000, 32000, 17000, 6000][i] + (day - 1) * (460 - i * 60),
    budget: 30000 + i * 5000,
    action: 'Prépare sa saison',
  }))
}
export type World = {
  labels: ReturnType<typeof initial>
  posts: Post[]
  mail: Letter[]
  offers: number[]
  bulletin: string
}
function world(g: Game) {
  return (g.world ??= { labels: initial(g.day), posts: [], mail: [], offers: [], bulletin: '' })
}
export function valid(w: World) {
  return (
    w === undefined ||
    (!!w &&
      Array.isArray(w.labels) &&
      w.labels.length === 5 &&
      w.labels.every(
        (l, i) =>
          l?.name === rivals[i] &&
          Number.isFinite(l.score) &&
          Number.isFinite(l.budget) &&
          typeof l.action === 'string',
      ) &&
      Array.isArray(w.offers) &&
      w.offers.length <= 5 &&
      w.offers.every((n) => Number.isInteger(n) && n >= 0 && n < 12) &&
      typeof w.bulletin === 'string' &&
      Array.isArray(w.posts) &&
      w.posts.every(
        (p) =>
          Number.isInteger(p?.day) &&
          typeof p.name === 'string' &&
          typeof p.text === 'string' &&
          (p.comments === undefined ||
            (Array.isArray(p.comments) && p.comments.every((c) => typeof c === 'string'))),
      ) &&
      Array.isArray(w.mail) &&
      w.mail.every(
        (m) =>
          Number.isInteger(m?.day) &&
          typeof m.id === 'string' &&
          typeof m.question === 'string' &&
          (m.answer === undefined || typeof m.answer === 'string'),
      ))
  )
}
export function post(g: Game, name: string, text: string, id?: string) {
  const w = world(g)
  w.posts.unshift({ day: g.day, name, text, id })
  w.posts.length = Math.min(60, w.posts.length)
}
export function invite(g: Game, a: Artist) {
  const w = world(g)
  if (w.mail.some((m) => m.id === a.id && (!m.answer || m.day === g.day))) return
  w.mail.unshift({ day: g.day, id: a.id, question: proposal(g, a, prompts[index(a)]) })
  if (!g.chat.next) g.chat.next = g.day + 2 + (hash(g.chat.seed) % 5)
  w.mail = w.mail.filter((m, i) => !m.answer || i < 40)
}
export const audience = (a: Artist) => 600 + trust(a) * 10 + ([0, 6, 7, 9].includes(index(a)) ? 600 : 0)
export const recovery = (a: Artist) => ([1, 2, 5, 8].includes(index(a)) ? 30 : 20)
export function reply(g: Game, id: string, day: number, invest: boolean) {
  const m = g.world?.mail.find((m) => m.id === id && m.day === day)
  const a = g.team.find((a) => a.id === id)
  if (day !== g.day) throw Error('Cette proposition a expiré.')
  if (!a || !m || m.answer || a.until < g.day)
    throw Error('Renouvelle le contrat ou vérifie la conversation.')
  if (invest) {
    if (g.cash < 5000) throw Error('Budget insuffisant.')
    g.cash -= 5000
    const n = audience(a)
    a.fans += n
    a.relationship = Math.min(100, trust(a) + 10)
    a.mood = Math.min(100, (a.mood ?? 90) + 8)
    m.answer = 'Projet financé · +' + n + ' fans'
    post(g, a.name, 'Merci aux ' + n + ' nouveaux fans qui nous ont rejoints !', a.id)
  } else {
    const energy = Math.min(recovery(a), 100 - a.energy)
    a.energy += energy
    g.rep += 2
    a.relationship = Math.min(100, trust(a) + 4)
    m.answer = 'Pause accordée · +' + energy + ' énergie · +2 réputation'
  }
  exchange(g, a, invest ? 'Je finance le projet !' : 'On prend une pause.', m.answer)
  return m.answer
}
export function tick(g: Game) {
  expire(g)
  const w = world(g)
  const active = g.team.filter((a) => a.until >= g.day)
  if (g.day >= g.chat.next && active.length) {
    const key = g.chat.seed + ':' + g.day
    g.chat.next = g.day + 5 + (hash(key + 'delay') % 5)
    const free = active.filter(
      (a) =>
        !g.agenda?.open.some((r) => r.artist === a.id) && !w.mail.some((m) => !m.answer && m.id === a.id),
    )
    if (free.length && hash(key) % 4 !== 0) invite(g, free[hash(key + 'who') % free.length])
    else if (free.length) exchange(g, free[hash(key + 'casual') % free.length])
  }
  const i = (g.day - 2) % 5
  w.labels.forEach((l, j) => {
    if (!Dyn.closed(g, j)) l.budget += 2400
  })
  const l = w.labels[i],
    r = Math.random() ** ([1.55, 0.65, 1, 0.82, 1.15][i] + (active.some((a) => a.fans > l.score) ? 0.35 : 0))
  if (!Dyn.closed(g, i)) {
    const campaign = l.budget >= 16000 && r < 0.6
    const tour = !campaign && l.budget >= 8000 && r < 0.84
    const gain = Math.floor((campaign ? 2900 : tour ? 1900 : 750) * (0.6 + Math.random() * 0.8))
    l.budget += campaign ? -16000 : tour ? -8000 : 4500
    l.score += gain
    l.action = campaign
      ? [
          'Lance un album pop',
          'Révèle un talent',
          'Sort un remix',
          'Lance un duo R&B',
          'Place un titre en radio',
        ][i]
      : tour
        ? 'Part en tournée'
        : 'Organise un showcase'
    post(g, l.name, l.action + ' · +' + gain + ' fans')
  }
  w.bulletin = ''
  if (g.tracks.length && Math.random() < 0.2) {
    const t = g.tracks[Math.floor(Math.random() * g.tracks.length)]
    const count = 5000 + Math.floor(Math.random() * 25000)
    t.streams += count
    const cash = t.format === 'Mixtape' ? 0 : Math.round(count * 0.009 * t.share)
    t.income += cash
    g.cash += cash
    g.income += cash
    w.bulletin =
      '« ' +
      t.name +
      ' » ' +
      (r < 0.5 ? 'entre en playlist' : 'devient viral') +
      ' · +' +
      count.toLocaleString('fr-FR') +
      ' écoutes'
    post(g, 'Beat Radar', w.bulletin)
  }
  if (g.day % 3 === 0) {
    const available = Array.from({ length: deals.length + 4 }, (_, i) => i).filter(
      (i) => !w.offers.includes(i),
    )
    w.offers = [available[Math.floor(Math.random() * available.length)], ...w.offers.slice(0, 4)]
  }
}
export const deals = [
  [
    'Une session acoustique',
    'Enregistre un live intimiste ou invite ton public en studio.',
    7200,
    2400,
    1900,
  ],
  [
    'Une série cherche son générique',
    'Négocie une licence ou mise sur la diffusion du clip.',
    18000,
    7900,
    4300,
  ],
  [
    'Un disquaire fête ses dix ans',
    'Vends une édition limitée ou organise une séance de dédicaces.',
    6500,
    0,
    1200,
  ],
  ['Une tournée universitaire', 'Privilégie le cachet ou finance des places étudiantes.', 11200, 3500, 3100],
  ['Invitation à un podcast', 'Accepte une interview ou tourne une mini-série.', 8000, 4000, 2200],
  ['Un DJ reprend ton titre', 'Vends les droits du remix ou lance un défi de danse.', 13800, 2600, 2900],
  ['Concert sur les toits', 'Accepte le cachet ou diffuse le concert en direct.', 10700, 6200, 3500],
  ['Un jeu musical te contacte', 'Choisis une licence ou un concert virtuel.', 19000, 9200, 5100],
] as const
export function celebrate(prev: Game, g: Game) {
  const announcements: string[] = []
  if (level(g) > level(prev)) announcements.push('Prestige ' + level(g) + ' · ' + titles[level(g) - 1])
  const old = new Map(prev.tracks.map((t) => [t.id, t.streams]))
  for (const t of g.tracks) {
    if (!old.has(t.id) && (!t.position || t.position === 1))
      post(g, g.label, 'Nouvelle sortie · ' + t.name, t.artist)
    if (medal(t.streams) > medal(old.get(t.id) || 0))
      announcements.push(t.name + ' · Disque ' + discs[medal(t.streams) - 1])
  }
  for (const text of announcements) post(g, 'Beat Awards', text)
  return announcements[0]
}
