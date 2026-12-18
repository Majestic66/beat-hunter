import { projectBrief } from './projects'
import type { Game } from './engine'
import { hash } from './roster'
import { manager, tourManager, staff } from './dialogue'
import { bond } from './dynasty'
import { goal, goals, budget, achieved } from './initiatives'
import { nextStory } from './soul'
import { words } from './legacy'

// Details predating the career stay stable, even if an artist moves to another label.
const cast: Record<string, string[]> = {
  'Naya Sol': [
    'Je faisais mes harmonies dans la cage d’escalier après le dernier métro. Ma sœur gardait la porte ouverte pour que la lumière ne coupe pas.',
    'Je veux entendre une salle chanter ma voix du dessous, celle que personne ne remarque au premier passage.',
    'J’ai peur de disparaître derrière un refrain trop lisse. Voix intime, silences, humour discret. Je pose mes limites sans hausser le ton.',
  ],
  'Axel Vane': [
    'Je réparais les amplis du local de répétition. Une basse qui grésille, ça me rappelle mes potes du sous-sol.',
    'Je veux savoir si mon couplet tient debout une fois la basse coupée.',
    'Je déteste qu’on me vende comme un produit. Phrases courtes, sarcasme sec. Quand je doute je parle de technique.',
  ],
  'Mika Rei': [
    'Je composais des génériques de jeux imaginaires avec le petit clavier du salon.',
    'Je veux glisser un texte triste derrière un refrain qui pétille.',
    'Je vais très vite dans les idées. Si on me demande juste de sourire, je deviens glaciale.',
  ],
  'Kairo B': [
    'À Lagos je portais les congas de mon oncle. Il me laissait jouer pendant sa pause.',
    'Je rêve de payer de vrais percussionnistes pour la route.',
    'Je teste tout sur la piste. Je taquine mais je défends mon équipe avant mon ego.',
  ],
  'Ruby Ash': [
    'J’écrivais au dos des commandes du pub avant de monter les amplis sur des chaises.',
    'Je veux enregistrer un groupe dans une seule pièce, même si on entend les voisins.',
    'Humour pince-sans-rire. Le mot potentiel m’agace, je veux des preuves.',
  ],
  'Santo Cruz': [
    'Mon premier kit de batterie venait de bruits d’atelier que je découpais sur un téléphone.',
    'Je veux produire un titre entier avec les sons de ma rue.',
    'Réservé, attentif aux détails. Je refuse que la promo transforme mon quartier en décor.',
  ],
  Ayana: [
    'Ma cousine m’a appris à mixer sur ses platines, à condition de ranger les câbles le dimanche.',
    'Je veux pouvoir étirer les morceaux en live sans regarder une montre.',
    'Calme et précise, je garde le dernier mot sur le groove.',
  ],
  'Juno K': [
    'À Séoul je restais après les répétitions pour programmer mes synthés dans le noir.',
    'Je veux signer moi-même les arrangements de scène.',
    'Politesse très maîtrisée, puis franchise brutale quand on oublie mes crédits.',
  ],
  'Dario Lux': [
    'Mon père jouait de la guitare sur le balcon. Je tapais les contretemps sur la rambarde.',
    'Je cherche une chanson qui marche à la guitare seule et qui retourne un club.',
    'Chaleureux et moqueur, je fuis les ultimatums.',
  ],
  'Vega Rosa': [
    'J’ai appris le rythme en frappant des mains derrière ma tante aux répétitions.',
    'Je veux faire dialoguer mes racines et la pop sans avoir à me justifier.',
    'Fierté tranquille. Je coupe court aux clichés et pose des questions précises.',
  ],
  'Eden Cole': [
    'J’écrivais pendant les correspondances du bus de nuit à Toronto.',
    'Je veux que des inconnus se reconnaissent dans des textes très personnels.',
    'Je réécris mes phrases à mi-chemin. J’ai peur de trop en dire sur ma famille.',
  ],
  'Liv Zero': [
    'À Berlin je rangeais les retours après les sets du matin. J’écoutais comment la pièce se vidait.',
    'Je veux construire un set où le silence fait danser.',
    'Peu de mots, humour froid. Je préfère une expérience ratée à une copie parfaite.',
  ],
  [manager]: [
    'Inès. Mon premier groupe a perdu sa tournée pour un acompte oublié. Depuis, je confirme tout par écrit.',
    'Je protège la trésorerie et les renouvellements sans sacrifier les artistes.',
    'Je tutoie. Directe, une priorité à la fois. Je dis si les chiffres manquent et je peux contredire le patron.',
  ],
  [tourManager]: [
    'Noé. Ancien régisseur, j’ai déjà démonté une scène sous la pluie pendant que le groupe dormait.',
    'Je veux des salles pleines et une équipe en état de finir la tournée.',
    'Je tutoie. Pragmatique, chaleureux, je parle balances, trajets, fatigue et public.',
  ],
  'label:0': [
    'Je dirige les partenariats après avoir perdu une tête d’affiche au dernier moment.',
    'Je veux des sorties garanties et une place en haut de l’affiche.',
    'Vouvoiement impeccable, une concession contre une garantie.',
  ],
  'label:1': [
    'Je viens de la distribution de mixtapes en main propre.',
    'Je protège ma crédibilité et mes artistes indépendants.',
    'Tutoiement familier. Méfiance des gros budgets.',
  ],
  'label:2': [
    'J’ai construit mon réseau avec des concours de remix.',
    'Je cherche une signature sonore inattendue.',
    'Je tutoie. Rapide, enthousiaste, j’aime tester avant de signer.',
  ],
  'label:3': [
    'Notre premier club a fermé après une soirée vide.',
    'Je préfère une petite jauge fidèle aux gros paris.',
    'Je vouvoie. Je négocie avec douceur, je remarque les promesses oubliées.',
  ],
  'label:4': [
    'J’animais la tranche de nuit dans une radio associative.',
    'Je cherche une voix que les gens reconnaissent en deux secondes.',
    'Je tutoie, curieux, je raisonne en programmation et en public.',
  ],
}
const motives: Record<string, string> = {
  Ambitious: 'Je veux une tête d’affiche. Être le second choix me blesse.',
  Humble: 'Je partage le mérite. Je peine à demander ma part.',
  Stubborn: 'Je défends la première version et je change rarement d’avis sans preuve.',
  Greedy: 'Je vérifie le partage des revenus avant de me lancer.',
  Visionary: 'Je pense au projet dans son ensemble, parfois trop loin pour le budget.',
  Creative: 'Je préfère inventer pendant une prise que répéter une formule.',
  Rebellious: 'Je résiste aux ordres et aux opérations trop commerciales.',
  Charismatic: 'Je vis pour le contact avec la salle et je masque mal la déception.',
  Perfectionist: 'Je réécoute chaque détail et j’ai du mal à finir.',
  Social: 'Je rapproche les gens et je prends les mises à l’écart à cœur.',
}
const draw = (id: string, key: string, options: string[]) =>
  options[hash(key + '|' + id + '!') % options.length]
export function character(g: Game, id: string) {
  const a = g.team.find((x) => x.id === id),
    p = staff(g).find((x) => x.id === id)
  if (!a && !p) throw Error('Contact inconnu')
  const name = a?.name || p.name
  const identity = a ? name : id
  const [origine, envie, voix] = (Object.hasOwn(cast, identity) ? cast[identity] : null) || [
    draw(id, 'orig', [
      'Je doublais des cassettes pour les voisins.',
      'Ma première cabine était un placard avec deux couettes.',
      'Ma première scène était un gymnase presque vide.',
      'J’enregistrais mes idées dans les transports entre deux services.',
      'J’ai appris en observant les balances depuis les coulisses.',
      'Je remplaçais au pied levé les absents du groupe du lycée.',
      'Mon premier micro tenait avec du ruban de chantier.',
      'Je collectionnais les chutes des sessions de mes amis.',
    ]),
    draw(id, 'drive', [
      'Je veux dédier un morceau à la personne qui m’a appris à écouter.',
      'Je rêve d’un concert à la maison avec ma première équipe.',
      'Je veux monter mon propre studio avec mes droits.',
      'Je veux prouver que mon accent mérite de rester.',
      'Je veux donner une première chance à une voix inconnue.',
      'Je veux faire danser une salle sans batterie.',
      'Je voudrais diriger un jour la bande-son d’un film.',
    ]),
    draw(id, 'tone', [
      'Je plaisante pour cacher ma nervosité.',
      'Je réponds par petites touches et je déteste la flatterie.',
      'Je parle en images concrètes, je me braque si on me presse.',
      'Je vais droit au but et je remercie rarement en public.',
      'Je ramène souvent la discussion aux gens du studio.',
      'Je raconte un détail puis je rectifie ma pensée.',
    ]),
  ]
  return {
    nom: name.split(' · ')[0],
    role: a ? 'artiste signé' : p.role,
    origine,
    envie,
    voix,
    caractère: a ? motives[a.personality] : undefined,
    style: a?.bio,
    pays: a?.country,
    age: a?.age,
  }
}
const compact = (s: string) =>
  s
    .replace(/[\w.+-]+@[\w.-]+\.[a-z]+/gi, '[courriel]')
    .replace(/(?:\+?\d[ .()-]?){10,15}/g, '[téléphone]')
    .replace(/https?:\/\/\S+/gi, '[lien]')
    .slice(0, 340)
export function context(g: Game, id: string, text: string) {
  const persona = character(g, id),
    a = g.team.find((x) => x.id === id),
    r = g.agenda?.open.find((x) => x.from === id)
  const staffMember = id === manager || id === tourManager
  const subject = a || g.team.find((x) => x.id === r?.artist)
  const recent = g.chat.history.filter((x) => x.id === id)
  const tokens = compact(text)
    .toLowerCase()
    .split(/[^\p{L}]+/u)
    .filter((w) => w.length >= 5)
  const recalled = recent
    .slice(0, -6)
    .reverse()
    .find((x) => tokens.some((w) => (x.out + ' ' + x.text).toLowerCase().includes(w)))
  const thread = [...(recalled ? [recalled] : []), ...recent.slice(-6)].map((m) => [
    m.day,
    compact(m.out),
    compact(m.text),
  ])
  const story = nextStory(g)
  const pending = g.world?.mail.find((m) => m.id === id && !m.answer && m.day === g.day)
  const rival = id.startsWith('label:') ? g.world?.labels[Number(id.slice(6))] : null
  const facts = {
    projet: projectBrief(g,id),
    jour: g.day,
    interlocuteur: 'La personne qui dirige le label. Prénom inconnu, ne lui donne aucun prénom.',
    trésorerie: id === manager ? Math.floor(g.cash) : undefined,
    équipe: staffMember
      ? g.team
          .filter((x) => x.until >= g.day)
          .sort((a, b) => a.until - b.until)
          .slice(0, 4)
          .map((x) => ({
            nom: x.name,
            énergieSur100: x.energy,
            dernierJourDeContrat: 'J' + x.until,
            concertsDonnés: x.shows,
            fans: x.fans,
          }))
      : undefined,
    artiste: a
      ? {
          énergie: a.energy,
          moral: a.mood,
          confiance: a.relationship,
          finContrat: a.until,
          fans: a.fans,
          concerts: a.shows,
          relations: g.team
            .filter((b) => b !== a && bond(g, id, b.id))
            .slice(0, 3)
            .map((b) => ({ nom: b.name, entente: bond(g, id, b.id) })),
        }
      : undefined,
    concerts: !rival
      ? g.bookings
          .filter((b) => staffMember || b.artist === id)
          .slice(0, 3)
          .map((b) => ({
            artiste: g.team.find((x) => x.id === b.artist)?.name,
            ville: b.city,
            jour: 'J' + b.day,
          }))
      : undefined,
    titres: g.tracks
      .filter((t) => !subject || t.artist === subject.id)
      .slice(0, 3)
      .map((t) => ({ titre: compact(t.name), sortie: 'J' + t.day, écoutes: t.streams, clip: !!t.clip })),
    actualité: rival?.action,
    proposition: pending ? { texte: pending.question, prix: 5000, fin: g.day } : undefined,
    engagement: r
      ? {
          avec: subject?.name,
          objectif: goal(g, r),
          état: r.phase,
          jusquAu: r.due,
          réussi: achieved(g, r),
          reportDemandé: !!r.delayed,
          coût: budget(g, r),
        }
      : undefined,
    précédents: g.agenda?.past
      .filter((x) => x.from === id || x.artist === id)
      .slice(0, 4)
      .map((x) => ({ jour: x.day, demande: goals[x.kind][0], résultat: x.result })),
    histoire: story?.a.id === id ? story.lines[1] : undefined,
    souvenirs: a
      ? g.journal?.entries
          .filter((x) => x.includes(' · ' + a.name + ' '))
          .slice(0, 2)
          .map(compact)
      : undefined,
    rappel: g.memories?.echoes
      .filter((e) => e.artist === id && e.day <= g.day)
      .map(words)
      .slice(0, 1),
  }
  return JSON.parse(
    JSON.stringify({ persona, facts, thread, message: compact(text) }, (_, v) =>
      typeof v === 'string' ? compact(v) : v,
    ),
  ) as { persona: typeof persona; facts: typeof facts; thread: typeof thread; message: string }
}
export function biographicalAnswer(g: Game, id: string, out: string) {
  const key = out
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
    .toLowerCase()
  const p = character(g, id)
  const past =
    /debut|commenc|enfance|grand[iy]|ton histoire|ton passe|souvenir|avant le label|avant la musique|parcours/.test(
      key,
    )
  const dream = /reve|ambition|ton but|ton objectif|envie de quoi|ce que tu veux|tu veux quoi/.test(key)
  if (!past && !dream) return
  const said = g.chat.history.filter((x) => x.id === id).slice(-8)
  const first = past ? p.origine : p.envie
  if (!said.some((x) => x.text.includes(first))) return first
  const next = past ? p.envie : p.origine
  if (!said.some((x) => x.text.includes(next))) return next
  return p.role === 'artiste signé'
    ? 'Je t’ai confié le début, maintenant j’aimerais savoir ce que tu entends dans ma musique.'
    : 'Je t’ai raconté mon parcours. Qu’est-ce que tu aimerais construire ensemble ?'
}
