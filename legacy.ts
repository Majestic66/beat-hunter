import { recordChoice } from './dialogue'
import type { Game } from './engine'
import * as W from './world'
import * as D from './dynasty'
import { themes } from './episodes'
export type Echo = { artist: string; day: number; kind: number; outcome: 'win' | 'miss' | 'quiet' }
type Lesson = { mentor: string; student: string; due: number; start: number }
export type Memories = { echoes: Echo[]; lesson?: Lesson; trained: string[] }
export function memory(g: Game): Memories {
  return (g.memories ??= { echoes: [], trained: [] })
}
const invitations = [
  'La salle propose une résidence. Tu te souviens du premier rappel ?',
  'Une radio veut raconter comment on a écrit ce morceau.',
  'On nous propose de réunir les deux voix en public.',
  'Un cinéma veut projeter le clip avant sa séance du soir.',
  'Un collectif me propose de parler du repos en tournée.',
  'Mon ancien prof aimerait que je donne une masterclass.',
  'Le fan-club veut organiser une rencontre sans écran.',
  'Une boutique veut exposer nos premiers prototypes.',
  'Le disquaire propose une écoute commentée du disque.',
  'Les premiers fans veulent inviter de nouveaux auditeurs.',
]
export function words(e: Echo) {
  return e.outcome === 'win'
    ? invitations[e.kind]
    : e.outcome === 'miss'
      ? 'Pour « ' +
        themes[e.kind] +
        ' », tu avais dit oui. Cette fois, je veux savoir ce qu’on peut vraiment faire.'
      : 'Tu m’as laissé le choix pour « ' +
        themes[e.kind] +
        ' ». J’aimerais maintenant en faire quelque chose à ma façon.'
}
export const options: Record<Echo['outcome'], ReadonlyArray<readonly [string, number, number, number]>> = {
  win: [
    ['Produire la rencontre · 4 000 € · +2 500 fans', 4000, 2500, 0],
    ['Garder ce moment privé · +5 confiance', 0, 0, 5],
  ],
  miss: [
    ['Financer une seconde chance · 3 000 € · +10 confiance', 3000, 0, 10],
    ['Reconnaître le faux départ · +2 confiance', 0, 0, 2],
  ],
  quiet: [
    ['Confier la direction à l’artiste · 2 000 € · +1 000 fans et +5 confiance', 2000, 1000, 5],
    ['Faire une répétition privée · +4 confiance', 0, 0, 4],
  ],
} as const
export function respond(g: Game, id: string, day: number, index: 0 | 1) {
  const m = memory(g),
    e = m.echoes.find((t) => t.artist === id && t.day === day)
  const a = g.team.find((t) => t.id === id && t.until >= g.day)
  if (!a || !e || g.day < day || g.day > day + 3) throw Error('Conversation terminée.')
  const [label, cost, fans, trust] = options[e.outcome][index]
  if (cost > g.cash) throw Error('Budget insuffisant.')
  recordChoice(g, id, words(e), label)
  g.cash -= cost
  a.fans += fans
  a.relationship = Math.min(100, W.trust(a) + trust)
  m.echoes = m.echoes.filter((t) => t !== e)
  g.journal.entries.unshift('J' + g.day + ' · ' + a.name + ' · ' + themes[e.kind] + ' — ' + label)
  g.journal.entries.splice(80)
  if (fans)
    W.post(
      g,
      a.name,
      'On a retrouvé le public autour de « ' + themes[e.kind] + ' ». Merci pour cette deuxième aventure !',
      id,
    )
  return a.name + ' · ' + label
}
export function mentor(g: Game, mentor: string, student: string) {
  const m = memory(g),
    a = g.team.find((t) => t.id === student)
  if (!D.retired(g, mentor) || !a || a.until < g.day + 7 || m.lesson || m.trained.includes(student))
    throw Error('Prévois sept jours de contrat et un élève disponible.')
  if (g.cash < 5000) throw Error('Budget insuffisant.')
  g.cash -= 5000
  m.lesson = { mentor, student, start: g.tracks.length, due: g.day + 7 }
  return 'Résidence de création · bilan J' + m.lesson.due
}
export function tick(g: Game) {
  const m = g.memories
  if (!m) return
  m.echoes = m.echoes.filter(
    (e) => g.day <= e.day + 3 && g.team.some((a) => a.id === e.artist && a.until >= g.day),
  )
  const l = m.lesson
  if (!l || l.due > g.day) return
  const a = g.team.find((t) => t.id === l.student),
    teacher = g.team.find((t) => t.id === l.mentor)
  const track = g.tracks
    .slice(0, Math.max(0, g.tracks.length - l.start))
    .find((t) => t.artist === a.id && (!t.position || t.position === 1))
  delete m.lesson
  if (track) {
    m.trained.push(a.id)
    a.potential = Math.min(100, a.potential + 4)
    a.fans += 2000
    W.post(
      g,
      'BeatNews',
      teacher.name +
        ' transmet le flambeau à ' +
        a.name +
        ' avec « ' +
        track.name +
        ' ». +2 000 fans et +4 potentiel (maximum 100).',
      a.id,
    )
  } else
    W.post(
      g,
      teacher.name,
      'La semaine avec ' + a.name + ' est terminée sans sortie. On pourra réessayer.',
      a.id,
    )
}
export function valid(g: Game) {
  const m = g.memories
  if (m === undefined) return true
  const known = (id: string) => g.team.some((a) => a.id === id)
  const l = m?.lesson
  return (
    !!m &&
    Array.isArray(m.trained) &&
    m.trained.every(known) &&
    Array.isArray(m.echoes) &&
    m.echoes.every(
      (e) =>
        !!g.journal &&
        known(e.artist) &&
        Number.isInteger(e.kind) &&
        !!themes[e.kind] &&
        Object.hasOwn(options, e.outcome) &&
        Number.isInteger(e.day),
    ) &&
    (!l ||
      (known(l.mentor) &&
        known(l.student) &&
        Number.isInteger(l.start) &&
        l.start >= 0 &&
        Number.isInteger(l.due) &&
        l.due > g.day &&
        D.retired(g, l.mentor) &&
        g.team.some((a) => a.id === l.student && a.until >= l.due)))
  )
}
