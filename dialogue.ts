import type { Game } from './engine'
import { Artist, hash } from './roster'
export const freshChat = () => ({
  seed: crypto.getRandomValues(new Uint32Array(2)).join('-'),
  legacyOrder: false,
  next: 0,
  seen: {} as Record<string, string>,
  seq: 0,
  history: [] as {
    id: string
    day: number
    n: number
    out: string
    text: string
    topic?: string
    stage?: number
    source?: 'cloud' | 'device' | 'script'
  }[],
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
          (m.topic === undefined || typeof m.topic === 'string') &&
          (m.stage === undefined || Number.isSafeInteger(m.stage)) &&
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
    'dans la dernière rame du métro',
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
export const expired = 'Proposition expirée · sans réponse'
export function expire(g: Game) {
  for (const m of g.world?.mail || []) if (!m.answer && m.day < g.day) m.answer = expired
}
export const tourManager = 'staff:noe'
export const manager = 'staff:ines'
export const rivalId = (i: number) => 'label:' + i
export function staff(g: Game) {
  if (!g.team.length) return []
  return [
    { id: manager, name: 'Inès · Management', role: 'Manager du label', active: true },
    { id: tourManager, name: 'Noé · Tournées', role: 'Manager de tournée', active: true },
    ...(g.world?.labels || [])
      .map((l, i) => ({
        id: rivalId(i),
        name: l.name,
        role: 'Label concurrent',
        active: (g.dynasty?.closed[i] || 0) <= g.day,
      }))
      .filter((x) => x.active || g.chat.history.some((m) => m.id === x.id)),
  ]
}
export function push(g: Game, id: string, out: string, text: string, topic: string, stage = 0) {
  const c = g.chat
  c.history.push({ id, out: out.trim().slice(0, 320), text, topic, stage, n: ++c.seq, day: g.day })
  c.history = c.history.slice(-180)
}
const normalize = (t: string) =>
  t
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
const topics = [
  ['budget', /budget|argent|combien|prix|coute|cash|finance|euros?/],
  ['clip', /clip|video|filmer|tournage/],
  ['feat', /feat|duo|collab|ensemble/],
  ['live', /scene|live|tournee|concert|salle/],
  ['health', /forme|repos|fatigu|ca va|moral|energie|souffl/],
  ['release', /sortie|sortir|streams?|ecoutes?|promo|public|fans/],
  ['studio', /studio|album|beat|musique|titre|refrain|maquette|couplet|\bson\b/],
  ['deal', /contrat|renouvel|royalt|negoci|signature/],
  ['trust', /confiance|respect|relation|franc|probleme/],
] as const
// Each scene contains a question, two possible directions and a reason for the speaker's position.
type Scene = [string, string, string, string, string, string]
function scene(g: Game, id: string, topic: string, a?: Artist): Scene {
  const song = g.tracks.find((t) => t.artist === a?.id),
    title = song ? '« ' + song.name + ' »' : 'le prochain titre'
  const money = Math.floor(g.cash).toLocaleString('fr-FR') + ' €'
  if (id === tourManager) {
    const show = g.bookings.filter((b) => b.day >= g.day).sort((a, b) => a.day - b.day)[0]
    const artist = g.team.find((a) => a.id === show?.artist)
    if (show && artist)
      return [
        artist.name +
          ' à ' +
          show.city +
          ', J' +
          show.day +
          '. ' +
          show.crowd.toLocaleString('fr-FR') +
          ' personnes prévues. On ouvre fort ou on les laisse venir ?',
        'Fort dès le début',
        'Tout en douceur',
        'Je vois bien le premier refrain sans prévenir, avec toutes les lumières de face.',
        'Je garderais la scène noire jusqu’à la première note.',
        'Avec ' +
          artist.energy +
          ' % d’énergie, je pense surtout à la fin du concert. Il faut garder de quoi faire le rappel.',
      ]
    if (topic === 'budget')
      return [
        'Sur les ' + money + ' en caisse, tu veux privilégier la scène ou la promo ?',
        'La scène',
        'La promo',
        'Alors je comparerais les frais des villes avant de bloquer la première date.',
        'Je montrerais une répétition brute, ça coûte moins cher qu’un teaser.',
        'Je préfère voir une petite salle pleine qu’une grande à moitié vide.',
      ]
    return [
      'On n’a aucune date de prévue. On commence dans une petite salle ou on vise plus grand ?',
      'Petite salle',
      'Plus grand',
      'Une salle où on voit les visages, ça change la façon de chanter.',
      'Dans ce cas, regarde les prévisions de public avant de réserver.',
      'Une tournée, ça se construit aussi avec des jours sans scène.',
    ]
  }
  if (id === manager) {
    const star = g.team.filter((x) => x.until >= g.day).sort((a, b) => a.until - b.until)[0]
    if (!star)
      return [
        'On reprend le recrutement ?',
        'Un débutant',
        'Une tête d’affiche',
        'Je commencerais par les avances les plus basses.',
        'Regarde les royalties avant de signer.',
        'Sans contrat actif, le studio va rester vide.',
      ]
    if (topic === 'deal')
      return [
        star.name + ' arrive en fin de contrat au J' + star.until + '. On en parle maintenant ?',
        'Oui, anticipons',
        'On attend',
        'Regarde les conditions sur sa fiche avant de promettre quoi que ce soit.',
        'D’accord. Au-delà du J' + star.until + ', on perd sa disponibilité.',
        'C’est le premier contrat qui arrive à échéance. Je déteste négocier dans l’urgence.',
      ]
    if (topic === 'budget')
      return [
        'On a ' + money + ' en caisse. Tu veux garder une réserve ou investir ?',
        'Garder une réserve',
        'Investir',
        'Je mettrais les renouvellements à l’abri en premier.',
        'À ta place, ' +
          (g.cash < 5000
            ? 'je laisserais passer les projets à 5 000 €.'
            : 'je testerais une seule campagne avant d’en financer deux.'),
        'Une sortie qui marche ne garantit pas la prochaine. Je regarde ce qu’on peut encore payer si elle rate.',
      ]
    return [
      star.name +
        ' est à ' +
        star.energy +
        ' % d’énergie. Tu préfères protéger sa voix ou préparer la suite ?',
      'Repos',
      'Préparer la suite',
      'Bonne décision. Une prise forcée, ça s’entend.',
      'Je commencerais par choisir le morceau. On peut préparer sans enregistrer.',
      'Son contrat court jusqu’au J' + star.until + '. On doit aussi penser à ce qui se passe après.',
    ]
  }
  if (!a) {
    const i = Number(id.split(':')[1]),
      l = g.world.labels[i],
      other = g.team.find((x) => x.until >= g.day)?.name || g.label
    if (topic === 'feat' || topic === 'budget')
      return [
        'Si on partage une affiche avec ' + other + ', qui ouvre ?',
        'Chez nous',
        'Chez vous',
        'Vous ouvrez, nous on ferme. Je veux que les deux noms aient la même taille.',
        'On peut ouvrir. En échange, je veux un vrai duo au rappel.',
        'Nos publics se croisent déjà. Je ne veux pas que ça ressemble à une première partie déguisée.',
      ]
    const opening = [
      'On vous voit grimper.',
      'On entend parler de vous dans les petites salles.',
      'Vos sorties ont attiré notre attention.',
      'Je vous écris en dehors des circuits habituels.',
      'Je vais être direct.',
    ][i]
    return [
      opening +
        ' Notre actualité du jour ? « ' +
        l.action +
        ' ». Et chez ' +
        g.label +
        ', vous jouez la concurrence ou on discute ?',
      'On discute',
      'Chacun sa route',
      'Alors parlons musique. Vous verriez ' + other + ' sur un duo avec un de nos artistes ?',
      'Très bien. On se retrouvera dans les classements.',
      'J’ai vu le nom de ' + other + ' circuler. J’essaie de comprendre si on vise le même public.',
    ]
  }
  const partner = g.team.find((x) => x.id !== id && x.until >= g.day)
  const atmosphere = g.chat.seed + a.id + topic + Math.floor(g.day / 3)
  const location = pick(atmosphere, [
    'une laverie à 3 h du matin',
    'une laverie vide sous les néons',
    'la laverie au pied de mon ancien immeuble',
    'une laverie pendant une panne de courant',
  ])
  const moment = pick(atmosphere, [
    'pendant les balances',
    'en plein rappel',
    'sur le dernier refrain',
    'juste après le premier morceau',
  ])
  const voices: Record<string, string[]> = {
    Ambitious: ['Je veux marquer le coup.', 'Je vise plus haut cette fois.'],
    Humble: ['Je sais pas si ça vaut le coup de te déranger.', 'Dis-moi franchement si je me trompe.'],
    Stubborn: ['Je sais ce que tu vas me dire.', 'Je reviens là-dessus, oui.'],
    Greedy: ['Avant qu’on parle chiffres…', 'Je veux savoir ce qu’on y gagne.'],
    Visionary: ['Ferme les yeux deux secondes.', 'J’ai une image en tête.'],
    Creative: ['Note vocale de quatre minutes supprimée 😅', 'Je viens de griffonner ça sur un ticket.'],
    Rebellious: ['Tant pis si ça plaît pas à tout le monde.', 'Je vais être cash.'],
    Charismatic: ['Promis, ça reste entre nous ?', 'T’as une minute pour moi ?'],
    Perfectionist: ['J’ai tourné ça dans tous les sens.', 'Je bloque sur un détail.'],
    Social: ['On peut en parler tous les deux ?', 'J’aurais préféré te voir en vrai.'],
  }
  const scenes: Record<string, Scene> = {
    clip: [
      'Pour ' + title + ', je me vois dans ' + location + '. On filme mon visage ou juste mon reflet ?',
      'Ton reflet',
      'Ton visage',
      'Dans le hublot alors. Le tambour s’arrête pile avant le dernier mot.',
      'OK, mais une seule prise. Si je craque un peu à la fin, on garde.',
      'Quand je chante ce passage, je pense à quelqu’un que j’évite depuis deux ans. Ça se voit.',
    ],
    feat: [
      (partner
        ? 'J’entends bien ' + partner.name + ' sur le deuxième couplet.'
        : 'J’aimerais une voix extérieure au label.') + ' On écrit à deux ou chacun dans son coin ?',
      'À deux',
      'Séparément',
      'Alors pas de téléphone. On se dit les trucs gênants avant de chercher les rimes.',
      'J’aime bien. On découvre les deux versions en même temps au studio.',
      'Mon dernier duo ressemblait à deux solos collés. J’ai pas envie de refaire ça.',
    ],
    live: [
      'Si je coupe l’instru ' + moment + ' et que personne ne chante… tu me laisses tenter ?',
      'Vas-y',
      'Garde une sécurité',
      'Rien que de te lire, j’ai les mains moites. Mais je vois la salle dans le noir.',
      'Une note au piano si je fais signe. Ça, je peux vivre avec.',
      'Je veux savoir si les gens viennent pour les mots ou juste pour la basse.',
    ],
    health: [
      (a.energy < 45
        ? 'J’ai la gorge en papier.'
        : (a.mood ?? 90) < 50
          ? 'Je fais bonne figure devant les autres, mais je doute.'
          : 'Physiquement ça va. C’est ma tête qui mouline.') + ' Tu veux la version honnête ?',
      'Je t’écoute',
      'On en reparlera',
      'J’ai peur que tu préfères mes chiffres à mes morceaux. Voilà, c’est dit.',
      'OK. Mais quand je dis que je suis fatigué, ça veut parfois dire autre chose.',
      'On parle souvent des ' +
        a.fans.toLocaleString('fr-FR') +
        ' fans. Rarement de ce que ça fait de les décevoir.',
    ],
    release: [
      (song
        ? title + ' a ' + song.streams.toLocaleString('fr-FR') + ' écoutes.'
        : 'J’ai pas encore de titre dehors.') + ' Je montre un extrait ou je garde la surprise ?',
      'Un extrait',
      'La surprise',
      'Je mettrais le début du deuxième couplet. Le refrain, tout le monde s’y attend.',
      'Alors silence radio. Juste la pochette la veille, sans légende.',
      'Je passe plus de temps à surveiller les chiffres qu’à écrire. Ça me fait bizarre.',
    ],
    deal: [
      'Mon contrat finit au J' + a.until + '. Tu me vois encore ici après ?',
      'Oui',
      'Rien de promis',
      'Ça me rassure. On reparlera des conditions sur ma fiche, à froid.',
      'Merci de me le dire franchement. Je vais réfléchir à la suite aussi.',
      'Je veux pouvoir finir ce que j’ai commencé sans regarder le calendrier tous les matins.',
    ],
    trust: [
      a.relationship < 50
        ? 'On va pas se mentir, j’ai du mal à te suivre.'
        : 'Je peux te dire un truc sans que ça sorte d’ici ?',
      'Je t’écoute',
      'Plus tard',
      'Quand tu décides sans moi, j’ai l’impression de juste prêter ma voix. J’ai besoin d’avoir mon mot à dire.',
      'D’accord. Je préfère attendre que de parler dans le vide.',
      'J’ai signé pour faire de la musique ensemble. Parfois je me demande si on entend encore la même chose.',
    ],
    budget: [
      'On parle des 5 000 € pour le projet ou de mon contrat ?',
      'Du projet',
      'Du contrat',
      'Pour le projet, je veux surtout payer les gens qui m’accompagnent. Seul le bouton de financement valide la dépense.',
      'On ouvre ma fiche ensemble ? Je préfère qu’on pose les chiffres avant de se faire des promesses.',
      'Je veux que tout le monde soit payé, même les gens qu’on voit pas sur la photo.',
    ],
    studio: [
      'J’ai deux prises pour ' +
        title +
        '. Celle où ma voix se casse me fait quelque chose. Tu garderais laquelle ?',
      'La prise fragile',
      'La prise propre',
      'Ah merci. J’ai failli l’effacer trois fois. On entend même ma respiration juste avant.',
      'Je m’en doutais un peu. Je garderais quand même la première pour la fin du morceau.',
      'C’est la seule fois où j’ai pensé à la personne à qui j’écrivais au lieu de penser au micro.',
    ],
  }
  const result = scenes[topic] || scenes.studio
  if (hash(atmosphere + 'voice') % 3 !== 0)
    result[0] = pick(atmosphere + 'tone', voices[a.personality] || ['Tu as une minute ?']) + ' ' + result[0]
  return result
}
function lastTurn(g: Game, id: string) {
  return g.chat.history.filter((m) => m.id === id && m.topic && m.topic !== 'request').at(-1)
}
export function suggestions(g: Game, id: string, a?: Artist) {
  const last = lastTurn(g, id)
  const base =
    id === tourManager
      ? ['Les concerts ?', 'Le budget ?']
      : id === manager
        ? ['Le budget ?', 'Les contrats ?', 'La forme ?']
        : !a
          ? ['Un duo ?', 'Vos sorties ?']
          : [
              'La forme ?',
              'Un feat ?',
              'Idée de clip ?',
              'Le studio ?',
              'La scène ?',
              'Nos sorties ?',
              'Notre relation ?',
            ]
  if (!last || g.day - last.day > 2) return base
  if (last.topic === 'missed' && !last.out) return ['Désolé pour hier', 'Je suis là', ...base]
  if (a && last.stage === 1 && (last.topic === 'health' || last.topic === 'trust'))
    return ['Tu peux compter sur moi', 'Pourquoi ?', 'Et ensuite ?', ...base]
  const [, yes, no] = scene(g, id, last.topic, a)
  return [
    ...(last.stage === 0
      ? [yes, no, 'Pourquoi ?']
      : last.stage === 1
        ? ['Et ensuite ?', 'Pourquoi ?', 'Merci']
        : ['On change de sujet']),
    ...base,
  ]
}
export function talk(g: Game, id: string, out: string, a?: Artist, initial?: string) {
  const prev = lastTurn(g, id),
    recent = prev && g.day - prev.day <= 2 ? prev : null
  const input = normalize(out.trim()),
    key = g.chat.seed + id + g.chat.seq
  const old = recent ? scene(g, id, recent.topic, a) : null
  const choice =
    old && recent.stage === 0 ? (input === normalize(old[1]) ? 1 : input === normalize(old[2]) ? 2 : 0) : 0
  const explicit = topics.find(([, re]) => re.test(input))?.[0]
  const topic =
    initial ||
    (choice ? recent.topic : explicit || recent?.topic) ||
    (a ? 'studio' : id === manager ? 'budget' : 'release')
  const [ask, yes, no, left, right, why] = scene(g, id, topic, a)
  let text = ask,
    stage = 0
  const lastMiss = g.world?.mail.find((m) => m.id === id && m.answer === expired)
  const same = recent?.topic === topic
  const worried = a && (a.energy < 45 || (a.mood ?? 90) < 50)
  if (!initial) {
    const past = g.agenda?.past.find((x) => x.from === id || x.artist === id)
    const release = a && g.tracks.find((t) => t.artist === id)
    if (past && /souviens|derniere fois|notre histoire|promesse|fait confiance/.test(input)) {
      const memory = {
        tenu: 'Tu as tenu parole. Si on remet ça, je suis partant.',
        rompu:
          'Je me souviens surtout du moment où j’ai compris que tu n’allais pas le faire. Il faudra du temps.',
        refusé: 'Tu avais dit non dès le départ. Sur le moment ça m’a vexé, mais j’ai pu m’organiser.',
        silence:
          'J’ai passé la soirée à attendre ton message. J’aimerais mieux qu’on se dise les choses cette fois.',
        annulé: 'On a dû tout annuler. Personne n’y pouvait grand-chose.',
      }
      text = 'Le J' + past.day + ' ? ' + memory[past.result]
      stage = 2
    } else if (a && /comment tu te sens|heureux|le moral|tu vas bien|tout va bien/.test(input)) {
      text =
        a.energy < 40
          ? 'J’ai même pas défait mon sac en rentrant. Je veux juste une soirée sans réveil demain.'
          : a.relationship < 45
            ? 'Tu veux la vraie réponse ? J’ai du mal à savoir si je peux encore compter sur toi.'
            : release
              ? 'Je regarde les ' +
                release.streams.toLocaleString('fr-FR') +
                ' écoutes de « ' +
                release.name +
                ' ». Je sais que je devrais décrocher mais ça fait quelque chose.'
              : 'J’ai hâte que notre premier titre sorte. Pour l’instant je le chante surtout à mes murs.'
      stage = 2
    } else if (input === 'on change de sujet') {
      const other = a
        ? topic === 'live'
          ? 'feat'
          : 'live'
        : id === manager
          ? topic === 'budget'
            ? 'deal'
            : 'budget'
          : topic === 'feat'
            ? 'release'
            : 'feat'
      return talk(g, id, 'On change de sujet', a, other)
    } else if (a && /tu peux compter|je suis la|crois en toi|je te soutiens|fais confiance/.test(input)) {
      text = worried
        ? 'Alors laisse-moi souffler ce soir. J’ai envie de revenir avec une idée, pas juste pour faire mes heures.'
        : 'Ça fait du bien à lire. La prochaine fois que je doute, rappelle-moi cette conversation.'
      stage = 2
    } else if (a && /laisse tomber|tais.toi|nul|m.en fous|pas le temps/.test(input)) {
      text =
        a.relationship < 50
          ? 'Voilà. C’est exactement pour ça que j’hésite à t’écrire.'
          : 'OK. Je vais prendre un peu de recul, parce que là ça pique.'
      stage = 2
    } else if (
      choice ||
      (same && recent.stage === 0 && /^(oui|ok|vas.y|go|non|pas maintenant|d.accord|carr.ment)\b/.test(input))
    ) {
      const agree = choice ? choice === 1 : !/^non|^pas/.test(input)
      text = agree ? left : right
      stage = 1
    } else if (/pourquoi|explique|comment ca|developpe/.test(input) && recent) {
      text = recent.text === why ? ask : why
      stage = recent.stage
    } else if (same && recent.stage === 1 && /^(oui|ok|non|exact|vas.y|super|parfait)/.test(input)) {
      text = pick(key, [
        'Je garde ça en tête pour la suite.',
        'D’accord. Merci d’avoir pris le temps.',
        'Ça marche. Je te laisse, on en reparle.',
      ])
      stage = 2
    } else if (/ensuite|apres|et donc/.test(input) && recent) {
      text =
        id === tourManager
          ? 'On se retrouve aux balances. Et avant de signer une date, vérifie le planning des artistes.'
          : id === manager
            ? 'Je regarderais les contrats qui arrivent à échéance avant de bloquer le moindre euro.'
            : !a
              ? 'On en reste aux intentions. Si vous voulez concrétiser, il faudra passer par les négociations.'
              : topic === 'health' || topic === 'trust'
                ? 'La prochaine fois qu’on se voit, laisse-moi finir ma phrase avant de chercher une solution. Ça me suffira.'
                : topic === 'clip'
                  ? 'Je ferais un essai au téléphone avant de dépenser quoi que ce soit. Tu peux lancer le vrai tournage depuis le titre.'
                  : 'Je voudrais dormir dessus. Tu sais ce que j’ai retenu ? « ' +
                    recent.out.slice(0, 55) +
                    ' ». Ça change ma façon de voir le truc.'
      stage = 2
    } else if (/desole|pardon|excuse/.test(input)) {
      text = lastMiss
        ? 'Pour le J' +
          lastMiss.day +
          ' ? C’est passé. La prochaine fois, même un « pas aujourd’hui », ça me va.'
        : 'Merci de le dire. On reprend tranquillement ?'
      stage = 2
    } else if (/merci|bravo|fier de toi/.test(input)) {
      text = pick(key, [
        'Ça me touche que tu le dises.',
        'Merci à toi d’avoir pris le temps.',
        'Je garde ce message pour les jours où je doute.',
      ])
      stage = 2
    } else if (/^(salut|hey|bonjour|coucou|yo)\b/.test(input) && !explicit) {
      text = pick(key, ['Hey !', 'Salut, justement je pensais à toi.', 'Ah, tu tombes bien.']) + ' ' + ask
    } else if (!explicit && !choice && out) {
      text =
        pick(key, [
          'Quand tu dis « ' + out.slice(0, 48) + ' », tu penses à quoi exactement ?',
          'Je veux être sûr de te suivre. Tu peux préciser ?',
          'Attends, on parle toujours de la même chose ?',
        ]) +
        ' ' +
        (recent?.stage === 0 ? 'Je pensais à « ' + yes + ' » ou « ' + no + ' ».' : '')
      stage = recent?.stage ?? 2
    } else if (same && recent.stage === 0)
      text =
        recent.text === why
          ? 'Si on doit trancher maintenant, tu préfères « ' + yes + ' » ou « ' + no + ' » ?'
          : why
    else if (prev?.topic === topic && prev.stage === 1)
      text = 'La dernière fois tu m’as dit « ' + prev.out.slice(0, 60) + ' ». Tu as changé d’avis ? ' + ask
  }
  push(g, id, out, text, topic, stage)
}
export function exchange(g: Game, a: Artist, out = '', decision = '') {
  if (decision) {
    const financed = decision.startsWith('Projet')
    push(
      g,
      a.id,
      out,
      financed
        ? pick(g.chat.seed + g.day, [
            'Je viens de rappeler tout le monde. Tu aurais entendu le cri au bout du fil !',
            'Tu sais que j’avais déjà écrit le message pour annuler ? Je viens de l’effacer.',
          ])
        : a.energy < 55
          ? 'Merci. J’osais pas te dire que je tenais à peine debout.'
          : 'J’avoue, je suis un peu déçu. Je garde l’idée dans mes notes.',
      financed ? 'release' : 'health',
      2,
    )
    return
  }
  const topic =
    a.energy < 45
      ? 'health'
      : a.until - g.day <= 4
        ? 'deal'
        : pick(g.chat.seed + a.id + g.day + a.personality, [
            'live',
            'studio',
            'trust',
            'feat',
            'clip',
            'release',
          ])
  talk(g, a.id, out, a, out ? undefined : topic)
}
export function dailyVoices(g: Game) {
  const active = g.team.filter((a) => a.until >= g.day)
  if (!active.length) return
  const c = g.chat,
    seed = c.seed + g.day
  for (const m of g.world.mail.filter((m) => m.day === g.day - 1)) {
    const a = active.find((x) => x.id === m.id)
    if (!a) continue
    if (m.answer === expired) {
      const ignored = g.world.mail.filter((x) => x.id === m.id && x.answer === expired).length
      const response =
        ignored > 1
          ? pick(seed, [
              'Encore une fois, j’ai dû répondre à ta place. Je préfère un non à une journée sans nouvelles.',
              'Ça fait ' +
                ignored +
                ' fois que je reste sans réponse. Je dois passer par le management pour avoir ton avis ?',
              'Je peux gérer un refus. Le silence à répétition, c’est plus compliqué.',
            ])
          : pick(seed + a.id, [
              'J’ai laissé passer le créneau. Tu aurais pu me dire que c’était pas le moment.',
              'Hier, j’ai vérifié mon téléphone jusqu’à minuit. On a raté le coche.',
              'J’ai dit à l’équipe de rentrer. La prochaine fois, juste un mot, ça m’aiderait.',
            ])
      push(g, a.id, '', response, 'missed', 2)
    } else if (m.answer?.startsWith('Projet'))
      push(
        g,
        a.id,
        '',
        'Pour hier… ' +
          m.answer.split(' · ')[1] +
          ' ! J’ai reçu un message de quelqu’un qui nous a découverts grâce à ça.',
        'release',
        2,
      )
    else if (m.answer?.startsWith('Pause'))
      push(
        g,
        a.id,
        '',
        'Hier tu m’as dit de souffler. J’ai passé la soirée sans casque, ça faisait des mois.',
        'health',
        2,
      )
  }
  const nearest = active.find((a) => a.until - g.day === 2)
  if (nearest || g.day === 2 || (g.day % 6 === hash(c.seed) % 6 && g.day > 4)) {
    talk(g, manager, '', undefined, nearest ? 'deal' : g.cash < 10000 || g.day === 2 ? 'budget' : 'health')
  } else if (g.bookings.some((b) => b.day === g.day + 1)) talk(g, tourManager, '', undefined, 'live')
  else if (g.day === 3 || (g.day > 4 && hash(seed + 'industry') % 5 === 0)) {
    const i = (g.day - 2) % 5
    if ((g.dynasty?.closed[i] || 0) <= g.day) talk(g, rivalId(i), '', undefined, 'release')
  }
}
