import { chemistry } from './social'
import { type Game, cities, quote, cost, money, shows, streams, fans } from './engine'
import { achieved, delegated, goal } from './initiatives'
import { manager, tourManager } from './dialogue'
import { progress, projectReply } from './projects'
import { trust } from './world'
import { hash } from './roster'
import { objectives, storyMet } from './soul'

export function deadlines(g: Game) {
  const list: { title: string; why: string; page: string; id: string }[] = []
  const name = (id: string) => g.team.find((a) => a.id === id)?.name
  for (const r of g.agenda?.open || []) {
    if (r.due > g.day || achieved(g, r) || (r.phase !== 'accepted' && delegated(g))) continue
    list.push({
      title: name(r.artist) + ' · ' + goal(g, r),
      why:
        r.phase === 'accepted'
          ? 'Promesse rompue · −7 confiance et moral'
          : 'Sans réponse · −2 confiance et moral',
      page: 'Messages',
      id: r.from,
    })
  }
  if (g.journal?.pending?.bold && g.journal.pending.due === g.day + 1 && !storyMet(g)) {
    const { id, k } = g.journal.pending
    if (!(k === 0 && g.bookings.some((b) => b.artist === id && b.day === g.day + 1)))
      list.push({
        title: name(id) + ' · ' + objectives[k],
        why: 'Bilan demain matin · risque de perdre 6 en confiance',
        page: 'Messages',
        id,
      })
  }
  if (g.rollout?.start + 3 === g.day)
    list.push({
      title: name(g.rollout.id) + ' · sortie annoncée',
      why: 'Bonus de lancement perdu ce soir',
      page: 'Studio',
      id: g.rollout.id,
    })
  const q = progress(g)
  if (q && !q.ready && !q.left)
    list.push({
      title: q.path.title + ' · ' + q.count + '/' + q.target,
      why: 'Échec · −' + q.trustLoss + ' confiance',
      page: 'Accueil',
      id: q.a.id,
    })
  for (const m of g.world?.mail || []) {
    if (m.day === g.day && !m.answer && g.team.some((a) => a.id === m.id && a.until >= g.day))
      list.push({
        title: name(m.id) + ' attend ta réponse',
        why: 'Proposition perdue ce soir',
        page: 'Messages',
        id: m.id,
      })
  }
  return list
}
export function overnight(before: Game, after: Game) {
  const signed = (n: number) => (n > 0 ? '+' : '') + n.toLocaleString('fr-FR')
  const played = shows(after) - shows(before)
  const notes: string[] = []
  if (played) notes.push(played + ' concert' + (played > 1 ? 's' : '') + ' joué' + (played > 1 ? 's' : ''))
  for (const a of after.team) {
    const prev = before.team.find((t) => t.id === a.id)
    if (!prev) continue
    if (prev.until === before.day && a.until < after.day) notes.push(a.name + ' · fin du contrat')
    const delta = trust(a) - trust(prev)
    if (delta) notes.push(a.name + ' · ' + signed(delta) + ' confiance')
  }
  for (const r of after.agenda?.past || [])
    if (r.day === before.day && !before.agenda?.past.some((b) => b.from === r.from && b.day === r.day))
      notes.push(
        (after.team.find((a) => a.id === r.artist)?.name || 'Demande') +
          ' · ' +
          {
            tenu: 'demande satisfaite',
            rompu: 'promesse rompue',
            silence: 'sans réponse',
            refusé: 'demande refusée',
            annulé: 'demande annulée',
          }[r.result],
      )
  const story = after.journal?.entries[0]
  if (story && story !== before.journal?.entries[0]) notes.push(story)
  const finished = after.projects?.history[0]
  if (finished?.day === before.day) notes.push(finished.report)
  return {
    day: after.day,
    notes,
    net: signed(after.cash - before.cash) + ' €',
    fans: signed(fans(after) - fans(before)),
    streams: signed(streams(after) - streams(before)),
  }
}
export function suggestTitle(g: Game, id: string, current: string) {
  const starts = [
    'Dernier',
    'Premier',
    'Double',
    'Seul',
    'Minuit',
    'Écho',
    'Mirage',
    'Vertige',
    'Silence',
    'Retour',
  ]
  const ends = [
    ' sur la ville',
    ' à Tokyo',
    ' sans toi',
    ' en transit',
    ' sous la pluie',
    ' au néon',
    ' en boucle',
    ' à Toulouse',
    ' au ralenti',
    ' sur le toit',
  ]
  const names = new Set(g.tracks.filter((t) => t.artist === id).map((t) => t.name.toLowerCase()))
  names.add(current.toLowerCase())
  const seed = hash(g.chat.seed + id + g.day + current)
  for (let i = 0; i < 100 + names.size; i++) {
    const n = (seed + i) % 100
    const name = starts[n % 10] + ends[Math.floor(n / 10)] + (i >= 100 ? ' ' + i : '')
    if (!names.has(name.toLowerCase())) return name
  }
}
export function advice(g: Game, id: string, text: string) {
  const project = projectReply(g, id, text)
  if (project) return project
  const key = text
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
  if (
    !/priorit|conseil|conseill|quoi faire|que faire|on fait quoi|par ou commencer|prochaine etape|on commence par/.test(
      key,
    )
  )
    return
  const team = g.team.filter((a) => a.until >= g.day)
  const staff = id === manager || id === tourManager
  const a = staff ? team.slice().sort((a, b) => a.until - b.until)[0] : team.find((a) => a.id === id)
  if (!staff && !a) return
  if (!a)
    return 'On n’a plus de contrat actif. Passe par Artistes pour renouveler ou par Explorer pour signer.'
  const due = deadlines(g).find((d) => d.id === id || id === manager)
  if (due)
    return id === manager
      ? 'Je commencerais par ça avant ce soir. ' + due.title + '. ' + due.why + '.'
      : 'On règle ce qui est en attente avant de continuer ? ' + due.why + '.'
  const concert = g.bookings.find((b) => b.artist === a.id)
  if (id === tourManager)
    return concert
      ? 'Le prochain concert de ' +
          a.name +
          ' est à ' +
          concert.city +
          ' au J' +
          concert.day +
          '. Je garderais de l’énergie pour la scène.'
      : a.until === g.day
        ? 'Le contrat de ' + a.name + ' se termine ce soir. Aucune date possible après.'
        : 'Avec ' + a.name + ', je testerais un club. Compare les recettes prévues aux 2 400 € de location.'
  if ((g.dynasty?.breaks?.[a.id] || 0) >= g.day || a.energy < 30)
    return staff
      ? a.name + ' a besoin de repos. Passe au lendemain pour récupérer.'
      : 'J’ai besoin de souffler avant de reprendre le studio. On en reparle demain ?'
  if (concert?.day === g.day + 1)
    return staff
      ? a.name +
          ' joue demain à ' +
          concert.city +
          '. Sous 45 d’énergie sur scène, on perd un quart des recettes.'
      : 'Demain, je joue à ' + concert.city + '. Je veux arriver en forme pour le rappel.'
  if (staff && g.cash < cost(g, false, 0))
    return 'On n’a pas de quoi payer un single. Vérifie les primes dans Missions avant d’engager des frais.'
  if (!g.tracks.some((t) => t.artist === a.id))
    return staff
      ? 'Un single de ' +
          a.name +
          ' sans promo coûte ' +
          money(cost(g, false, 0)) +
          '. La boucle est prête, il manque un titre.'
      : 'Je veux sortir mon premier single. La démo suffit, on peut partir de là.'
  if (progress(g)?.a.id === a.id) return projectReply(g, id, 'Notre projet ?')
  if (a.shows === 0)
    return staff
      ? 'La prochaine étape pour ' + a.name + ' ? Deux petites dates dans des villes différentes.'
      : 'Et si on jouait ça devant un vrai public ? Un club, juste pour voir leur réaction.'
  return staff
    ? 'Je regarderais les contrats. Celui de ' + a.name + ' court jusqu’au J' + a.until + '.'
    : trust(a) < 60
      ? 'Avant de foncer, j’aimerais qu’on tienne nos engagements.'
      : 'Un duo me ferait du bien. On pourrait chercher une voix en dehors du label.'
}

export type Draft = {
  label: string
  line: string
  artist: string
  city?: string
  partner?: string
  page?: 'Calendrier' | 'Artistes'
}
const simplify = (s: string) =>
  s
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
    .replace(/[^\p{L}\p{N}]+/gu, ' ')
    .trim()
// Propose a draft using live game facts. A message never spends funds or books a date.
export function draftFromMessage(g: Game, id: string, text: string): Draft | undefined {
  const input = ' ' + simplify(text) + ' '
  const staff = id === manager || id === tourManager
  const active = g.team.filter((a) => a.until >= g.day)
  const named = active
    .filter((a) => input.includes(' ' + simplify(a.name) + ' '))
    .sort((a, b) => b.name.length - a.name.length)
  const a = staff ? named[0] || active[0] : active.find((t) => t.id === id)
  if (!a) return
  const city = cities.find((c) => input.includes(' ' + simplify(c) + ' '))
  if (
    city &&
    /jouer|joue |date |concert|tournee|passer|salle|show|scene|club|chanter|live|festival|reserver|billet/.test(
      input,
    )
  ) {
    const who = staff ? a.name + ' · ' : ''
    const dates = g.bookings.filter((b) => b.artist === a.id)
    const previous = dates.find((b) => b.city === city)
    const day = Math.max(g.day, ...dates.map((b) => b.day)) + 1
    const handle = { artist: a.id, city, label: 'Préparer une date à ' + city }
    if (previous)
      return {
        artist: a.id,
        page: 'Calendrier',
        label: 'Voir le calendrier',
        line:
          who +
          city +
          ' est déjà au programme le J' +
          previous.day +
          '. Je garderais un peu de temps pour les balances.',
      }
    if (day > a.until)
      return {
        artist: a.id,
        page: 'Artistes',
        label: 'Voir le contrat',
        line: who + 'Le contrat se termine au J' + a.until + '. On n’a plus de place pour ' + city + '.',
      }
    const q = quote(g, a, 0, city, 100)
    const net = q.income - q.fee
    const opinion =
      g.cash < q.fee
        ? 'Il manque des fonds pour la salle.'
        : net < 0
          ? 'On risque de perdre de l’argent, mais on peut y trouver un nouveau public.'
          : a.energy < 45
            ? 'Je garderais du temps pour récupérer avant la scène.'
            : q.crowd >= q.cap
              ? 'Je tenterais même une salle plus grande.'
              : 'Ça vaut le coup de tester le club.'
    return {
      ...handle,
      line:
        who +
        city +
        ' en club ? Pour le J' +
        day +
        ', je vois ' +
        q.crowd +
        ' places sur ' +
        q.cap +
        ' et un solde estimé de ' +
        (net >= 0 ? '+' : '') +
        money(net) +
        ' à pleine énergie. ' +
        opinion,
    }
  }
  if (id === tourManager || !/duo|feat|collab|ensemble|chanter avec/.test(input)) return
  const partner =
    named.find((t) => t.id !== a.id) ||
    (/avec qui|qui inviter|quel artiste|quelle voix/.test(input)
      ? active.filter((t) => t.id !== a.id).sort((x, y) => chemistry(g, a, y) - chemistry(g, a, x))[0]
      : undefined)
  if (!partner) return
  const affinity = chemistry(g, a, partner)
  const familiar = g.tracks.some(
    (t) => (t.artist === a.id && t.feat === partner.id) || (t.artist === partner.id && t.feat === a.id),
  )
  const tired =
    partner.energy < 20 || a.energy < 30 || [a, partner].some((t) => g.dynasty?.breaks?.[t.id] >= g.day)
  const line =
    (staff ? a.name + ' et ' + partner.name + ' ? ' : 'Avec ' + partner.name + ' ? ') +
    (familiar
      ? 'Il y a déjà des automatismes. '
      : a.genre === partner.genre
        ? 'On parle le même langage musical. '
        : 'Le mélange des styles peut surprendre. ') +
    (tired ? 'Il faut d’abord se reposer. ' : '') +
    'Alchimie ' +
    affinity +
    ' sur 100. Un single sans promo coûte ' +
    money(cost(g, false, 0)) +
    '.'
  return { artist: a.id, partner: partner.id, label: 'Préparer le duo', line }
}
