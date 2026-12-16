import type { Game } from './engine'
import { hash, Artist, skills } from './roster'
import { manager, tourManager, rivalId, pick, push } from './dialogue'
import { bond } from './dynasty'
export const goals = {
  single: ['Publier un titre', 'Studio'],
  duo: ['Sortir un titre avec un invité', 'Studio'],
  live: ['Réserver une nouvelle date', 'Tournées'],
  coach: ['Faire une séance de formation', 'Artistes'],
  clip: ['Tourner le clip', 'Plateformes'],
  recovery: ['Finir la journée avec 85 énergie', 'Artistes'],
  audience: ['Gagner 300 fans', 'Artistes'],
  peace: ['Améliorer l’entente du duo', 'Artistes'],
  campaign: ['Publier un titre avec une promotion commune', 'Studio'],
}
type Kind = keyof typeof goals
type Result = 'tenu' | 'rompu' | 'refusé' | 'silence' | 'annulé'
export type Request = {
  from: string
  artist: string
  kind: Kind
  original: Kind
  created: number
  due: number
  start: number
  target: string
  message: string
  phase: 'open' | 'counter' | 'accepted'
  alt: Kind
  delayed?: boolean
  asked?: boolean
}
export type Agenda = {
  completed?: number
  compromises?: number
  open: Request[]
  past: { from: string; artist: string; kind: Kind; day: number; result: Result; message: string }[]
  next: number
}
export function validAgenda(x: Agenda) {
  const kind = (k: string) => Object.hasOwn(goals, k)
  const base = (r: Pick<Request, 'from' | 'artist' | 'kind' | 'message'>) =>
    r &&
    typeof r.from === 'string' &&
    typeof r.artist === 'string' &&
    typeof r.message === 'string' &&
    kind(r.kind)
  return (
    x === undefined ||
    (!!x &&
      Number.isSafeInteger(x.next) &&
      [x.completed, x.compromises].every((n) => n === undefined || (Number.isSafeInteger(n) && n >= 0)) &&
      Array.isArray(x.open) &&
      x.open.length <= 3 &&
      Array.isArray(x.past) &&
      x.past.length <= 60 &&
      x.open.every(
        (r) =>
          base(r) &&
          kind(r.alt) &&
          kind(r.original) &&
          typeof r.target === 'string' &&
          Number.isFinite(r.start) &&
          Number.isSafeInteger(r.due) &&
          Number.isSafeInteger(r.created) &&
          ['open', 'counter', 'accepted'].includes(r.phase),
      ) &&
      x.past.every(
        (r) =>
          base(r) &&
          Number.isSafeInteger(r.day) &&
          ['tenu', 'rompu', 'refusé', 'silence', 'annulé'].includes(r.result),
      ))
  )
}
export const delegated = (g: Game) => !!g.empire?.auto && g.empire.staff.includes(2)
function cheapest(a: Artist) {
  const levels = skills.map((k) => a.skills.find((s) => s.type === k)?.level || 1).filter((x) => x < 10)
  return levels.length ? 1000 + 2000 * Math.min(...levels) : Infinity
}
export function budget(g: Game, r: Request) {
  const amount = cheapest(byId(g, r.artist))
  const single =
    ((g.honors?.mode === 2 && g.tracks.length < 3 ? 2400 : 12000) *
      (g.gear.includes('desk') ? 0.75 : 1) *
      (100 - (g.training?.[1] || 0) * 3)) /
    100
  const costs = {
    single,
    duo: single,
    campaign: single,
    peace: 2000,
    clip: 4500,
    live: 2400,
    coach: amount,
    recovery: 0,
    audience: 0,
  }
  const n = costs[r.kind]
  return !Number.isFinite(n)
    ? 'Toutes les compétences sont au maximum.'
    : n
      ? 'À partir de ' +
        Math.ceil(n).toLocaleString('fr-FR') +
        ' €' +
        (r.kind === 'duo' ? ' hors cachet de l’invité.' : '.')
      : 'Aucun budget imposé.'
}
const state = (g: Game) => (g.agenda ??= { open: [], past: [], next: 2 })
const byId = (g: Game, id: string) => g.team.find((a) => a.id === id)
export function goal(g: Game, r: Request) {
  const title =
    r.kind === 'clip'
      ? g.tracks.find((t) => t.id === r.target)?.name
      : r.kind === 'peace'
        ? byId(g, r.target)?.name
        : ''
  return goals[r.kind][0] + (title ? ' · ' + title : '')
}
function measure(g: Game, r: Request) {
  const a = byId(g, r.artist),
    tracks = g.tracks.filter((t) => t.artist === r.artist)
  switch (r.kind) {
    case 'live':
      return a.shows + g.bookings.filter((b) => b.artist === a.id).length
    case 'clip':
      return Number(tracks.some((t) => t.id === r.target && t.clip))
    case 'coach':
      return g.journal?.lessons?.[a.id] || 0
    case 'recovery':
      return a.energy
    case 'audience':
      return a.fans
    case 'peace':
      return bond(g, a.id, r.target)
    case 'duo':
      return tracks.filter((t) => t.feat).length
    default:
      return tracks.length
  }
}
export function achieved(g: Game, r: Request) {
  if (r.kind === 'recovery') return measure(g, r) >= 85
  return measure(g, r) - r.start >= (r.kind === 'audience' ? 300 : 1)
}
const lines: Record<Kind, string[]> = {
  single: [
    'Je vois mon nom sur la porte du studio, mais rien de neuf à faire écouter. On fixe enfin une sortie ?',
    'Mon frère m’a demandé si je faisais encore de la musique. J’ai rigolé, puis j’ai regardé le calendrier. On sort un morceau ?',
    'Je passe mon temps à dire « bientôt ». Donne-moi une vraie date pour un titre, même si on laisse tomber l’album.',
  ],
  duo: [
    'Je veux laisser le deuxième couplet à quelqu’un qui chante autrement que moi. Tu peux me trouver un feat ?',
    'J’ai coupé ma deuxième voix. On peut inviter quelqu’un pour me répondre sur le prochain morceau ?',
    'Je me répète quand j’écris seul. Fais-moi rencontrer quelqu’un sur un vrai duo.',
  ],
  live: [
    'Les gens connaissent le refrain, mais ils ne l’ont jamais chanté avec moi dans cette salle que j’imagine. Tu me bloques une date ?',
    'J’ai envie de rentrer le soir avec les oreilles qui sifflent et du marqueur sur les doigts. On réserve un concert ?',
    'Tu sais ce qui me manque ? Les deux secondes avant que la salle s’allume. Trouve-moi une scène.',
  ],
  coach: [
    'J’ai refait la même mesure onze fois. Je veux bosser avec quelqu’un qui saura me dire où je me plante.',
    'Je viens de réécouter une vieille prise. Toujours les mêmes défauts. Tu peux me prévoir une formation ?',
    'Je veux progresser avant de retourner devant le micro. On cale une séance de travail ?',
  ],
  clip: [
    'Je garde les notes de tournage dans mon téléphone depuis des jours. Tu me donnes un feu vert pour le clip ?',
    'Je vois déjà la dernière image. S’il faut, on tourne en une prise. Tu peux lancer le clip ?',
    'Des fans montent leurs propres images sur le morceau. J’aimerais bien qu’on propose notre version.',
  ],
  recovery: [
    'Je viens de rater trois fois mon entrée. Je veux récupérer avant de revenir au micro.',
    'J’ai la voix qui lâche. On peut vraiment lever le pied cette fois ?',
    'J’ai dormi dans la loge entre deux prises. J’ai besoin de retrouver un peu d’énergie.',
  ],
  audience: [
    'Je veux savoir si notre musique sort du cercle des proches. On va chercher 300 personnes de plus ?',
    'On fête les 300 prochains fans ensemble ? Je te laisse choisir comment on les trouve.',
    'Tu crois qu’on peut convaincre 300 nouveaux fans cette semaine ? Je veux un objectif à nous.',
  ],
  peace: [
    'On ne se regarde même plus pendant les balances. J’ai besoin que tu nous réunisses avant que ça explose.',
    'J’ai failli quitter le studio ce matin. Tu peux organiser une séance commune pour qu’on se parle ?',
    'Je veux pas que les autres prennent parti. Tu peux nous aider à recoller les morceaux ?',
  ],
  campaign: [
    'On pourrait relayer votre prochain morceau auprès de notre public. Vous avez de quoi sortir un titre rapidement ?',
    'Notre équipe prépare une sélection de découvertes. Si vous sortez une nouveauté, on vous garde une place.',
    'J’ai une fenêtre pour présenter une sortie de votre label. Vous êtes capables de livrer un titre à temps ?',
  ],
}
const motive: Record<Kind, string> = {
  single: 'J’ai peur qu’à force d’attendre le bon moment, on perde celui qu’on a.',
  duo: 'Je veux que deux publics se rencontrent, même si les voix ne se ressemblent pas.',
  live: 'Les programmateurs veulent une date confirmée avant de parler de la suite.',
  coach: 'Je préfère financer une séance maintenant que devoir refaire toutes les prises.',
  clip: 'Le morceau existe déjà. Avec une session filmée on peut lui offrir une seconde vie.',
  recovery: 'Si je continue comme ça, je vais finir par détester le studio.',
  audience: 'Il faut tester notre capacité à toucher de nouvelles personnes avant de grossir le budget.',
  peace: 'Si on laisse traîner, le reste de l’équipe va devoir choisir un camp.',
  campaign: 'Si vous tenez le calendrier, on partage notre audience. Après, notre place sera prise.',
}
function write(g: Game, r: Request, text: string, out = '') {
  push(g, r.from, out, text, 'request', 2)
}
export const reward = (r: Request) => (r.kind !== r.original ? 300 : r.kind === 'campaign' ? 1400 : 750)
function close(g: Game, r: Request, result: Result, auto = false) {
  const s = state(g),
    a = byId(g, r.artist)
  s.open = s.open.filter((x) => x !== r)
  s.past.unshift({ from: r.from, artist: r.artist, kind: r.original, day: g.day, result, message: r.message })
  s.past.splice(60)
  const fulfilled = result === 'tenu',
    cancel = result === 'annulé'
  if (fulfilled) {
    s.completed = (s.completed ?? 0) + 1
    if (r.kind !== r.original && r.phase === 'accepted') s.compromises = (s.compromises ?? 0) + 1
  }
  const change = fulfilled ? 6 : result === 'rompu' ? -7 : result === 'silence' ? -2 : 0
  if (a) {
    a.relationship = Math.min(100, Math.max(0, (a.relationship ?? 60) + change))
    a.mood = Math.min(100, Math.max(0, (a.mood ?? 90) + change))
    if (fulfilled) a.fans += reward(r)
  }
  const artist = r.from === r.artist
  const who = artist ? '' : (a?.name || 'Le dossier') + ' · '
  const answers = {
    tenu: artist
      ? [
          'J’avais gardé ton message au cas où tu oublierais. Je peux le supprimer maintenant. Merci ❤️',
          'Ça paraît rien, mais tu as fait exactement ce que tu avais dit. Je m’en souviendrai.',
          'Je viens de voir ça. J’ai envoyé une capture à toute l’équipe !',
        ]
      : [
          'C’est bouclé. On a relayé la nouvelle comme prévu.',
          'Vous avez tenu le calendrier. Le public a suivi.',
          'On vient de prévenir nos contacts. Ça valait la peine de se battre pour ce créneau.',
        ],
    rompu: artist
      ? [
          'J’ai dit à tout le monde que tu avais donné ta parole. Maintenant c’est moi qui dois expliquer.',
          'Je préfère que tu me dises non dès le début. Là, j’y ai cru.',
          'C’est passé. Je vais réfléchir avant de compter sur toi la prochaine fois.',
        ]
      : [
          'On a attendu jusqu’au dernier moment. On a dû retirer le nom du planning.',
          'Le délai est passé. À moi d’expliquer ça à l’équipe.',
        ],
    silence: artist
      ? [
          'Je prends ton silence pour un non. Je vais arrêter d’insister.',
          'Même trente secondes pour me répondre, c’était trop ?',
          'Tu pouvais juste me dire que c’était pas possible.',
        ]
      : [
          'Sans retour, j’ai libéré le créneau.',
          'Je clos la demande, on ne pouvait plus attendre.',
          'Faute de réponse, le planning est parti sans nous.',
        ],
    refusé: artist
      ? [
          'J’aurais préféré un oui, mais au moins je sais.',
          'OK. On n’a pas les mêmes priorités aujourd’hui.',
          'Merci de me l’avoir dit en face.',
        ]
      : ['Bien reçu. Je préviens les autres.', 'Je retire la proposition du planning.'],
    annulé: ['La situation a changé, on annule sans pénalité.'],
  }
  const summary =
    who +
    pick(g.chat.seed + r.created + result, answers[result]) +
    ' · ' +
    goal(g, r) +
    (change ? ' · ' + (change > 0 ? '+' : '') + change + ' confiance et moral' : '') +
    (fulfilled ? ' · +' + reward(r) + ' fans' : '')
  write(
    g,
    r,
    summary,
    auto
      ? 'Management · Nous déclinons pour cette fois.'
      : result === 'refusé'
        ? 'Je ne peux pas m’engager.'
        : '',
  )
  if (!artist && a && (fulfilled || result === 'rompu')) {
    const name =
      r.from === manager
        ? 'Inès'
        : r.from === tourManager
          ? 'Noé'
          : g.world.labels[Number(r.from.slice(6))]?.name
    const reactions = fulfilled
      ? [
          ' vient de me prévenir. Merci d’avoir défendu le projet.',
          ' m’a envoyé la confirmation. Je pensais vraiment que ça ne se ferait pas !',
        ]
      : [
          ' m’a dit que le délai était passé. J’aurais préféré l’apprendre de toi.',
          ' vient de me prévenir. Qu’est-ce que je dis à mon équipe, moi ?',
        ]
    push(g, a.id, '', name + pick(g.chat.seed + r.created, reactions), 'request', 2)
  }
  if (!cancel && result !== 'refusé')
    g.log.unshift('J' + g.day + ' · ' + a.name + ' · ' + goal(g, r) + ' · ' + result)
  g.log.splice(40)
  return summary
}
export function answerRequest(
  g: Game,
  from: string,
  created: number,
  action: 'delay' | 'why' | 'counter' | 'accept' | 'decline' | 'claim',
) {
  const r = state(g).open.find((x) => x.from === from && x.created === created)
  if (!r || g.day > r.due) throw Error('Cette demande est terminée.')
  if (action === 'claim' && achieved(g, r)) return close(g, r, 'tenu')
  if (action === 'delay' && r.phase === 'accepted' && !r.delayed && !achieved(g, r)) {
    const a = byId(g, r.artist)
    const past = state(g)
      .past.filter((x) => x.artist === a.id)
      .slice(0, 4)
    const reliable = (a.relationship ?? 60) >= 50 && past.filter((x) => x.result === 'rompu').length < 2
    r.delayed = true
    const extra = Math.min(a.until - r.due, reliable ? 2 : 0)
    if (extra > 0) r.due += extra
    const answer =
      extra > 0
        ? pick(g.chat.seed + r.created + from, [
            'Je décale, mais j’ai besoin de nouvelles avant le J' + r.due + '.',
            'Je peux défendre ça jusqu’au J' + r.due + '. Après, ça va coincer.',
            'Bon, je préviens l’équipe. Le J' + r.due + ', on fait le point.',
          ])
        : a.until <= r.due
          ? 'Le contrat se termine avant. Je ne peux pas décaler.'
          : 'Je veux bien te croire, mais j’ai besoin de preuves cette fois. On garde le J' + r.due + '.'
    write(g, r, answer, 'Je suis en retard. Tu peux me laisser deux jours de plus ?')
    return extra > 0 ? 'Nouveau délai · J' + r.due : 'Délai maintenu'
  }
  if (r.phase === 'accepted' || r.created !== g.day) throw Error('Décision déjà prise.')
  if (action === 'why' && !r.asked) {
    r.asked = true
    write(g, r, motive[r.kind], 'Pourquoi maintenant ?')
    return 'Précisions reçues'
  }
  if (action === 'counter' && r.phase === 'open') {
    const compromise = pick(g.chat.seed + r.created + from, [
      'Bon, je peux faire une concession.',
      'Ça me plaît moins, mais je comprends.',
      'Ok, on revoit le plan ensemble.',
      'Je veux quand même qu’on avance.',
    ])
    r.asked = false
    r.phase = 'counter'
    r.kind = r.alt
    r.start = measure(g, r)
    write(g, r, compromise + ' ' + goal(g, r) + ', tu peux me le garantir ?', 'On peut viser moins haut ?')
    return 'Contre-proposition reçue'
  }
  if (action === 'decline') return close(g, r, 'refusé')
  if (action !== 'accept') throw Error('Option indisponible.')
  r.phase = 'accepted'
  r.due = Math.min(g.day + (r.kind === r.original ? 3 : 4), byId(g, r.artist).until)
  write(
    g,
    r,
    pick(g.chat.seed + r.created + from, [
      'Alors je bloque le J' + r.due + '. On se tient au courant.',
      'Je compte sur toi pour le J' + r.due + '.',
      'Je note ça sur le calendrier. J' + r.due + ', dernier délai.',
    ]),
    'Je m’engage · ' + goal(g, r),
  )
  return 'Engagement pris jusqu’au J' + r.due
}
export function finishRequests(g: Game) {
  for (const r of [...(g.agenda?.open || [])]) {
    if (!byId(g, r.artist) || byId(g, r.artist).until < g.day) close(g, r, 'annulé')
    else if (achieved(g, r)) close(g, r, 'tenu')
    else if (g.day >= r.due) {
      const auto = r.phase !== 'accepted' && delegated(g)
      close(g, r, r.phase === 'accepted' ? 'rompu' : auto ? 'refusé' : 'silence', auto)
    }
  }
}
export function inviteRequests(g: Game) {
  const active = g.team.filter((a) => a.until >= g.day + 3 && !g.dynasty?.retired[a.id])
  if (!active.length) return
  const s = state(g),
    key = g.chat.seed + 'day' + g.day
  for (const r of [...s.open]) {
    if (
      (r.from.startsWith('label:') && g.dynasty?.closed[Number(r.from.slice(6))] > g.day) ||
      byId(g, r.artist)?.until < g.day
    )
      close(g, r, 'annulé')
    else if (achieved(g, r)) close(g, r, 'tenu')
    else if (r.due === g.day)
      write(
        g,
        r,
        pick(key, [
          'On est au dernier jour.',
          'Tu as toujours le temps de le faire ?',
          'Je dois confirmer ça ce soir.',
        ]) +
          ' · ' +
          goal(g, r),
      )
  }
  if (s.open.length >= 2 || s.next > g.day) return
  const options: { artist: Artist; from: string; kind: Kind; target: string; score: number }[] = []
  for (const a of active) {
    if (
      s.open.some((r) => r.artist === a.id) ||
      g.world.mail.some((m) => m.id === a.id && m.day === g.day && !m.answer)
    )
      continue
    const own = g.tracks.filter((t) => t.artist === a.id),
      clip = own.find((t) => !t.clip)
    const recent = s.past.filter((x) => x.artist === a.id)
    const add = (kind: Kind, priority: number, from = a.id, target = '') => {
      if (
        s.open.some((r) => r.from === from) ||
        s.past.some((x) => x.day >= g.day - 2 && x.from === from && x.kind === kind)
      )
        return
      const seen = recent.findIndex((x) => x.kind === kind)
      const penalty =
        (seen < 0 ? 0 : Math.max(0, 5 - seen) * 14) +
        (s.past[0]?.from === from ? 24 : 0) +
        recent.filter((x) => x.day >= g.day - 6).length * 12
      const favored: Partial<Record<Artist['personality'], Kind>> = {
        Ambitious: 'live',
        Perfectionist: 'coach',
        Social: 'duo',
        Charismatic: 'audience',
        Creative: 'clip',
        Visionary: 'single',
      }
      options.push({
        artist: a,
        kind,
        from,
        target,
        score:
          priority -
          penalty +
          (favored[a.personality] === kind ? 24 : 0) +
          (hash(key + a.id + kind + from) % 32),
      })
    }
    if (a.energy < 70) add('recovery', 105)
    const conflict = active.find((b) => b !== a && bond(g, a.id, b.id) < 0)
    if (conflict && g.cash >= 2000) add('peace', 100, a.id, conflict.id)
    if (clip && g.cash >= 4500) add('clip', 75, a.id, clip.id)
    if (!g.bookings.some((b) => b.artist === a.id) && g.cash >= 2400)
      add('live', a.shows ? 39 : 56, hash(key + a.id) % 2 ? tourManager : a.id)
    if (g.cash >= 12000) {
      add('single', own.length ? 35 : 60)
      if (active.length > 1 || g.cash >= 40000) add('duo', 41)
      const i = hash(key + 'label') % 5
      if (g.day > 3 && (g.dynasty?.closed[i] || 0) <= g.day) add('campaign', 44, rivalId(i))
    }
    if (cheapest(a) <= g.cash || a.energy < 80 || g.cash >= 2400) add('audience', 40, manager)
    if (cheapest(a) <= g.cash) add('coach', 38)
  }
  const winner = options.sort((a, b) => b.score - a.score)[0]
  if (!winner) return
  const { artist: a, kind, from, target } = winner
  const previous = s.past.filter((x) => x.artist === a.id && x.from === from)
  const last = previous[0]
  const context =
    from === tourManager
      ? 'J’ai un trou dans le planning de ' + a.name + '. '
      : from !== a.id
        ? a.name + ' · '
        : last?.result === 'rompu'
          ? 'Après ta dernière promesse, j’hésite à te demander ça. '
          : last?.result === 'tenu'
            ? 'La dernière fois, tu as assuré. '
            : last?.result === 'silence'
              ? 'Tu vas me répondre cette fois ? '
              : ''
  const subject =
    kind === 'clip'
      ? '« ' + clipTitle(g, target) + ' » · '
      : kind === 'peace'
        ? byId(g, target).name + ' et moi… '
        : ''
  let pool =
    from === tourManager
      ? [
          'On bloque une date avant que les salles soient prises ?',
          'Je refuse de laisser le projet refroidir. Tu peux réserver un concert ?',
          'Les programmateurs veulent une confirmation. Tu me trouves une ville ?',
        ]
      : from === manager
        ? [
            'Je veux qu’on passe un cap. Tu peux aller chercher 300 nouveaux fans ?',
            'Je regarde les chiffres. On se donne trois jours pour élargir le public de 300 personnes ?',
            'Il nous manque un signal pour défendre ce projet. Vise 300 fans de plus.',
          ]
        : lines[kind]
  const fresh = pool.filter((line) => !s.past.slice(0, 14).some((x) => x.message.includes(line)))
  const fact =
    kind === 'recovery'
      ? 'J’ai ' + a.energy + ' % d’énergie. '
      : kind === 'audience'
        ? a.fans.toLocaleString('fr-FR') + ' fans à ce jour. '
        : kind === 'single' && g.tracks.some((t) => t.artist === a.id)
          ? 'Depuis « ' + g.tracks.find((t) => t.artist === a.id).name + ' », je cogite. '
          : ''
  const message = context + subject + fact + pick(key + 'line', fresh.length ? fresh : pool)
  const alt: Kind =
    kind === 'duo'
      ? 'single'
      : kind === 'coach' || kind === 'campaign'
        ? 'audience'
        : a.energy < 80 && kind !== 'recovery'
          ? 'recovery'
          : cheapest(a) <= g.cash
            ? 'coach'
            : kind === 'audience'
              ? 'live'
              : 'audience'
  const r: Request = {
    artist: a.id,
    from,
    created: g.day,
    due: g.day,
    kind,
    original: kind,
    alt,
    target,
    start: 0,
    message,
    phase: 'open',
  }
  r.start = measure(g, r)
  s.open.push(r)
  s.next =
    g.day +
    1 +
    (hash(key + 'gap') % 2) +
    (s.past.length >= 3 && s.past.slice(0, 3).every((x) => x.result === 'silence') ? 2 : 0)
  write(g, r, message)
}
const clipTitle = (g: Game, id: string) => g.tracks.find((t) => t.id === id)?.name || ''
export function discussRequest(g: Game, id: string, out: string) {
  const r = g.agenda?.open.find((r) => r.from === id)
  if (!r) return false
  const input = out
    .trim()
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
  const agreed = r.phase === 'accepted'
  let reply = ''
  const previous = state(g).past.find((x) => x.artist === r.artist && x.result !== 'annulé')
  if (/derniere fois|souviens|notre histoire|deja fait/.test(input)) {
    reply = previous
      ? 'Au J' +
        previous.day +
        ', la demande concernait « ' +
        goals[previous.kind][0] +
        ' ». ' +
        {
          tenu: 'Tu as tenu parole. C’est pour ça que je reviens vers toi.',
          silence: 'On a attendu ta réponse toute la journée. Je ne veux pas revivre ça.',
          rompu: 'Tu avais dit oui. On n’a rien vu venir. Tu comprends pourquoi je vérifie ?',
          refusé: 'On avait laissé tomber. Je préfère ça à une promesse en l’air.',
          annulé: 'On a annulé.',
        }[previous.result]
      : 'On n’a encore rien décidé ensemble pour cet artiste. On commence sur de bonnes bases ?'
  } else if (/retard|plus de temps|decaler|reporter/.test(input) && agreed)
    reply = r.delayed
      ? 'On en a déjà discuté. On garde le J' + r.due + '.'
      : 'Tu peux me demander un report. Je dois vérifier le contrat avant de te dire oui.'
  else if (/stress|inquiet|peur|doute|pression/.test(input))
    reply = pick(g.chat.seed + r.created + id, [
      'Ce qui me stresse, c’est de ne rien savoir. Dis-moi si tu bloques.',
      'Je préfère qu’on se dise les choses maintenant. Tu veux reparler du budget ?',
      'On respire. Qu’est-ce qui te manque, du temps ou des moyens ?',
    ])
  else if (/pourquoi|raison|explique|important|besoin/.test(input)) reply = motive[r.kind]
  else if (/quand|delai|date limite|combien de temps/.test(input))
    reply = agreed
      ? 'On avait dit le J' + r.due + ' inclus.'
      : 'Il me faut une réponse aujourd’hui. Pour le reste, on peut se donner quelques jours.'
  else if (/budget|combien|prix/.test(input))
    reply =
      budget(g, r) + ' Il reste ' + Math.floor(g.cash).toLocaleString('fr-FR') + ' € dans la caisse du label.'
  else if (/cher|argent|moyens|negoci|autre plan|compromis/.test(input))
    reply = agreed
      ? 'On s’est déjà mis d’accord. Si ça coince, dis-le moi avant le J' + r.due + '.'
      : r.phase === 'counter'
        ? 'J’ai déjà revu ma demande. Si ça ne passe pas, dis-moi non.'
        : 'On peut changer de priorité. Je te propose plutôt ceci : ' +
          goals[r.alt][0].toLowerCase() +
          '. Appuie sur Négocier si tu veux revoir le plan.'
  else if (/^(oui|ok|non|d.accord|vas.y|je refuse|je m.engage|go)\b/.test(input))
    reply = agreed
      ? 'On fait le point au J' + r.due + '.'
      : 'Je préfère qu’on soit au clair. Confirme ta décision juste en dessous.'
  else if (/avance|on en est ou|bilan|fini/.test(input))
    reply = achieved(g, r)
      ? 'J’ai vu ça ! On peut valider.'
      : 'Pour l’instant, il reste ça à faire : ' + goal(g, r).toLowerCase() + '.'
  if (!reply) return false
  const last = g.chat.history.filter((m) => m.id === id).at(-1)
  write(
    g,
    r,
    last?.text === reply
      ? 'Ma priorité reste la même. ' + goal(g, r) + ' · ' + (agreed ? 'J' + r.due : 'réponse ce soir.')
      : reply,
    out,
  )
  return true
}
