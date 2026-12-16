import type { Game } from './engine'
import { Artist, hash } from './roster'
export const freshChat = () => ({
  seed: crypto.getRandomValues(new Uint32Array(2)).join('-'),
  legacyOrder: false,
  next: 0,
  seen: {} as Record<string, string>,
  seq: 0,
  history: [] as { id: string; day: number; n: number; out: string; text: string }[],
})
export type Chat = ReturnType<typeof freshChat>
export function validChat(c: Chat) {
  return (
    !c ||
    (typeof c.seed === 'string' &&
      Number.isSafeInteger(c.next) &&
      Number.isSafeInteger(c.seq) &&
      !!c.seen &&
      typeof c.seen === 'object' &&
      !Array.isArray(c.seen) &&
      Object.values(c.seen).every((x) => typeof x === 'string') &&
      Array.isArray(c.history) &&
      c.history.length <= 180 &&
      c.history.every(
        (m) =>
          typeof m.id === 'string' &&
          typeof m.out === 'string' &&
          typeof m.text === 'string' &&
          Number.isSafeInteger(m.day) &&
          Number.isSafeInteger(m.n),
      ))
  )
}
export const pick = (key: string, items: string[]) => items[hash(key) % items.length]
export function proposal(g: Game, a: Artist, signature: string) {
  const key = g.chat.seed + a.id + ':' + g.day
  const open = pick(key + 'tone', [
    'Tu as deux minutes ?',
    'Écoute ça 👀',
    'Je viens de sortir du studio.',
    'Je te dis ça avant de perdre le fil.',
    'Imagine juste la scène…',
    'Je crois que je tiens un truc.',
    'J’ai griffonné ça cette nuit.',
    'Je repensais à notre son ' + a.genre + '.',
  ])
  const action = pick(key + 'action', [
    'On tourne',
    'On enregistre',
    'On diffuse en direct',
    'On prépare',
    'On produit',
  ])
  const scene = pick(key + 'scene', [
    'une session à la bougie',
    'un mini-concert',
    'une version dépouillée du refrain',
    'un freestyle',
    'une reprise à deux voix',
    'un live sans coupure',
    'une impro avec un quatuor',
    'une performance filmée au téléphone',
    'un duo surprise',
    'une session avec des percussions',
  ])
  const place = pick(key + 'place', [
    'dans un vieux cinéma',
    'sur le dernier métro',
    'au milieu du public',
    'sur un toit au lever du jour',
    'dans un skatepark vide',
    'au bord de l’eau',
    'dans un garage éclairé au néon',
    'chez un disquaire',
    'dans une gare après la fermeture',
    'au fond d’un club',
  ])
  return open + ' ' + (hash(key) % 7 === 0 ? signature : action + ' ' + scene + ' ' + place + ' ?')
}
export function recordChoice(g: Game, id: string, text: string, out: string) {
  const c = g.chat
  c.history.push({ id, day: g.day, n: ++c.seq, out: '', text }, { id, day: g.day, n: ++c.seq, out, text: '' })
  c.history = c.history.slice(-180)
}
export function exchange(g: Game, a: Artist, out = '', decision = '') {
  const c = g.chat,
    key = c.seed + a.id + ':' + ++c.seq + ':' + g.day
  const song = g.tracks.find((t) => t.artist === a.id)
  const topic = out.toLowerCase()
  const pool = decision
    ? [
        'Merci de m’avoir écouté.',
        'Ça me va, on fait comme ça 🤝',
        'Je préviens l’équipe !',
        'Je note ça. Merci pour la confiance.',
      ]
    : /clip|vidéo|tourner/.test(topic)
      ? [
          'Je veux qu’on raconte la fin en premier.',
          'Un seul plan, caméra à l’épaule.',
          'Je verrais bien une lumière rouge, et rien d’autre.',
          'Tu sais quoi ? On pourrait confier la caméra aux fans.',
        ]
      : /feat|duo|collab/.test(topic)
        ? [
            'Il nous faut une voix grave pour le pont.',
            'Et si on cherchait hors du label ?',
            'Je laisserais bien le premier couplet à un talent inconnu.',
            'Je veux une voix à l’opposé de la mienne.',
          ]
        : /concert|tournée|scène|live/.test(topic)
          ? [
              'Je veux entendre la salle chanter avant moi.',
              'Tu crois qu’on peut ouvrir dans le noir ?',
              'Une petite salle pleine, ça me manque.',
              'Il nous faut un rappel que personne ne voit venir.',
            ]
          : /forme|repos|ça va|fatigue|moral/.test(topic)
            ? a.energy < 45
              ? [
                  'J’ai besoin de couper un peu.',
                  'La voix tire, je préfère souffler.',
                  'Je dors mal ces jours-ci.',
                ]
              : (a.mood ?? 90) < 50
                ? [
                    'J’ai du mal à retrouver le plaisir de jouer.',
                    'On peut se parler sans le reste de l’équipe ?',
                  ]
                : [
                    'La voix tient bien aujourd’hui !',
                    'J’ai envie de tout donner.',
                    'Ça va mieux depuis que je coupe mon téléphone la nuit.',
                  ]
            : /merci|bravo|confiance|fier/.test(topic)
              ? [
                  'Ça compte beaucoup venant de toi.',
                  'On a fait du chemin ensemble ❤️',
                  'Tu tombes bien, j’avais besoin de le lire.',
                ]
              : /studio|son|titre|album|beat|musique/.test(topic) || !out
                ? [
                    'Je viens de trouver un pont pour le prochain titre.',
                    'Et si on coupait la basse juste avant le refrain ?',
                    'J’ai une mélodie en tête depuis ce matin.',
                    'Je voudrais garder le souffle entre les prises.',
                    song
                      ? 'Je réécoute « ' + song.name + ' ». Le refrain me reste en tête.'
                      : 'Je cherche encore ma couleur dans le ' + a.genre + '.',
                    'Je teste un couplet sans batterie.',
                    'Les fans me réclament une démo.',
                  ]
                : [
                    'Je vais y réfléchir à tête reposée.',
                    'Tu m’en dis plus ?',
                    'On en parle au studio ?',
                    'Je te relis après la session.',
                    'Je ne sais pas encore quoi en penser.',
                  ]
  const recent = c.history.filter((m) => m.id === a.id).slice(-5)
  const fresh = pool.filter((x) => !recent.some((m) => m.text.startsWith(x)))
  let text = pick(key, fresh.length ? fresh : pool)
  if (!out && !decision)
    text +=
      ' ' +
      pick(key + 'end', [
        'Tu passes écouter ?',
        'Je t’envoie ça quand c’est prêt ?',
        'Tu en penses quoi ?',
        'Je voulais te le dire avant les autres.',
        'Je garde ça entre nous pour le moment.',
      ])
  c.history.push({ id: a.id, day: g.day, n: c.seq, out: out.trim().slice(0, 320), text })
  c.history = c.history.slice(-180)
}
