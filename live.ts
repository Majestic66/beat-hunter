import type { Game } from './engine'
import type { Artist } from './roster'
import { hash } from './roster'
import { Beat, compose, random, Style, profiles, styleOf } from './music'

export const venues = [
  { city: 'Toulouse', title: 'Quai des Étoiles', style: 'R&B', color: '#d2abff', bpm: 86 },
  { city: 'Rio', title: 'Sol do Mar', style: 'Bossa', color: '#ffbe82', bpm: 98 },
  { city: 'Lagos', title: 'Lagoon Club', style: 'Afrobeat', color: '#63efbf', bpm: 104 },
  { city: 'Londres', title: 'Thames Calling', style: 'House', color: '#75dcff', bpm: 120 },
  { city: 'Berlin', title: 'Kraftwerk 07', style: 'Techno', color: '#ff877f', bpm: 132 },
  { city: 'Séoul', title: 'Pink District', style: 'K-Pop', color: '#ff98d2', bpm: 126 },
  { city: 'Tokyo', title: 'Midnight Rush', style: 'J-Pop', color: '#80bbff', bpm: 142 },
  { city: 'Paris', title: 'Grand final', style: 'Drum & Bass', color: '#ffda7f', bpm: 164 },
] as const
export const thresholds = [50, 75, 92]
export const awards = (score: number) => thresholds.filter((limit) => score >= limit).length
export const best = (g: Game, i: number) => g.live?.[i] ?? 0
export const stars = (g: Game) => venues.reduce((n, _, i) => n + awards(best(g, i)), 0)
export const unlocked = (g: Game, i: number) =>
  Number.isInteger(i) && i >= 0 && i < venues.length && (i === 0 || best(g, i - 1) >= thresholds[0])
export function destination(g: Game) {
  const next = venues.findIndex((_, i) => best(g, i) < thresholds[0])
  if (next !== -1) return next
  const replay = venues.findIndex((_, i) => awards(best(g, i)) < 3)
  return replay !== -1 ? replay : venues.length - 1
}
export function festivalBeat(i: number) {
  const venue = venues[i]
  return { ...compose(venue.style, hash(venue.city)), bpm: venue.bpm }
}
export const feePerStar = (i: number) => 4000 + i * 1500
export const fanReward = (i: number) => 500 + i * 250
export const validScores = (scores: unknown) =>
  scores === undefined ||
  (Array.isArray(scores) &&
    scores.length === venues.length &&
    scores.every(
      (n, i) =>
        Number.isInteger(n) && n >= 0 && n <= 100 && (n === 0 || i === 0 || scores[i - 1] >= thresholds[0]),
    ))
// Stars, prizes and catalog showcases are persisted separately so improving
// a score and replaying the same title never double-pay a reward.
export function finishSet(g: Game, i: number, score: number, trackId: string) {
  if (!unlocked(g, i) || !Number.isInteger(score) || score < 0 || score > 100)
    throw Error('Concert invalide.')
  const track = trackId ? g.tracks.find((t) => t.id === trackId) : null
  const artist = track && g.team.find((a) => a.id === track.artist)
  if (trackId && (!artist || !track)) throw Error('Titre introuvable.')
  const prev = best(g, i)
  const earned = Math.max(0, awards(score) - awards(prev))
  const amount = feePerStar(i) * earned
  const key = 'showcase:' + i
  const showcase = !!artist && score >= thresholds[0] && !g.events.includes(key)
  const newFans = showcase ? fanReward(i) : 0
  if (showcase && artist && track) {
    artist.fans += newFans
    track.streams += 8 * newFans
    g.events.push(key)
  }
  g.live ??= venues.map(() => 0)
  g.live[i] = Math.max(prev, score)
  g.cash += amount
  g.income += amount
  g.rep += earned * 2
  return { earned, amount, newFans, prev, record: score > prev }
}

export const signatures = [
  { name: 'Scène', desc: 'Les concerts rapportent 15 % de plus.', color: '#ffbc71' },
  { name: 'Studio', desc: 'Chaque sortie gagne 5 points de qualité.', color: '#c7a6ff' },
  { name: 'Viral', desc: 'Les lancements attirent 20 % d’écoutes en plus.', color: '#90dcff' },
  {
    name: 'Duo',
    desc: 'En collaboration, les deux artistes gagnent 40 % de fans en plus.',
    color: '#ff9ccc',
  },
  { name: 'Endurance', desc: 'Récupère 12 points d’énergie supplémentaires par jour.', color: '#ceff62' },
  { name: 'Prodige', desc: 'Double les points de compétence gagnés à l’entraînement.', color: '#80efc8' },
]
export const identity = (a: Artist) => hash('stage:' + a.name) % signatures.length
export const gift = (a: Artist, n: number) => a.level >= 2 && identity(a) === n

export type Cue = { at: number; lane: number }
export function chart(i: number, beat: Beat): Cue[] {
  const rng = random(hash(venues[i].city) ^ (beat.seed ?? beat.key))
  const notes: Cue[] = []
  const tick = 15 / beat.bpm
  const swing = profiles[styleOf(beat)].swing
  const difficulty = i < 2 ? 0 : i < 5 ? 1 : 2
  // The first bar gives time to pick up the pulse. Early stages mark the
  // downbeats. Later stages include offbeats from the player's actual sequence.
  for (let bar = 1; bar < 8; bar++) {
    let last = -1
    for (let step = 0; step < 16; step++) {
      const on = beat.rows.map((r) => r[step])
      const pulse = step % 4 === 0
      if (
        !pulse &&
        !(difficulty > 0 && step % 4 === 2 && on.some(Boolean) && rng() < (difficulty === 1 ? 0.26 : 0.52))
      )
        continue
      if (difficulty === 0 && step === 12 && bar % 2 === 1) continue
      const prefer = on[1] ? 1 : on[0] ? 0 : on[4] ? 2 : Math.floor(rng() * 3)
      let lane = (prefer + Math.floor(bar / 2) + i) % 3
      if (lane === last || rng() < 0.22) lane = (lane + 1 + Math.floor(rng() * 2)) % 3
      last = lane
      notes.push({ lane, at: (bar * 16 + step + (step % 2 ? swing : 0)) * tick })
    }
  }
  return notes
}
export function session(cues: Cue[], i: number) {
  const windowSec = i < 2 ? 0.205 : i < 5 ? 0.175 : 0.145
  const run = { combo: 0, maxCombo: 0, perfect: 0, hits: 0, misses: 0, strays: 0, points: 0 }
  const done = new Set<number>()
  function expire(time: number) {
    for (let k = 0; k < cues.length && cues[k].at < time - windowSec; k++) {
      if (done.has(k)) continue
      done.add(k)
      run.misses++
      run.combo = 0
    }
  }
  function hit(lane: number, time: number) {
    expire(time)
    let pick = -1,
      delta = windowSec
    for (let j = 0; j < cues.length; j++) {
      const cue = cues[j],
        diff = Math.abs(cue.at - time)
      if (!done.has(j) && lane === cue.lane && diff <= delta) {
        pick = j
        delta = diff
      }
    }
    if (pick === -1) {
      if (time >= cues[0].at - windowSec && time < cues.at(-1)!.at + windowSec) {
        run.strays++
        run.combo = 0
      }
      return 0
    }
    done.add(pick)
    run.hits++
    run.combo++
    run.maxCombo = Math.max(run.combo, run.maxCombo)
    const perfect = delta <= windowSec * 0.52
    if (perfect) run.perfect++
    run.points += perfect ? 100 : 75
    return perfect ? 2 : 1
  }
  function score() {
    return Math.max(0, Math.round((run.points - run.strays * 35) / cues.length))
  }
  return { run, hit, done, expire, score }
}
