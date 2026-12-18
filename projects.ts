import type { Game } from './engine'
import { manager, push, tourManager, pick } from './dialogue'
import { trust, post } from './world'

export const paths = {
  stage: {
    title: 'Au contact du public',
    unit: 'concerts donnés',
    page: 'Tournées',
    perk: '+4 % de billetterie',
    goal: 2,
    pitch: 'J’aimerais entendre le public finir le refrain à ma place. On tente quelques dates ?',
    turn: 'Une radio veut nous suivre sur la route. Elle demande une date de plus.',
    win: 'J’ai coupé le micro et tout le monde a continué à chanter. On tient quelque chose.',
    miss: 'Les affiches sont encore dans le coffre. J’aurais préféré une petite tournée qu’on termine.',
  },
  studio: {
    title: 'Journal sonore',
    unit: 'jours de sortie',
    page: 'Studio',
    perk: '+1 en qualité',
    goal: 2,
    pitch: 'Je veux raconter une histoire en plusieurs morceaux. Un jour, un chapitre.',
    turn: 'La plateforme veut mettre la série en avant si on ajoute un chapitre sur une journée de plus.',
    win: 'Des gens m’ont écrit après chaque sortie. Ils avaient deviné la fin avant moi.',
    miss: 'J’ai promis la suite et on a laissé les gens en plan. Ça me travaille.',
  },
  duo: {
    title: 'Voix croisées',
    unit: 'invités différents',
    page: 'Studio',
    perk: '+6 % d’écoutes au lancement des duos',
    goal: 1,
    pitch: 'Et si on ouvrait le studio ? Je veux un couplet que je n’aurais jamais écrit.',
    turn: 'Un collectif nous propose une mise en avant, à condition d’inviter une voix de plus.',
    win: 'On a tous des façons différentes de poser. C’est précisément ce que j’aime dans le résultat.',
    miss: 'J’ai laissé des trous pour les couplets des autres. La session sonne un peu vide.',
  },
}
export type Path = keyof typeof paths
export const keys = Object.keys(paths) as Path[]
type Choice = 'open' | 'indie' | 'partner' | 'light'
export const lightCost = 6000
export const minTrust = 70
export function units(path: Path, count: number) {
  const one = { stage: 'concert donné', studio: 'jour de sortie', duo: 'invité différent' }
  return count + ' ' + (count === 1 ? one[path] : paths[path].unit)
}
type Plan = { id: string; path: Path; start: number; baseline: number; tier: number; choice: Choice }
type Result = Pick<Plan, 'id' | 'path' | 'choice'> & {
  day: number
  count: number
  target: number
  won: boolean
  report: string
}
export type Projects = { active?: Plan; wins: Record<Path, number>; history: Result[] }
const integer = (n: number) => Number.isSafeInteger(n) && n >= 0
export function validProjects(g: Game) {
  const x = g.projects
  if (x === undefined) return true
  const member = (id: string) => g.team.some((a) => a.id === id)
  if (
    !x ||
    !x.wins ||
    !keys.every((k) => integer(x.wins[k])) ||
    !Array.isArray(x.history) ||
    x.history.length > 24 ||
    !x.history.every(
      (h) =>
        h &&
        member(h.id) &&
        keys.includes(h.path) &&
        ['indie', 'partner', 'light'].includes(h.choice) &&
        integer(h.day) &&
        h.day < g.day &&
        integer(h.count) &&
        integer(h.target) &&
        typeof h.won === 'boolean' &&
        typeof h.report === 'string',
    )
  )
    return false
  const p = x.active
  if (p === undefined) return true
  return (
    !!p &&
    keys.includes(p.path) &&
    integer(p.start) &&
    p.start >= 1 &&
    p.start <= g.day &&
    g.day <= p.start + 6 &&
    ['indie', 'partner', 'open', 'light'].includes(p.choice) &&
    (p.choice !== 'light' || paths[p.path].goal + p.tier > 1) &&
    (p.choice === 'open' || g.day >= p.start + 3) &&
    g.team.some(
      (a) =>
        a.id === p.id &&
        a.until >= p.start + 6 &&
        integer(p.baseline) &&
        p.baseline <= (p.path === 'stage' ? a.shows : g.tracks.length),
    ) &&
    p.tier === rank(g, p.path)
  )
}
export const rank = (g: Game, path: Path) => Math.min(3, g.projects?.wins[path] ?? 0)
export const targetFor = (g: Game, path: Path) => paths[path].goal + rank(g, path)
export function eligible(g: Game) {
  return g.team.filter((a) => a.until >= g.day + 6 && g.tracks.some((t) => t.artist === a.id))
}
export function progress(g: Game) {
  const p = g.projects?.active
  if (!p) return
  const a = g.team.find((x) => x.id === p.id)!
  const path = paths[p.path]
  // Track lists are newest first. An existing release earlier today must not count.
  const songs =
    p.path === 'stage' ? [] : g.tracks.slice(0, g.tracks.length - p.baseline).filter((t) => t.artist === p.id)
  const count =
    p.path === 'stage'
      ? a.shows - p.baseline
      : new Set(songs.map((t) => (p.path === 'duo' ? t.feat : t.day)).filter(Boolean)).size
  const partner = p.choice === 'partner'
  const light = p.choice === 'light'
  const target = path.goal + p.tier + Number(partner) - Number(light)
  const due = p.start + 6
  const left = due - g.day
  const booked = g.bookings.filter((b) => b.artist === a.id && b.day <= due).length
  const remaining = Math.max(0, target - count)
  const ready = count >= target
  const room =
    p.path === 'stage'
      ? left
      : p.path === 'studio'
        ? left + Number(!songs.some((t) => t.day === g.day))
        : Infinity
  return {
    p,
    a,
    path,
    count,
    target,
    due,
    left,
    remaining,
    ready,
    partner,
    booked,
    room,
    light,
    canLight:
      target > 1 && !ready && trust(a) >= minTrust && g.cash >= lightCost && count + room >= target - 1,
    decision: p.choice === 'open' && g.day >= p.start + 3,
    reward: light ? 800 : partner ? 5000 : 1800,
    trustWin: light ? 5 : partner ? 3 : 9,
    trustLoss: light ? 2 : partner ? 12 : 4,
    rep: light ? 0 : partner ? 6 : 2,
  }
}
export function begin(g: Game, id: string, path: Path) {
  if (g.projects?.active || !keys.includes(path) || !eligible(g).some((a) => a.id === id))
    throw Error('Il faut un titre publié et sept jours de contrat disponibles.')
  const x = (g.projects ??= { wins: { stage: 0, studio: 0, duo: 0 }, history: [] })
  const a = g.team.find((t) => t.id === id)!
  x.active = {
    id,
    path,
    start: g.day,
    baseline: path === 'stage' ? a.shows : g.tracks.length,
    tier: rank(g, path),
    choice: 'open',
  }
  const q = progress(g)!
  push(
    g,
    id,
    'On lance « ' + q.path.title + ' ».',
    (x.history.some((h) => h.id === id && h.path === path)
      ? pick(g.chat.seed + g.day, [
          'On reprend là où on s’était arrêtés ? Cette fois, je veux préparer le terrain.',
          'J’ai repensé à notre première tentative. On a encore de quoi surprendre les gens.',
          'On connaît la formule, mais je veux qu’on prenne un autre angle.',
        ])
      : q.path.pitch) +
      ' Je note ' +
      units(path, q.target) +
      ' d’ici au J' +
      q.due +
      ' inclus.',
    'project',
    2,
  )
  return a.name + ' · ' + q.path.title + ' · bilan après le J' + q.due
}
export function choose(g: Game, choice: Exclude<Choice, 'open'>) {
  const q = progress(g)
  if (!q?.decision || !['partner', 'indie', 'light'].includes(choice))
    throw Error('Cette décision n’est plus disponible.')
  const { p, a, room, target, count, path } = q
  if (choice === 'light') {
    if (!q.canLight) throw Error('Renégociation indisponible.')
    g.cash -= lightCost
    p.choice = choice
    push(
      g,
      a.id,
      'Je prends en charge les frais. On réduit l’objectif.',
      'Merci de me faire confiance. Je préfère finir ce qu’on a commencé, même en petit comité.',
      'project',
      2,
    )
    return path.title + ' · Objectif allégé · −6 000 €'
  }
  const big = choice === 'partner'
  if (big && count + room < target + 1) throw Error('Le calendrier ne permet plus cet objectif.')
  p.choice = choice
  push(
    g,
    a.id,
    big ? 'On prend le partenariat.' : 'On garde notre rythme.',
    big
      ? 'Je préviens tout le monde. On vise ' +
          (target + 1) +
          ' ' +
          path.unit +
          ' cette fois. Pas de deuxième chance.'
      : 'Ça me rassure. Je préfère qu’on fasse bien ce qu’on a promis.',
    'project',
    2,
  )
  return path.title + ' · ' + (big ? 'Partenariat accepté' : 'Objectif maintenu')
}
// Settle after the last playable day. Waiting through the decision keeps the original stakes.
export function finishProject(g: Game) {
  const q = progress(g)
  if (!q || q.left !== 0) return
  const { p, a, path, count, target, ready, partner, reward, trustWin, trustLoss, light, rep } = q
  const before = trust(a)
  a.relationship = Math.min(100, Math.max(0, before + (ready ? trustWin : -trustLoss)))
  if (ready) {
    if (!light) g.projects.wins[p.path]++
    a.fans += reward
    g.rep += rep
  }
  const delta = a.relationship - before
  const report =
    count +
    '/' +
    target +
    ' · ' +
    (delta >= 0 ? '+' : '') +
    delta +
    ' confiance' +
    (ready
      ? ' · +' +
        reward.toLocaleString('fr-FR') +
        ' fans' +
        (rep ? ' · +' + rep + ' réputation' : '') +
        (!light && p.tier < 3 ? ' · ' + path.perk + ' pour le label' : '')
      : '')
  g.projects.history.unshift({
    id: p.id,
    path: p.path,
    choice: p.choice === 'open' ? 'indie' : p.choice,
    count,
    target,
    day: g.day,
    won: ready,
    report,
  })
  g.projects.history.splice(24)
  delete g.projects.active
  const reaction = ready
    ? light
      ? 'On a réduit la voilure et on a tenu parole. Merci de m’avoir écouté.'
      : partner
        ? 'Tu as eu raison de prendre le risque. ' + path.win
        : path.win
    : partner
      ? 'Je pensais qu’on se protégerait un peu plus. ' + path.miss
      : path.miss
  push(g, a.id, '', reaction, 'project', 2)
  const summary = path.title + ' · ' + a.name + ' · ' + report
  g.log.unshift('J' + g.day + ' · ' + summary)
  g.log.splice(40)
  if (ready) post(g, a.name, '« ' + path.title + ' » terminé ! Merci d’avoir suivi le projet.', a.id)
}
export function projectNews(g: Game) {
  const q = progress(g)
  if (q?.decision && g.day === q.p.start + 3)
    push(
      g,
      q.a.id,
      '',
      q.path.turn + ' Tu en penses quoi ? On peut encore décider depuis l’accueil.',
      'project',
      2,
    )
}
export function projectBrief(g: Game, id: string) {
  const q = progress(g)
  const staff = id === manager || id === tourManager
  if (!q || (!staff && q.a.id !== id)) return
  return {
    artiste: q.a.name,
    projet: q.path.title,
    objectif: units(q.p.path, q.target),
    réalisé: q.count,
    fin: 'J' + q.due,
    partenariat: q.partner,
    allégé: q.light,
    offreEnCours: q.decision,
  }
}
export function projectReply(g: Game, id: string, text: string) {
  const staff = id === manager || id === tourManager
  if (!/projet|partenariat|journal sonore|voix croisées|contact du public/i.test(text)) return
  const past = g.projects?.history.find((x) => x.id === id || id === manager || id === tourManager)
  if (past && (!projectBrief(g, id) || /souviens|ancien|dernier|passé/i.test(text)))
    return (
      '« ' +
      paths[past.path].title +
      ' », au J' +
      past.day +
      ' ? ' +
      (id === past.id ? (past.won ? paths[past.path].win : paths[past.path].miss) : past.report + '.')
    )
  const q = progress(g)
  if (!q || (!staff && q.a.id !== id)) return
  const { path, due, remaining, decision, booked, p, ready, partner, count, target, room, a } = q
  const status = ready
    ? 'On a atteint l’objectif.'
    : 'On en est à ' + count + '/' + units(p.path, target) + '. On a jusqu’au J' + due + ' inclus.'
  if (decision) {
    if (count + room < target + 1) return status + ' Le calendrier est trop serré pour le partenariat.'
    if (a.energy < 30 || trust(a) < 50)
      return (
        status +
        (staff
          ? ' Je ne pousserais pas plus loin pour le moment.'
          : ' Je préfère qu’on garde le cap. Je ne veux pas décevoir les gens.')
      )
    if (staff)
      return (
        status +
        ' Le partenariat rapporte plus de fans, mais on risque douze points de confiance si on rate la cible.'
      )
    return (
      status +
      (ready
        ? ' On est en avance. Je tenterais le partenariat.'
        : ' Je préfère finir ce qu’on a promis avant d’en rajouter.')
    )
  }
  if (ready) return status + (partner ? ' Le partenaire va être content.' : ' On peut souffler un peu.')
  if (p.path === 'stage')
    return (
      status +
      ' ' +
      (booked >= remaining
        ? 'On a déjà les dates, il faut les jouer.'
        : 'Il faut encore réserver ' +
          (remaining - booked) +
          (remaining - booked === 1 ? ' date.' : ' dates.') +
          ' La première sera au plus tôt demain.')
    )
  return (
    status +
    ' ' +
    (p.path === 'studio'
      ? 'Un album le même jour ne compte qu’une fois.'
      : 'Pour que ça compte, il faut une nouvelle voix sur chaque duo.')
  )
}
