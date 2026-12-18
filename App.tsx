import { ProjectPicker, ProjectCard, ProjectHistory } from './ProjectView'
import { deadlines, overnight, suggestTitle } from './guidance'
import { rank as projectRank } from './projects'
import { RequestOverview } from './RequestView'
import { threads } from './threads'
import { Inbox, Launcher } from './Inbox'
import { StudioLegacy } from './LegacyStories'
import { Platforms, Relations } from './Platforms'
import * as Dyn from './dynasty'
import { Legacy } from './SoulView'
import { Offers, Campaign } from './SoulView'
import { Recovery, protect, saveKey as key } from './recovery'
import { EmpireView } from './EmpireView'
import { dividend } from './empire'
import { Building2 } from 'lucide-react'
import { CoverStudio, HonorsView } from './HonorsView'
import * as H from './honors'
import { Market, Wish } from './SocialView'
import * as Social from './social'
import { Agenda, Charts, Mix, Tracklist, Accounts } from './IndustryView'
import * as I from './industry'
import { ListMusic } from 'lucide-react'
import { Clip, Guests } from './Backstage'
import { Offer, guests, ask } from './production'
import { Film } from 'lucide-react'
import { Hub, Community, TrophyRoom, unread } from './Career'
import * as W from './world'
import { MessagesSquare, Newspaper } from 'lucide-react'
import React, { useEffect, useRef, useState } from 'react'
import {
  LayoutGrid,
  Radio,
  MicVocal,
  AudioLines,
  Trophy,
  ShoppingBag,
  CalendarDays,
  Volume2,
  VolumeX,
  UsersRound,
  Wallet,
  Star,
  ChevronRight,
  ChevronLeft,
  ArrowRight,
  Plus,
  Play,
  Pause,
  Heart,
  X,
  Check,
  ChartNoAxesCombined,
  Search,
  Disc3,
  Zap,
  Target,
  Save,
  FolderOpen,
  Download,
  Upload,
  Trash2,
  ArrowUpRight,
  RotateCcw,
  Shuffle,
  LoaderCircle,
  RefreshCcw,
  Music2,
  Menu,
  Gamepad2,
  Headphones,
  FastForward,
  SlidersHorizontal,
  Ticket,
  Info,
  PenLine,
} from 'lucide-react'
import { Artist, artists, flag, markets, skillLabels, skills, hash } from './roster'
import { identify } from './music'
import { portraitIds } from './portraits'
import * as E from './engine'
import { Game, Track, fmt, money, short, active, goals, addLog, fans, streams, shows } from './engine'
import * as audio from './sound'
import { Beat, beatFor } from './sound'
import './game.css'
import './guidance.css'
import { TicketLink, LiveTour } from './LiveTour'
import { identity, signatures, stars } from './live'
import { edition } from './edition'
import { Sparkles, LockKeyhole, Music, Orbit } from 'lucide-react'

const pages = [
  ['Accueil', LayoutGrid],
  ['Explorer', Radio],
  ['Artistes', MicVocal],
  ['Studio', AudioLines],
  ['Tournées', Ticket],
  ['Live Tour', Orbit],
  ['Matériel', ShoppingBag],
  ['Missions', Target],
  ['Classement', Trophy],
  ['Statistiques', ChartNoAxesCombined],
  ['Défi rythme', Gamepad2],
  ['Messages', MessagesSquare],
  ['BeatFeed', Newspaper],
  ['BEAT 100', ListMusic],
  ['Calendrier', CalendarDays],
  ['Marché', UsersRound],
  ['Awards', Trophy],
  ['Empire', Building2],
  ['Plateformes', Disc3],
  ['Sauvegardes', Save],
] as const

const read = (k: string, back: any) => {
  try {
    return JSON.parse(localStorage.getItem(k) || 'null') ?? back
  } catch {
    return back
  }
}
const load = () => {
  try {
    return E.restore(read(key, null))
  } catch {
    return E.fresh()
  }
}
const genres = [...new Set(artists.map((a) => String(a.genre)))].sort()
const uid = (s: string) =>
  s
    .toLowerCase()
    .normalize('NFD')
    .replace(/[\u0300-\u036f]/g, '')
const revised = new Map(edition.map((id, i) => [id, i]))
const headliners = artists.slice(0, 12)
const collection = [
  ...headliners,
  ...artists
    .slice(12)
    .filter((t) => revised.has(t.id))
    .sort((a, b) => hash('lineup' + a.id) - hash('lineup' + b.id)),
]
const vault = artists.filter((t) => !revised.has(t.id) && t.portrait == null)
const tiles = new Map(portraitIds.map((id, i) => [id, i]))
const byName = new Map(artists.map((a) => [a.name, a]))
function artFor(id: string) {
  id = Dyn.face(id)
  const n = guests.get(id)?.portrait,
    hq = revised.get(id),
    old = tiles.get(id)
  if (n != null) return { src: '/art/headliners.webp', x: n % 4, y: Math.floor(n / 4), cols: 4, rows: 3 }
  if (hq != null)
    return {
      src: '/art/press-' + Math.floor(hq / 12) + '.webp',
      x: hq % 4,
      y: Math.floor(hq / 4) % 3,
      cols: 4,
      rows: 3,
    }
  if (old != null)
    return {
      src: '/art/faces-' + Math.floor(old / 24) + '.webp',
      x: old % 6,
      y: Math.floor(old / 6) % 4,
      cols: 6,
      rows: 4,
    }
}
function Portrait({ a }: { a: Artist }) {
  const canonical = guests.get(Dyn.face(a.id)) || byName.get(a.name) || a
  const [failed, set] = useState<string[]>([])
  const fail = (url: string) => set((current) => [...current, url])
  const hq = revised.get(canonical.id)
  if (hq !== undefined) {
    const src = '/art/press-' + Math.floor(hq / 12) + '.webp'
    if (!failed.includes(src))
      return (
        <div className="portrait atlas press">
          <img
            src={src}
            loading="lazy"
            decoding="async"
            draggable={false}
            alt=""
            style={{ left: -100 * (hq % 4) + '%', top: -100 * (Math.floor(hq / 4) % 3) + '%' }}
            onError={() => fail(src)}
          />
        </div>
      )
  }
  const index = tiles.get(canonical.id)
  if (index !== undefined) {
    const url = '/art/faces-' + Math.floor(index / 24) + '.webp'
    if (!failed.includes(url))
      return (
        <div className="portrait atlas">
          <img
            alt=""
            loading="lazy"
            decoding="async"
            draggable={false}
            src={url}
            style={{ left: -100 * (index % 6) + '%', top: -100 * (Math.floor(index / 6) % 4) + '%' }}
            onError={() => fail(url)}
          />
        </div>
      )
  }
  if (canonical.avatar?.startsWith('/artist-photos/') && !failed.includes(canonical.avatar))
    return (
      <img
        className="portrait"
        src={canonical.avatar}
        loading="lazy"
        onError={() => fail(canonical.avatar)}
        alt=""
      />
    )
  const n = canonical.portrait ?? hash(a.name) % 12
  return (
    <div
      className="portrait"
      style={{
        backgroundImage: 'url(/art/headliners.webp)',
        backgroundPosition: ((n % 4) * 100) / 3 + '% ' + Math.floor(n / 4) * 50 + '%',
      }}
    />
  )
}
function Specialty({ a, prospect = false }: { a: Artist; prospect?: boolean }) {
  const special = signatures[identity(a)]
  const locked = a.level < 2
  return (
    <div className="specialty" style={{ '--trait': special.color } as React.CSSProperties}>
      {locked ? <LockKeyhole /> : <Sparkles />}
      <div>
        <small>
          {locked ? 'Au niveau 2' : 'Spécialité active'} · <b>{special.name}</b>
        </small>
        <p>{special.desc}</p>
        {!prospect && locked && (
          <div className="traitLegend">
            {a.experience || 0} / 100 XP · Entraîne cet artiste ou publie un titre.
          </div>
        )}
      </div>
    </div>
  )
}
function Meter({ v, max = 100 }: { v: number; max?: number }) {
  return (
    <div className="meter">
      <div style={{ width: Math.min(100, (v / max) * 100) + '%' }} />
    </div>
  )
}
function Modal({ close, children }: { close: () => void; children: React.ReactNode }) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    const d = ref.current!
    d.showModal()
    return () => d.close()
  }, [])
  return (
    <dialog
      ref={ref}
      onCancel={close}
      onClick={(e) => {
        if (e.target === ref.current) close()
      }}
    >
      <div className="inner">
        <button aria-label="Fermer" className="round close" onClick={close}>
          <X />
        </button>
        {children}
      </div>
    </dialog>
  )
}
function Equalizer() {
  return (
    <span className="eq">
      {[0, 1, 2, 3, 4].map((i) => (
        <i style={{ animationDelay: -i * 0.18 + 's' }} key={i} />
      ))}
    </span>
  )
}
function Contract({ a, act, g, close, demo, guest }: any) {
  const [rate, setRate] = useState(a.requestedRoyalty),
    [duration, setDuration] = useState(30),
    [price, setPrice] = useState(E.demand(a, rate, 30))
  const target = E.demand(a, rate, duration)
  return (
    <>
      <div className="bio">
        <Portrait a={a} />
        <div>
          <small>
            {flag(a.country)} {a.country} · {a.age} ans
          </small>
          <h2>{a.name}</h2>
          <p>{a.bio}</p>
        </div>
      </div>
      {demo}
      <div className="stats">
        {[
          ['Potentiel', a.potential + '/100'],
          ['Charisme', a.charisma + '/100'],
          ['Fans', fmt(a.fans)],
        ].map(([k, v]) => (
          <div key={k}>
            <small>{k}</small>
            <b>{v}</b>
          </div>
        ))}
      </div>
      <Specialty a={a} prospect />
      <p>Personnalité · {W.trait(a)}</p>
      {guest && (
        <button className="bookingFeat" onClick={guest}>
          <MicVocal />
          Proposer un feat
          <ArrowRight />
        </button>
      )}
      <h3>Négocier le contrat</h3>
      <div className="row">
        <span>Durée</span>
        <div className="switch">
          {[30, 60].map((n) => (
            <button key={n} aria-pressed={duration === n} onClick={() => setDuration(n)}>
              {n} jours
            </button>
          ))}
        </div>
      </div>
      <label className="slider">
        Royalties de l’artiste <b>{rate} %</b>
        <input type="range" min="5" max="35" value={rate} onChange={(e) => setRate(+e.target.value)} />
      </label>
      <label className="slider">
        Prime à la signature <b>{money(price)}</b>
        <input
          type="range"
          min="500"
          step="500"
          max={Math.max(150000, target, price)}
          value={price}
          onChange={(e) => setPrice(+e.target.value)}
        />
      </label>
      <p className="advice">
        {target > price
          ? 'Il manque ' +
            money(target - price) +
            ' pour convaincre ' +
            a.name +
            '. Augmente la prime ou les royalties.'
          : 'Offre acceptée. Plus de royalties réduisent la prime demandée et tes futurs revenus.'}{' '}
        {price <= g.cash && (
          <>
            Après signature · {money(g.cash - price)}.{' '}
            {g.cash - price < E.cost(g, false, 0) && 'Il ne restera pas assez pour un single.'}{' '}
          </>
        )}
        {price !== target && (
          <button className="link" onClick={() => setPrice(target)}>
            Ajuster à {money(target)}
          </button>
        )}
      </p>
      <button
        className="primary full"
        disabled={price < target || g.cash < price}
        onClick={() => {
          if (act((s: Game) => E.sign(s, a, rate, duration, price))) close()
        }}
      >
        {g.cash < price ? 'Budget insuffisant' : 'Signer pour ' + money(price)}
        <PenLine />
      </button>
    </>
  )
}
function Rhythm({
  finish,
  played,
  running,
  sound,
}: {
  finish: (n: number) => void
  played: boolean
  running: (v: boolean) => void
  sound: boolean
}) {
  const [hits, H] = useState<number[]>([]),
    [live, L] = useState(false)
  const start = useRef(0),
    frame = useRef(0),
    cursor = useRef<HTMLDivElement>(null),
    scores = useRef<number[]>([])
  useEffect(
    () => () => {
      cancelAnimationFrame(frame.current)
      running(false)
      audio.stop()
    },
    [],
  )
  function begin() {
    start.current = performance.now()
    scores.current = []
    L(true)
    H([])
    running(true)
    if (sound)
      try {
        audio.metronome()
      } catch {}
    function tick(now: number) {
      const elapsed = Math.max(0, now - start.current),
        i = Math.floor(elapsed / 1100)
      if (cursor.current) cursor.current.style.left = (elapsed % 1100) / 11 + '%'
      if (i > scores.current.length) {
        scores.current.push(0)
        H([...scores.current])
      }
      if (i >= 8) {
        L(false)
        running(false)
        finish(E.sum(scores.current))
        return
      }
      frame.current = requestAnimationFrame(tick)
    }
    frame.current = requestAnimationFrame(tick)
  }
  function tap() {
    const t = performance.now() - start.current
    if (Math.floor(t / 1100) !== scores.current.length || t >= 8800) return
    scores.current.push(Math.max(0, 100 - Math.round(Math.abs((t % 1100) - 550) / 2.4)))
    H([...scores.current])
  }
  return (
    <div className="panel rhythm">
      <Headphones />
      <h2>Dans le tempo</h2>
      <p>
        Appuie quand le curseur passe au centre. Huit passages à jouer, avec un seul essai par passage. La
        première partie du jour rapporte jusqu’à 8 000 € et 20 % de portée sur ta prochaine sortie.
      </p>
      <div className="lane">
        <div ref={cursor} />
      </div>
      <div className="taps">
        {Array.from({ length: 8 }, (_, i) => (
          <span key={i}>{hits[i] ?? '·'}</span>
        ))}
      </div>
      <button className="primary" onClick={live ? tap : begin}>
        {live ? 'Taper !' : played ? 'Entraînement libre' : 'Lancer le défi'}
      </button>
      <h3>{E.sum(hits)} / 800</h3>
    </div>
  )
}
function App({ recoveryNotice = '', recovered }: { recoveryNotice?: string; recovered?: Game }) {
  const [morning, setMorning] = useState<ReturnType<typeof overnight>>()
  const [receipt, setReceipt] = useState('')
  const [remind, remindMe] = useState(true)
  const [thread, openThread] = useState('')
  const [partner, Partner] = useState(0),
    [libraryLimit, LimitLibrary] = useState(16)
  const [g, G] = useState<Game>(() => recovered ?? load()),
    current = useRef(g)
  const [page, P] = useState('Accueil'),
    [menu, M] = useState(false),
    [modal, D] = useState(''),
    [selected, S] = useState(''),
    [offer, O] = useState<Artist | null>(null)
  const [msg, T] = useState(''),
    [error, Err] = useState(recoveryNotice),
    [sound, U] = useState(() => read('bh.sound', true)),
    timer = useRef(0)
  const [slots, Slots] = useState<any[]>(() => read('bh.slots', [])),
    [legacy] = useState<any[]>(() => read('musicGameSaves', []))
  const [needle, Q] = useState(''),
    [market, C] = useState(''),
    [genre, J] = useState(''),
    [liked, L] = useState(false),
    [sort, Sort] = useState('Sélection'),
    [limit, Limit] = useState(12),
    [offset, F] = useState(0)
  const [title, Title] = useState(''),
    [feat, changeFeat] = useState(''),
    [invite, offerGuest] = useState<Offer>(),
    [starter, setStarter] = useState<Offer>(),
    [clipId, chooseClip] = useState(''),
    [format, Format] = useState(''),
    [album, Album] = useState(false),
    [promo, Promo] = useState(0),
    [pattern, B] = useState<Beat | null>(null)
  const [cover, Cover] = useState(0),
    [mode, Mode] = useState(0)
  const [ticket, TicketPrice] = useState(100),
    [sides, Sides] = useState<I.Song[]>([])
  const [venue, V] = useState(0),
    [route, R] = useState<string[]>([]),
    [playing, A] = useState<{
      id: string
      name: string
      a: Artist
      beat: Beat
      pending: boolean
      demo: boolean
    } | null>(null)
  const demos = useRef(new Map<string, Beat>())
  const [last, Last] = useState<Track | null>(null),
    [newName, N] = useState('')
  function Feat(id: string) {
    changeFeat(id)
    offerGuest(undefined)
  }
  function openClip(id: string) {
    stop()
    chooseClip(id)
    D('clip')
  }
  const video = g.tracks.find((t) => t.id === clipId)
  const available = g.team.filter((a) => active(g, a))
  const a = g.team.find((t) => t.id === selected) || available[0] || g.team[0]
  const beat =
    pattern ||
    (a ? demos.current.get(a.id) || beatFor(a.name, a.genre, a.bio, a.country) : beatFor('intro', 'Pop'))
  const [extended, setExtended] = useState(false)
  const [special, filterSpecial] = useState('')
  const signedNames = new Set(g.team.map((a) => a.name))
  const reserved = new Set(W.rivals.flatMap((_, i) => I.roster(g, i).map((a) => a.id)))
  const listed = collection.filter((t) => !signedNames.has(t.name))
  const free = [
    ...listed,
    ...vault.filter((t) => (extended || g.likes.includes(t.id)) && !signedNames.has(t.name)),
  ]
  const options = free.filter(
    (t) =>
      (!market || t.country === market) &&
      (!special || signatures[identity(t)].name === special) &&
      (!genre || genre === t.genre) &&
      (!liked || g.likes.includes(t.id)) &&
      (!needle || uid(t.name + ' ' + t.bio + ' ' + t.genre + ' ' + t.country).includes(uid(needle))),
  )
  if (sort === 'Potentiel') options.sort((a, b) => b.potential - a.potential)
  if (sort === 'Prime') options.sort((a, b) => a.requestedAdvance - b.requestedAdvance)
  const pool = listed.length ? listed : free
  const picks = Array.from(
    { length: Math.min(pool.length, 4) },
    (_, i) => pool[(i + offset + 4 * (g.day - 1)) % pool.length],
  )
  const ranking = E.rankings(g)
  const ready = (i: number) => goals[i][2](g) >= goals[i][1]
  const openGoals = goals.map((_, i) => i).filter((i) => !g.goals.includes('m' + i))
  const mission = openGoals.find((i) => !ready(i)) ?? -1
  const [category, showCategory] = useState('Toutes')
  const trackArtist = (t: Track) => g.team.find((x) => x.id === t.artist)
  const saved = useRef<HTMLInputElement>(null)
  const status = (text: string, ok = true) => {
    T(text)
    clearTimeout(timer.current)
    timer.current = window.setTimeout(() => T(''), 3300)
    if (sound)
      try {
        audio.chime(ok)
      } catch {}
  }
  function commit(next: Game, replacing = false) {
    const prev = current.current
    if (replacing || prev.day !== next.day)
      void protect(prev, replacing ? 'Avant remplacement' : 'Fin de journée').catch(() => {})

    current.current = next
    G(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      localStorage.removeItem('bh.backupPending')
      Err('')
    } catch {
      void protect(next, 'Dernier secours')
        .then(() => {
          if (current.current === next) localStorage.setItem('bh.backupPending', '1')
        })
        .catch(() => {})
      Err('Stockage local indisponible. Exporte ta carrière dans Sauvegardes.')
    }
  }
  function act(fn: (s: Game) => string) {
    const next = structuredClone(current.current)
    try {
      let text = fn(next)
      const unlocked = next.team.find(
        (a) => a.level >= 2 && current.current.team.some((t) => t.id === a.id && t.level < 2),
      )
      if (unlocked) text += ' · Atout débloqué · ' + signatures[identity(unlocked)].name
      H.unlock(next)
      dividend(current.current, next)
      if (next.day !== current.current.day) {
        const delta = next.cash - current.current.cash
        next.history[next.history.length - 1] = next.cash
        text =
          'Jour ' +
          next.day +
          ' · Solde du jour ' +
          (delta >= 0 ? '+' : '') +
          money(delta) +
          ' · Énergie restaurée'
      }
      I.ledger(current.current, next, text)
      const award = W.celebrate(current.current, next)
      addLog(next, text)
      if (award) {
        addLog(next, award)
        text = award
      }
      if (invite && next.team.some((t) => t.id === invite.id)) Feat('')
      if (next.day !== current.current.day || next.team.length > current.current.team.length) {
        const before = threads(current.current)
        const incoming = threads(next).find(
          (t) => t.unread && !before.some((b) => b.id === t.id && b.key === t.key),
        )
        if (incoming) text += ' · Nouveau message de ' + incoming.name
      }
      if (next.day !== current.current.day) setMorning(overnight(current.current, next))
      commit(next)
      status(text)
      return true
    } catch (e) {
      status((e as Error).message, false)
      return false
    }
  }
  function stop() {
    audio.stop()
    A(null)
    document.documentElement.style.removeProperty('--step')
    document.querySelectorAll('.lit').forEach((el) => el.classList.remove('lit'))
  }
  useEffect(() => {
    const hidden = () => {
      if (document.hidden) stop()
    }
    document.addEventListener('visibilitychange', hidden)
    return () => {
      audio.stop()
      document.removeEventListener('visibilitychange', hidden)
    }
  }, [])
  function listen(artist: Artist, track?: Track, studio = false, shuffle = false, queue: Track[] = []) {
    const id = studio ? 'studio' : track?.id || artist.id
    if (!shuffle && playing?.id === id) return stop()
    stop()
    const demo = !studio && !track
    const b = studio
      ? beat
      : track
        ? { ...track.beat, style: track.beat.style ?? identify(artist.genre, artist.bio, artist.country) }
        : audio.demoFor(artist)
    if (demo) demos.current.set(artist.id, b)
    if (msg.startsWith('Lecture interrompue')) T('')
    const name = studio ? 'Session studio' : track?.name || b.style || artist.genre
    A({ a: artist, beat: b, id, name, pending: true, demo })
    const fail = () => {
      stop()
      T('Lecture interrompue. Appuie à nouveau sur Écouter pour relancer le son.')
      clearTimeout(timer.current)
      timer.current = window.setTimeout(() => T(''), 5200)
    }
    try {
      audio.play(b, studio ? 'studio' : demo ? 'demo' : 'track', {
        ready: () => A((item) => (item && item.id === id ? { ...item, pending: false } : item)),
        end: () => {
          stop()
          const t = queue[0]
          if (t && trackArtist(t)) listen(trackArtist(t), t, false, true, queue.slice(1))
        },
        fail,
        step: (n, progress) => {
          document.documentElement.style.setProperty('--step', progress * 100 + '%')
          if (studio) {
            document.querySelectorAll('.lit').forEach((el) => el.classList.remove('lit'))
            document.querySelectorAll('[data-tick="' + n + '"]').forEach((el) => el.classList.add('lit'))
          }
        },
      })
    } catch {
      fail()
    }
  }
  function preview(artist: Artist) {
    const live = playing?.id === artist.id ? playing : null
    return (
      <div className="demo-row">
        <button className="demo-toggle" onClick={() => listen(artist)}>
          {live ? (
            live.pending ? (
              <LoaderCircle className="waiting" />
            ) : (
              <Pause fill="currentColor" />
            )
          ) : (
            <Play fill="currentColor" />
          )}
          {live ? (live.pending ? 'Préparation…' : 'Arrêter') : 'Écouter la démo'}
        </button>
        <span>
          {live
            ? live.beat.style + ' · ' + live.beat.bpm + ' BPM'
            : identify(artist.genre, artist.bio, artist.country)}
        </span>
        <button
          className="round"
          aria-label="Nouvel extrait"
          title="Nouvel extrait"
          onClick={() => listen(artist, undefined, false, true)}
        >
          <Shuffle />
        </button>
      </div>
    )
  }
  function setBeat(b: Beat) {
    B(b)
    if (playing?.id === 'studio') {
      audio.updateBeat(b)
      A({ ...playing, beat: b })
    }
  }
  function select(id: string) {
    S(id)
    Album(false)
    Sides([])
    B(null)
    Feat('')
    if (playing?.id === 'studio') stop()
  }
  function go(name: string, id?: string) {
    if (name === 'Messages') openThread(id || '')
    else if (id && id !== selected) select(id)
    else if (!id && ['Studio', 'Tournées'].includes(name) && a && !active(g, a) && available[0])
      select(available[0].id)
    if (name !== 'Studio' && playing?.id === 'studio') stop()
    if (name === 'Défi rythme' || name === 'Live Tour') stop()
    if (name !== page) T('')
    P(name)
    M(false)
    D('')
    O(null)
    window.scrollTo(0, 0)
  }
  function explore() {
    C('')
    J('')
    Q('')
    L(false)
    Limit(12)
    Sort('Sélection')
    filterSpecial('')
    setExtended(false)
    go('Explorer')
  }
  function sheet(t: Artist) {
    O(t)
    D('offer')
  }
  function like(id: string) {
    const s = current.current
    commit({ ...s, likes: s.likes.includes(id) ? s.likes.filter((x) => x !== id) : [...s.likes, id] })
  }
  function claim(i: number) {
    act((s) => E.collectMissions(s, [i]))
  }
  function loadSave(data: any) {
    try {
      const next = E.restore(data)
      if (
        !confirm(
          'Remplacer la carrière active par « ' + next.label + ' » ? Pense à exporter la partie en cours.',
        )
      )
        return
      stop()
      select('')
      Title('')
      Promo(0)
      Album(false)
      F(0)
      R([])
      LimitLibrary(16)
      Partner(0)
      TicketPrice(100)
      Cover(0)
      Last(null)
      setStarter(undefined)
      setMorning(undefined)
      remindMe(true)
      commit(next, true)
      go('Accueil')
      status('Carrière chargée.')
    } catch {
      status('Partie illisible ou incompatible.', false)
    }
  }
  function updateSlots(next: any[]) {
    try {
      localStorage.setItem('bh.slots', JSON.stringify(next))
      Slots(next)
      status('Sauvegardes à jour.')
    } catch {
      status('Espace insuffisant. Exporte un fichier.', false)
    }
  }
  function download() {
    const link = document.createElement('a')
    link.download = 'Beat-Hunter-J' + g.day + '.json'
    link.href = URL.createObjectURL(new Blob([JSON.stringify(g)], { type: 'application/json' }))
    link.click()
    setTimeout(() => URL.revokeObjectURL(link.href), 3000)
  }
  function card(t: Artist, member = false) {
    const transfer = reserved.has(t.id) && !member
    const open = () => {
      if (transfer) {
        Partner(W.rivals.findIndex((_, i) => I.roster(g, i).some((a) => a.id === t.id)))
        go('Marché')
      } else if (member) go('Artistes', t.id)
      else sheet(t)
    }
    return (
      <article className="talent" key={t.id}>
        <div className="photo">
          <button className="photoLink" aria-label={'Voir ' + t.name} onClick={open}>
            <Portrait a={t} />
          </button>
          <div className="rating">
            <Star size={13} fill="currentColor" />
            {t.potential}
          </div>
          {!member && (
            <button
              className="heart"
              aria-label={'Favori ' + t.name}
              aria-pressed={g.likes.includes(t.id)}
              onClick={() => like(t.id)}
            >
              <Heart size={17} fill={g.likes.includes(t.id) ? 'currentColor' : 'none'} />
            </button>
          )}
          <button
            className="listen"
            aria-label={(playing?.id === t.id ? 'Arrêter ' : 'Écouter ') + t.name}
            onClick={() => listen(t)}
          >
            {playing?.id === t.id ? (
              playing.pending ? (
                <LoaderCircle className="waiting" />
              ) : (
                <Equalizer />
              )
            ) : (
              <Play fill="currentColor" />
            )}
          </button>
          <div className="photo-name">
            <h3>{t.name}</h3>
            <span>
              {flag(t.country)} {t.country} <i /> <span className="style-name">{t.genre}</span>
            </span>
          </div>
        </div>
        <button className="card-bottom" onClick={open}>
          <span>
            {member ? 'Énergie' : 'Prime demandée'}
            <b>{member ? t.energy + ' %' : money(t.requestedAdvance)}</b>
          </span>
          <span>
            {member ? 'Gérer' : transfer ? 'Transfert' : 'Négocier'}
            <ArrowUpRight />
          </span>
        </button>
      </article>
    )
  }
  const [expanded, expand] = useState<boolean>(() => read('bh.fullMenu', !!g.tracks.length))
  const essentials = [
    'Accueil',
    'Explorer',
    'Artistes',
    'Studio',
    'Tournées',
    'Messages',
    'Missions',
    'Sauvegardes',
  ]
  const navGroups = [
    ['Mon label', essentials],
    ['Musique et scène', ['Live Tour', 'Défi rythme', 'Plateformes', 'BeatFeed', 'BEAT 100']],
    ['Gestion', ['Calendrier', 'Matériel', 'Marché', 'Empire', 'Statistiques', 'Classement', 'Awards']],
  ] as const
  const tabs = (
    <nav>
      {navGroups.map(([group, items], i) => (
        <React.Fragment key={group}>
          {i === 1 && (
            <button
              className="navMore"
              aria-expanded={expanded}
              onClick={() => {
                expand(!expanded)
                try {
                  localStorage.setItem('bh.fullMenu', JSON.stringify(!expanded))
                } catch {}
              }}
            >
              <SlidersHorizontal />
              {expanded ? 'Menu simplifié' : 'Tout afficher'}
              <ChevronRight />
            </button>
          )}
          {(i === 0 || expanded || items.some((x) => x === page)) && (
            <>
              <small>{group}</small>
              {items.map((name) => {
                if (i !== 0 && !expanded && name !== page) return null
                const Icon = pages.find(([title]) => title === name)![1]
                return (
                  <button
                    key={name}
                    aria-current={page === name ? 'page' : undefined}
                    onClick={() => (name === 'Explorer' ? explore() : go(name))}
                  >
                    <Icon />
                    {name}
                    {name === 'Live Tour' && <small className="liveBadge">{stars(g)}/24</small>}
                    {name === 'Messages' && unread(g) > 0 && <i />}
                    {name === 'Missions' && openGoals.some(ready) && <i />}
                  </button>
                )
              })}
            </>
          )}
        </React.Fragment>
      ))}
    </nav>
  )
  const rankings = (
    <section className="panel">
      <div className="row">
        <h3>Top labels</h3>
        <Trophy />
      </div>
      {ranking.map((r, i) => (
        <div className={'rank ' + (r.mine ? 'mine' : '')} key={r.name + i}>
          <b>0{i + 1}</b>
          <strong>
            {r.name}
            {r.mine ? ' · Toi' : ''}
          </strong>
          <span>{fmt(r.score)} fans</span>
        </div>
      ))}
    </section>
  )
  const log = (
    <section className="panel">
      <div className="row">
        <h3>Journal du label</h3>
        <Radio />
      </div>
      {g.log.length ? (
        g.log.slice(0, page === 'Accueil' ? 6 : 40).map((text, i) => (
          <p className="log" key={i}>
            {text}
          </p>
        ))
      ) : (
        <p className="advice">
          Ton label vient d’ouvrir. Écoute les démos, puis négocie une première signature.
        </p>
      )}
    </section>
  )
  const activeSelect = available.length > 0 && (
    <select aria-label="Artiste actif" value={a?.id} onChange={(e) => select(e.target.value)}>
      {g.team.map((t) => (
        <option key={t.id} value={t.id}>
          {t.name} · {active(g, t) ? t.energy + ' % énergie' : 'Contrat terminé'}
        </option>
      ))}
    </select>
  )
  const empty = (
    <section className="panel blank">
      <MicVocal />
      <h2>{g.team.length ? 'Contrat terminé' : 'À toi de jouer'}</h2>
      <p>
        {g.team.length
          ? 'Choisis un artiste sous contrat ou renouvelle son engagement.'
          : 'Signe ton premier talent pour accéder à cette partie du label.'}
      </p>
      <button className="primary" onClick={() => (g.team.length ? go('Artistes') : explore())}>
        {g.team.length ? 'Mes artistes' : 'Explorer les talents'} <ArrowRight />
      </button>
    </section>
  )
  const releaseTracks =
    modal === 'release' && last?.release
      ? g.tracks.filter((t) => t.release === last.release)
      : last
        ? [last]
        : []
  const tracks = ['Studio', 'Artistes', 'Statistiques'].includes(page) && (
    <section className="panel">
      <div className="row">
        <h3>Catalogue</h3>
        <small>{g.tracks.length} titres</small>
      </div>
      {!g.tracks.length && <p>Les titres publiés seront disponibles ici.</p>}
      {g.tracks.slice(0, libraryLimit).map((t) => {
        const artist = trackArtist(t)
        return (
          artist && (
            <div key={t.id} className="recordRow">
              <div className="track">
                <button className="round" aria-label={'Écouter ' + t.name} onClick={() => listen(artist, t)}>
                  {playing?.id === t.id ? <Pause /> : <Play />}
                </button>
                <div>
                  <b>{t.name}</b>
                  <p>
                    {artist.name}
                    {t.feat
                      ? ' feat. ' + (g.team.find((z) => z.id === t.feat) ?? guests.get(t.feat))?.name
                      : ''}{' '}
                    ·{' '}
                    {t.release
                      ? (t.format || 'Album') + ' · Piste ' + t.position
                      : t.album
                        ? 'Album'
                        : 'Single'}
                  </p>
                </div>
                <div>
                  <b>{short(t.streams)} écoutes</b>
                  <p>
                    {money(t.income)} {W.medal(t.streams) > 0 && ' · ' + W.discs[W.medal(t.streams) - 1]}
                  </p>
                </div>
              </div>
              <div className="clipLine">
                {t.invite && (
                  <small>
                    Invité · {money(t.invite.fee)} + {t.invite.royalty} %
                  </small>
                )}
                <button className="link" onClick={() => openClip(t.id)}>
                  <Film />
                  {t.clip ? 'Clip · ' + short(t.clip.views) + ' vues' : 'Créer un clip'}
                </button>
              </div>
            </div>
          )
        )
      })}
      {g.tracks.length > libraryLimit && (
        <button className="secondary full" onClick={() => LimitLibrary(libraryLimit + 16)}>
          Voir plus de titres
        </button>
      )}
    </section>
  )

  const scouting = (
    <>
      <div className="section-title">
        <h2>Talents du jour</h2>
        <div className="controls">
          <button
            aria-label="Précédents"
            className="round"
            onClick={() => F((offset + pool.length - 4 + pool.length * 4) % pool.length)}
          >
            <ChevronLeft />
          </button>
          <button aria-label="Suivants" className="round" onClick={() => F((offset + 4) % pool.length)}>
            <ChevronRight />
          </button>
          <button className="link" onClick={explore}>
            Tout voir <ArrowRight />
          </button>
        </div>
      </div>
      <div className="cards picks" key={offset + 'day' + g.day}>
        {picks.map((t) => card(t))}
      </div>
    </>
  )
  const rank = ranking.findIndex((r) => r.mine) + 1
  const cost = E.cost(g, album, promo, album ? format : '') + (invite?.fee || 0)
  const dates = a ? route.map((city) => E.quote(g, a, venue, city, ticket)) : []
  const routeCost = E.sum(dates.map((q) => q.fee)),
    gross = E.sum(dates.map((q) => q.income))
  const deal = E.opportunity(g)
  const [tapping, tappingNow] = useState(false)
  const due = deadlines(g)
  const advance = () => {
    if (remind && due.length) return D('deadlines')
    endDay()
  }
  function endDay() {
    D('')
    if (act(E.next)) {
      const state = current.current
      if (state.team.find((t) => t.id === feat && t.until < state.day)) Feat('')
      if (state.day % 30 === 1) go('Awards')
      else if (E.opportunity(state)) D('deal')
    }
  }
  const day = (
    <button
      className="next"
      disabled={tapping}
      aria-label="Jour suivant"
      title="Jour suivant"
      onClick={advance}
    >
      <FastForward fill="currentColor" />
      <span>Jour suivant</span>
      {due.length > 0 && <i aria-label={'Échéances du jour · ' + due.length}>{due.length}</i>}
    </button>
  )
  const starting = !g.team.length
  const onTour = shows(g) < 2 && shows(g) + g.bookings.length >= 2
  const focus = available.find((t) => t.energy >= 30 && !(g.dynasty?.breaks?.[t.id] >= g.day)) || available[0]
  const practice = !g.tracks.length
  const milestones = [!starting, !practice, shows(g) >= 2]
  const primaryGoal = starting ? 0 : practice ? 1 : shows(g) < 2 ? 2 : mission
  const playingIntro = primaryGoal >= 0 && primaryGoal < 3 && !milestones[primaryGoal]
  const rewards = openGoals.filter(ready)
  const heroMission = playingIntro ? primaryGoal : mission
  const heroGoal = goals[heroMission]
  const expired = !!g.team.length && !available.length
  const heroText = [
    ['Signe ta', 'première pépite'],
    ['Lance ton', 'premier titre'],
    ['Monte sur', 'scène'],
    ['Fédère', 'tes fans'],
    ['Crée un', 'duo inédit'],
    ['Vise le', 'million'],
    ['Pars en', 'tournée'],
    ['Bâtis ton', 'empire'],
    ['Domine les', 'charts'],
  ][heroMission] || ['Label', 'légendaire']
  const headline = expired
    ? ['Retrouve', 'un talent']
    : playingIntro && onTour && primaryGoal === 2
      ? ['Dates', 'réservées']
      : heroText
  function goNext() {
    if (expired) return go('Artistes')
    if (!heroGoal) return go('Classement')
    if (playingIntro && onTour && primaryGoal === 2) return advance()
    if (heroGoal[4] === 'Explorer') return explore()
    go(heroGoal[4], ['Studio', 'Tournées', 'Artistes'].includes(heroGoal[4]) ? focus?.id : undefined)
  }
  const mainAction = expired
    ? 'Voir les contrats'
    : !heroGoal
      ? 'Voir le classement'
      : playingIntro && onTour && primaryGoal === 2
        ? 'Jour suivant'
        : [
            'Explorer les talents',
            'Entrer en studio',
            'Planifier une tournée',
            'Gérer mes artistes',
            'Créer un duo',
            'Produire un titre',
            'Réserver des dates',
            'Entrer en studio',
            'Voir le classement',
          ][heroMission] || heroGoal[4]
  const showPicker = () => D('project')
  const projectProps = { g, go, act, show: showPicker }
  const guidance = playingIntro && !expired && (
    <div className="intro" aria-label="Premiers pas">
      <div className="steps">
        {['Signer', 'Publier', '2 concerts'].map((name, i) => (
          <button
            key={name}
            aria-current={primaryGoal === i ? 'step' : undefined}
            className={milestones[i] ? 'done' : ''}
            onClick={() => (i === 0 ? explore() : go(i === 1 ? 'Studio' : 'Tournées', focus?.id))}
          >
            <span>{milestones[i] ? <Check /> : i + 1}</span>
            {name}
          </button>
        ))}
      </div>
      <p>
        {starting
          ? 'Écoute une démo, puis touche le portrait pour négocier. La prime est payée une seule fois.'
          : practice
            ? 'Ta première boucle est prête. Donne un nom au single, écoute-le et publie quand tu veux.'
            : onTour
              ? 'Avance les jours pour jouer tes dates. Les concerts sont automatiques.'
              : shows(g) + g.bookings.length === 1
                ? 'Il manque une date. Choisis une autre ville puis avance les jours pour jouer les concerts.'
                : 'Choisis un club et deux villes différentes. La première date aura lieu au plus tôt demain.'}
      </p>
    </div>
  )
  const projectBar = <ProjectCard {...projectProps} />
  const breakUntil = g.dynasty?.breaks?.[a?.id] || 0
  const effort = album ? (format === 'Album' ? 60 : 45) : 30
  const nextBooking =
    a && Math.max(g.day, ...g.bookings.filter((b) => b.artist === a.id).map((b) => b.day)) + 1
  const overrun = !!a && nextBooking + route.length - 1 > a.until
  const bookedFestival = g.empire?.festival
  const overlap =
    !!a &&
    bookedFestival?.ids.includes(a.id) &&
    bookedFestival.date >= nextBooking &&
    bookedFestival.date < nextBooking + route.length
  const studioBlock =
    breakUntil >= g.day
      ? 'Repos jusqu’au J' + breakUntil + ' inclus'
      : g.cash < cost
        ? 'Budget insuffisant'
        : a?.energy < effort
          ? 'Énergie insuffisante'
          : feat && g.dynasty?.breaks?.[feat] >= g.day
            ? 'Invité au repos'
            : feat && !invite && !available.some((t) => t.id === feat && t.energy >= 20)
              ? 'Invité indisponible'
              : !beat.rows.some((row) => row.some(Boolean))
                ? 'Ajoute une note'
                : ''
  const blocked = !a || !!studioBlock
  function publishTrack() {
    if (blocked || !title.trim()) return
    const before = g.cash,
      audience = fans(g)
    if (
      act((s) => {
        const result = E.publish(s, a.id, title, beat, album, promo, feat, invite, sides, album ? format : '')
        H.get(s).covers[s.tracks[0].id] = cover
        return result
      })
    ) {
      const net = current.current.cash - before
      setReceipt(
        'Coût ' +
          money(cost) +
          ' · Solde ' +
          (net >= 0 ? '+' : '') +
          money(net) +
          ' · +' +
          fmt(fans(current.current) - audience) +
          ' fans du label',
      )
      stop()
      Last(current.current.tracks[0])
      D('release')
      Album(false)
      Sides([])
      Title('')
      Feat('')
      Promo(0)
    }
  }
  return (
    <div className={'app ' + (playing ? 'has-player' : '')}>
      {menu && <button className="shade" aria-label="Fermer le menu" onClick={() => M(false)} />}
      <aside className={menu ? 'visible' : ''}>
        <button className="wordmark" onClick={() => go('Accueil')}>
          <img src="/beat.svg" alt="" />
          BEAT<span>HUNTER</span>
        </button>
        {tabs}
        <div className="side-foot">
          <button
            className="label"
            onClick={() => {
              N(g.label)
              D('label')
            }}
          >
            <span className="monogram">{g.label.slice(0, 2).toUpperCase()}</span>
            <div>
              <b>{g.label}</b>
              <p>Label n° {rank}</p>
            </div>
            <PenLine size={16} />
          </button>
          <div className="credit">Créé par Roseval Design</div>
        </div>
      </aside>
      <div className="main">
        <header>
          <div className="top">
            <button className="round menu" aria-label="Menu" onClick={() => M(!menu)}>
              <Menu />
            </button>
            <button
              className="head-name"
              onClick={() => {
                N(g.label)
                D('label')
              }}
            >
              {g.label}
              <PenLine size={15} />
            </button>
            <div className="counters">
              {[
                [Wallet, 'Budget', money(g.cash)],
                [UsersRound, 'Fans', short(fans(g))],
                [Star, 'Réputation', fmt(g.rep)],
              ].map(([Icon, k, v]: any) => (
                <button key={k} title={k} onClick={() => go('Statistiques')}>
                  <Icon />
                  <div>
                    <small>{k}</small>
                    <b>{v}</b>
                    {k === 'Budget' && <b className="compact">{short(g.cash)} €</b>}
                  </div>
                </button>
              ))}
            </div>
            <button
              className="round mute"
              aria-label="Effets sonores"
              title="Effets sonores"
              aria-pressed={sound}
              onClick={() => {
                U(!sound)
                try {
                  localStorage.setItem('bh.sound', JSON.stringify(!sound))
                } catch {}
                if (!sound)
                  try {
                    audio.chime()
                  } catch {}
                else if (tapping) audio.stop()
              }}
            >
              {sound ? <Volume2 /> : <VolumeX />}
            </button>
            <button className="round" aria-label="Comment jouer" onClick={() => D('help')}>
              <Info />
            </button>
          </div>
        </header>
        <main>
          {error && <p role="alert">{error}</p>}
          <div className="pagetop">
            <h1>{page === 'Accueil' ? 'Tableau de bord' : page}</h1>
            <div className="day">
              <CalendarDays />
              Jour {String(g.day).padStart(2, '0')}
              {day}
            </div>
          </div>
          <div className="view" key={page}>
            {page === 'Plateformes' && (
              <Platforms
                g={g}
                act={act}
                go={go}
                portrait={(a) => <Portrait a={a} />}
                clip={openClip}
                playing={playing?.id}
                play={(t, q) => listen(trackArtist(t), t, false, q.length > 0, q)}
              />
            )}
            {page === 'Marché' && <Offers g={g} act={act} go={go} />}
            {page === 'Empire' && <EmpireView g={g} act={act} go={go} />}
            {page === 'Awards' && <HonorsView g={g} go={go} act={act} />}
            {page === 'Awards' && <StudioLegacy g={g} act={act} go={go} />}
            {page === 'Awards' && <Legacy g={g} act={act} go={go} />}
            {page === 'Marché' && (
              <Market initial={partner} g={g} act={act} go={go} portrait={(a) => <Portrait a={a} />} />
            )}
            {page === 'BEAT 100' && (
              <Charts
                g={g}
                go={go}
                listen={(t) => {
                  const artist = trackArtist(t)
                  if (artist) listen(artist, t)
                }}
              />
            )}
            {page === 'Calendrier' && <Agenda g={g} go={go} />}
            {page === 'Accueil' && (
              <>
                <section className="hero">
                  <div className="hero-light" />
                  <div className="hero-body">
                    <button className="mission-tag" onClick={() => go('Missions')}>
                      <Target />{' '}
                      {expired
                        ? 'Contrats terminés'
                        : playingIntro
                          ? 'Premiers pas · ' + (primaryGoal + 1) + '/3'
                          : heroGoal
                            ? 'Mission ' + String(heroMission + 1).padStart(2, '0') + ' / ' + goals.length
                            : 'Carrière accomplie'}
                    </button>
                    {heroMission < 9 || expired ? (
                      <h2>
                        {headline[0]}
                        <br />
                        <em>{headline[1]}</em>
                      </h2>
                    ) : (
                      <h2 className="later">
                        {heroGoal[0].split(' · ')[0]}
                        <br />
                        <em>
                          {short(heroGoal[2](g))} / {short(heroGoal[1])}
                        </em>
                      </h2>
                    )}
                    <button className="primary" onClick={goNext}>
                      {mainAction}
                      <ArrowRight />
                    </button>
                  </div>
                  <div className="hero-genre">
                    <Equalizer />
                    <span>En tendance · </span>
                    {E.trend(g)}
                  </div>
                </section>
                {guidance}
                {starting && scouting}
                {rewards.length > 0 && (
                  <button className="collect" onClick={() => act((s) => E.collectMissions(s, rewards))}>
                    <Trophy />
                    <span>
                      {rewards.length === 1 ? goals[rewards[0]][0] : rewards.length + ' missions terminées'}
                      <b>Récupérer {money(E.sum(rewards.map((i) => goals[i][3])))}</b>
                    </span>
                    <ArrowRight />
                  </button>
                )}
                {morning?.day === g.day && (
                  <details className="morning">
                    <summary>
                      Bilan du matin · {morning.net} · {morning.fans} fans
                    </summary>
                    <p>{morning.streams} écoutes · énergie récupérée pendant la nuit</p>
                    {morning.notes.map((text, i) => (
                      <p key={i}>{text}</p>
                    ))}
                  </details>
                )}
                {due.length > 0 && (
                  <button className="dueLink" onClick={() => D('deadlines')}>
                    <CalendarDays />
                    <span>
                      Avant ce soir · {due[0].title}
                      {due.length > 1 ? ' (+' + (due.length - 1) + ')' : ''}
                    </span>
                    <ArrowRight />
                  </button>
                )}
                {projectBar}
                <RequestOverview g={g} go={go} />
                <Campaign g={g} act={act} go={go} />
                <div className="seasonNav">
                  <button onClick={() => go('Calendrier')}>
                    <CalendarDays />
                    Saison {I.season(g.day)} · J{((g.day - 1) % 30) + 1}/30
                  </button>
                  <button onClick={() => go('BEAT 100')}>
                    <ListMusic /> BEAT 100
                  </button>
                  <button onClick={() => go('Awards')}>
                    <Trophy />
                    Awards
                  </button>
                  <button onClick={() => go('Empire')}>
                    <Building2 />
                    Empire
                  </button>
                </div>
                <button className="careerNotice" onClick={() => go('Plateformes')}>
                  <Disc3 />
                  Plateformes · Musique, clips et actualités
                  <ArrowRight />
                </button>
                {g.dynasty?.history[0]?.startsWith('J' + g.day + ' ·') && (
                  <p className="advice">{g.dynasty.history[0]}</p>
                )}
                <Hub g={g} go={go} />
                {g.world?.bulletin && (
                  <button className="careerNotice" onClick={() => go('BeatFeed')}>
                    <Sparkles />
                    {g.world.bulletin}
                  </button>
                )}
                <TicketLink g={g} go={go} />
                {deal && (
                  <button className="opportunity" onClick={() => D('deal')}>
                    <Radio /> {deal.title} <ArrowRight />
                  </button>
                )}
                {!starting && scouting}
                <div className="split">
                  {rankings}
                  {log}
                </div>
              </>
            )}
            {page === 'Messages' && (
              <Inbox
                g={g}
                act={act}
                go={go}
                portrait={(a) => <Portrait a={a} />}
                id={thread}
                prepare={(draft) => {
                  if (draft.page) return go(draft.page, draft.artist)
                  if (draft.city) {
                    go('Tournées', draft.artist)
                    V(0)
                    TicketPrice(100)
                    R([draft.city])
                  } else if (draft.partner) {
                    go('Studio', draft.artist)
                    Album(false)
                    Promo(0)
                    Feat(draft.partner)
                  }
                }}
                open={openThread}
                save={(fn) => {
                  const next = structuredClone(current.current)
                  fn(next)
                  commit(next)
                }}
              />
            )}
            {page === 'BeatFeed' && (
              <Community g={g} go={go} act={act} inbox={false} portrait={(a) => <Portrait a={a} />} />
            )}
            {page === 'Live Tour' && <LiveTour g={g} act={act} go={go} />}
            {page === 'Explorer' && (
              <>
                {starting && (
                  <p className="introHint">
                    Écoute une démo, puis touche le portrait de ton choix. Le chiffre étoilé indique le
                    potentiel sur 100.
                  </p>
                )}
                {g.day > 30 && (
                  <details className="panel bureau" open>
                    <summary>Nouvelle génération · saison {I.season(g.day)}</summary>
                    <p>Quatre espoirs par saison. Négocie avant la prochaine promotion.</p>
                    {Dyn.wave(g).map((t) => (
                      <div key={t.id} className="trade">
                        <Portrait a={t} />
                        <div>
                          <b>
                            {t.name} · {t.age} ans
                          </b>
                          <p>
                            {t.genre} · potentiel {t.potential}
                          </p>
                          <button className="link" onClick={() => sheet(t)}>
                            Négocier · {money(t.requestedAdvance)}
                          </button>
                        </div>
                      </div>
                    ))}
                  </details>
                )}
                <div className="filters">
                  <label>
                    <Search />
                    <input
                      placeholder="Chercher un talent, un style…"
                      value={needle}
                      onChange={(e) => Q(e.target.value)}
                    />
                  </label>
                  <select aria-label="Pays" value={market} onChange={(e) => C(e.target.value)}>
                    <option value="">Tous les pays</option>
                    {markets.map((c) => (
                      <option key={c} value={c}>
                        {flag(c)} {c}
                      </option>
                    ))}
                  </select>
                  <select aria-label="Style" value={genre} onChange={(e) => J(e.target.value)}>
                    <option value="">Tous les styles</option>
                    {genres.map((c) => (
                      <option key={c}>{c}</option>
                    ))}
                  </select>
                  <select
                    aria-label="Spécialité"
                    value={special}
                    onChange={(e) => filterSpecial(e.target.value)}
                  >
                    <option value="">Tous les atouts</option>
                    {signatures.map((s) => (
                      <option key={s.name}>{s.name}</option>
                    ))}
                  </select>
                  <select aria-label="Trier" value={sort} onChange={(e) => Sort(e.target.value)}>
                    <option>Sélection</option>
                    <option>Potentiel</option>
                    <option>Prime</option>
                  </select>
                  <button className="secondary" aria-pressed={liked} onClick={() => L(!liked)}>
                    <Heart />
                    Favoris
                  </button>
                </div>
                <div className="row">
                  <p>{options.length} talents</p>
                  <button
                    className="link"
                    aria-pressed={extended}
                    onClick={() => {
                      setExtended(!extended)
                      Limit(12)
                    }}
                  >
                    {extended ? 'Masquer les archives' : 'Inclure les archives'}
                  </button>
                  <button className="link" onClick={explore}>
                    Réinitialiser
                  </button>
                </div>
                <div className="cards">{options.slice(0, limit).map((t) => card(t))}</div>
                {options.length > limit && (
                  <button className="secondary center" onClick={() => Limit(limit + 12)}>
                    Voir plus <Plus />
                  </button>
                )}
                {!options.length && (
                  <p className="advice">
                    {liked
                      ? 'Marque les talents qui te plaisent avec le cœur.'
                      : 'Essaie une autre recherche.'}
                  </p>
                )}
              </>
            )}
            {page === 'Artistes' &&
              (a ? (
                <>
                  {practice && active(g, a) && (
                    <div className="introHint">
                      <div>
                        <small>Étape 2 · Premier single</small>La boucle de {a.name} est prête.
                      </div>
                      <button className="primary" onClick={() => go('Studio', a.id)}>
                        Entrer en studio <ArrowRight />
                      </button>
                    </div>
                  )}
                  <div className="artist-tabs">
                    {g.team.map((t) => (
                      <button key={t.id} aria-pressed={a.id === t.id} onClick={() => select(t.id)}>
                        {t.name}
                      </button>
                    ))}
                  </div>
                  <div className="split">
                    <section className="panel artist">
                      <div className="bio">
                        <Portrait a={a} />
                        <div>
                          <small>
                            {flag(a.country)} {a.country} · {a.genre}
                          </small>
                          <h2>{a.name}</h2>
                          <p>{a.bio}</p>
                        </div>
                      </div>
                      {preview(a)}
                      <Relations a={a} g={g} act={act} go={go} />
                      {Dyn.retired(g, a.id) && (
                        <button className="secondary full" onClick={() => go('Awards')}>
                          Devenir mentor
                        </button>
                      )}
                      <Specialty a={a} />
                      {active(g, a) && <Wish a={a} g={g} act={act} />}
                      <button className="careerNotice" onClick={() => go('Messages', a.id)}>
                        <MessagesSquare />
                        {W.trait(a)} · Confiance {W.trust(a)} %<ArrowRight />
                      </button>
                      <div className="stats">
                        <div>
                          <small>Fans</small>
                          <b>{fmt(a.fans)}</b>
                        </div>
                        <div>
                          <small>Niveau</small>
                          <b>{a.level}</b>
                        </div>
                        <div>
                          <small>Concerts</small>
                          <b>{a.shows}</b>
                        </div>
                      </div>
                      <div className="row">
                        <b>Énergie</b>
                        {a.energy} %
                      </div>
                      <Meter v={a.energy} />
                      <p className="advice">
                        {g.life?.departures[a.id] !== undefined
                          ? 'Transfert vers ' + W.rivals[g.life.departures[a.id]]
                          : 'Contrat jusqu’au jour ' +
                            a.until +
                            ' · ' +
                            a.currentContract.royalty +
                            ' % de royalties.'}
                        <br />
                        {!active(g, a)
                          ? 'Ton label conserve les titres déjà publiés.'
                          : a.energy < 30
                            ? 'Laisse cet artiste récupérer en passant au lendemain.'
                            : a.genre === E.trend(g)
                              ? 'Son style est en tendance. Profite du bonus en studio.'
                              : a.fans < 5000
                                ? 'Essaie une date en club pour développer son public.'
                                : 'Un duo permet de toucher les fans des deux artistes.'}
                      </p>
                      <div className="actions">
                        {active(g, a) ? (
                          <>
                            <button className="primary" onClick={() => go('Studio')}>
                              Studio <AudioLines />
                            </button>
                            <button className="secondary" onClick={() => go('Tournées')}>
                              Tournées <Ticket />
                            </button>
                          </>
                        ) : (
                          <button
                            className="primary"
                            disabled={Dyn.retired(g, a.id)}
                            onClick={() =>
                              g.life?.departures[a.id] !== undefined
                                ? (Partner(g.life.departures[a.id]), go('Marché'))
                                : sheet(a)
                            }
                          >
                            {Dyn.retired(g, a.id)
                              ? 'Retraite'
                              : g.life?.departures[a.id] !== undefined
                                ? 'Marché'
                                : 'Renouveler'}
                          </button>
                        )}
                      </div>
                    </section>
                    <section className="panel">
                      <h3>Entraînement</h3>
                      <p>15 d’énergie par séance. Chaque palier augmente les performances de l’artiste.</p>
                      {skills.map((s, i) => {
                        const level = E.skill(a, i),
                          price = E.trainingPrice(a, i)
                        return (
                          <div key={s} className="training">
                            <div>
                              <b>
                                {skillLabels[i]} · Niv. {level}
                              </b>
                              <Meter
                                v={level === 10 ? 100 : a.skills.find((k) => k.type === s)?.experience || 0}
                              />
                            </div>
                            <button
                              disabled={!active(g, a) || g.cash < price || a.energy < 15 || level >= 10}
                              className="secondary"
                              onClick={() => act((state) => E.train(state, a.id, i))}
                            >
                              {level >= 10 ? 'Max' : money(price)}
                              <Plus />
                            </button>
                          </div>
                        )
                      })}
                    </section>
                  </div>
                  {tracks}
                </>
              ) : (
                empty
              ))}
            {page === 'Studio' && (
              <>
                {activeSelect}
                {a && active(g, a) ? (
                  <>
                    {practice && !album && !feat && !promo && (
                      <section className="starterTrack">
                        <small>Premier single · {a.name}</small>
                        <h3>Ta démo est prête</h3>
                        <p>Tu peux publier cette version ou modifier le beat et la pochette plus bas.</p>
                        <div>
                          <input
                            maxLength={48}
                            aria-label="Titre du premier single"
                            placeholder="Nom du morceau"
                            value={title}
                            onChange={(e) => Title(e.target.value)}
                          />
                          <button className="secondary" onClick={() => Title(suggestTitle(g, a.id, title))}>
                            <Sparkles />
                            Idée de titre
                          </button>
                        </div>
                        <p>30 d’énergie · Sans promo · Budget après frais {money(g.cash - cost)}</p>
                        <div>
                          <button className="secondary" onClick={() => listen(a, undefined, true)}>
                            {playing?.id === 'studio' ? (
                              <>
                                <Pause />
                                Pause
                              </>
                            ) : (
                              <>
                                <Play />
                                Écouter
                              </>
                            )}
                          </button>
                          <button
                            className="primary"
                            disabled={!title.trim() || blocked}
                            onClick={publishTrack}
                          >
                            {studioBlock || 'Publier · ' + money(cost)}
                          </button>
                        </div>
                      </section>
                    )}
                    <div className="studioLayout">
                      <section className="panel sequencer">
                        <div className="row">
                          <h3>Beatmaker</h3>
                          <button
                            className="link"
                            title="Générer une nouvelle boucle"
                            onClick={() => setBeat(audio.demoFor(a))}
                          >
                            <Shuffle /> Variante
                          </button>
                          <button
                            className="round"
                            title="Réinitialiser la boucle"
                            onClick={() => setBeat(beatFor(a.name, a.genre, a.bio, a.country))}
                          >
                            <RotateCcw />
                          </button>
                        </div>
                        <p>{beat.style} · Active les cases pour composer une boucle de 16 pas.</p>
                        <div className="row transport">
                          <button className="primary" onClick={() => listen(a, undefined, true)}>
                            {playing?.id === 'studio' ? (
                              <>
                                <Pause />
                                Pause
                              </>
                            ) : (
                              <>
                                <Play />
                                Écouter
                              </>
                            )}
                          </button>
                          <input
                            aria-label="Tempo"
                            type="range"
                            min="65"
                            max="180"
                            value={beat.bpm}
                            onChange={(e) => setBeat({ ...beat, bpm: +e.target.value })}
                          />
                          <b>{beat.bpm} BPM</b>
                        </div>
                        <div className="row pitch">
                          <small>Tonalité</small>
                          <button
                            className="round"
                            aria-label="Baisser d’un demi-ton"
                            onClick={() => setBeat({ ...beat, key: (beat.key + 11) % 12 })}
                          >
                            −
                          </button>
                          <b>
                            {
                              [
                                'Do',
                                'Do ♯',
                                'Ré',
                                'Mi ♭',
                                'Mi',
                                'Fa',
                                'Fa ♯',
                                'Sol',
                                'La ♭',
                                'La',
                                'Si ♭',
                                'Si',
                              ][beat.key]
                            }
                          </b>
                          <button
                            className="round"
                            aria-label="Monter d’un demi-ton"
                            onClick={() => setBeat({ ...beat, key: (beat.key + 1) % 12 })}
                          >
                            +
                          </button>
                        </div>
                        {beat.rows.map((row, i) => (
                          <div className="seq-row" key={i}>
                            <small>{audio.lanes[i]}</small>
                            <div className="pads">
                              {row.map((v, k) => (
                                <button
                                  key={k}
                                  data-tick={k}
                                  aria-label={audio.lanes[i] + ' ' + (k + 1)}
                                  aria-pressed={v}
                                  onClick={() => {
                                    const b = structuredClone(beat)
                                    b.rows[i][k] = !v
                                    setBeat(b)
                                  }}
                                />
                              ))}
                            </div>
                          </div>
                        ))}
                        <Mix beat={beat} />
                        <p className="advice">
                          {a.genre === E.trend(g) ? 'Style en tendance · +9 de qualité. ' : ''}
                          {g.promo > 0 ? 'Bonus rythme · +' + g.promo + ' % de portée. ' : ''}La composition
                          apporte {I.songwriting(beat).total * 2}/20 points de qualité.
                          {projectRank(g, 'studio') > 0 &&
                            ' Projets studio · +' + projectRank(g, 'studio') + '.'}
                        </p>
                      </section>
                      <section className="panel">
                        <h3>Nouvelle sortie</h3>
                        <label>
                          Titre
                          <input
                            maxLength={48}
                            value={title}
                            onChange={(e) => Title(e.target.value)}
                            placeholder="Nom du morceau"
                          />
                        </label>
                        <div className="switch formats">
                          <button aria-pressed={!album} onClick={() => Album(false)}>
                            Single
                          </button>
                          {['EP', 'Album', 'Mixtape'].map((f) => (
                            <button
                              key={f}
                              aria-pressed={album && format === f}
                              onClick={() => {
                                Album(true)
                                Format(f)
                                if (!sides.length || format !== f)
                                  Sides(
                                    I.sides(beat, title || g.tracks.length + 1 + ' · ' + a.name).slice(
                                      0,
                                      f === 'EP' ? 2 : 6,
                                    ),
                                  )
                              }}
                            >
                              {f}
                            </button>
                          ))}
                        </div>
                        {album && (
                          <p>
                            {format === 'EP'
                              ? '3 à 6 pistes'
                              : format === 'Mixtape'
                                ? '3 à 20 pistes · diffusion offerte, aucune recette de lancement ou d’écoute directe.'
                                : '7 à 20 pistes'}
                          </p>
                        )}
                        {g.tracks.some((t) => t.artist === a.id) && (
                          <details className="covers">
                            <summary>Reprendre un morceau du catalogue</summary>
                            <p>
                              Une nouvelle version conserve la mélodie. Les invités doivent être réengagés.
                            </p>
                            {g.tracks
                              .filter((t) => t.artist === a.id)
                              .map((t) => (
                                <div key={t.id} className="hitRow">
                                  <div>{t.name}</div>
                                  {['Remix', 'Acoustique', 'Deluxe'].map((f, i) => (
                                    <button
                                      className="link"
                                      key={f}
                                      onClick={() => {
                                        const b = structuredClone(t.beat)
                                        delete b.duet
                                        if (!i) {
                                          b.bpm = Math.min(180, b.bpm + 12)
                                          b.rows[2] = b.rows[2].map((v, j) => j % 2 === 0 || v)
                                        }
                                        if (i === 1) {
                                          b.bpm = Math.max(65, b.bpm - 15)
                                          b.rows[2].fill(false)
                                          b.rows[0] = b.rows[0].map((v, j) => v && j % 4 === 0)
                                        }
                                        const name = t.name.slice(0, 32) + ' · ' + f
                                        setBeat(b)
                                        Title(name)
                                        Feat('')
                                        Album(i === 2)
                                        Format(i === 2 ? 'Album' : '')
                                        Sides(i === 2 ? I.sides(b, name) : [])
                                      }}
                                    >
                                      {f}
                                    </button>
                                  ))}
                                </div>
                              ))}
                          </details>
                        )}
                        <Campaign g={g} act={act} go={go} id={a.id} />
                        <CoverStudio name={title} artist={a.name} n={cover} set={Cover} />
                        {album && (
                          <Tracklist
                            format={format}
                            title={title}
                            beat={beat}
                            sides={sides}
                            set={Sides}
                            listen={(song) =>
                              listen(a, {
                                id: 'draft' + song.name,
                                beat: song.beat,
                                name: song.name,
                              } as Track)
                            }
                          />
                        )}
                        <label>
                          Collaboration
                          <select value={feat} onChange={(e) => Feat(e.target.value)}>
                            <option value="">Solo</option>
                            {invite && (
                              <option value={invite.id}>{guests.get(invite.id)?.name} · Invité</option>
                            )}
                            {available
                              .filter((t) => t.id !== a.id)
                              .map((t) => (
                                <option key={t.id} value={t.id}>
                                  {t.name} · {t.energy} %
                                </option>
                              ))}
                          </select>
                        </label>
                        <button
                          className="bookingFeat"
                          onClick={() => {
                            stop()
                            setStarter(undefined)
                            D('guest')
                          }}
                        >
                          {invite ? (
                            <>
                              <Portrait a={guests.get(invite.id)!} />
                              <div>
                                Renégocier le feat
                                <p>
                                  {money(invite.fee)} + {invite.royalty} %
                                </p>
                              </div>
                            </>
                          ) : (
                            <>
                              <MicVocal />
                              Inviter un artiste externe
                            </>
                          )}{' '}
                          <ArrowRight />
                        </button>
                        <label>
                          Promotion
                          <select value={promo} onChange={(e) => Promo(+e.target.value)}>
                            <option value="0">Organique · Gratuit</option>
                            <option value="15000">Réseaux · 15 000 €</option>
                            <option value="40000">Campagne nationale · 40 000 €</option>
                          </select>
                        </label>
                        <p>
                          {feat && (guests.get(feat) || g.team.find((t) => t.id === feat)) && (
                            <>
                              {Dyn.group(g, a.id, feat)} Alchimie ·{' '}
                              {Social.chemistry(g, a, g.team.find((t) => t.id === feat) || guests.get(feat)!)}{' '}
                              %
                              <br />
                            </>
                          )}
                          Énergie requise · {album ? (format === 'Album' ? 60 : 45) : 30} %{' '}
                          {feat && !invite ? ' + 20 % pour le duo' : ''}
                        </p>
                        <p className="studioSpend">
                          Après frais · {money(g.cash - cost)} avant recettes
                          <br />
                          Artiste · {a.energy} → {Math.max(0, a.energy - effort)} énergie avant les bonus
                          {feat && projectRank(g, 'duo') > 0 && (
                            <>
                              <br />
                              Projets duo · +{projectRank(g, 'duo') * 6} % au lancement
                            </>
                          )}
                        </p>
                        <button
                          className="primary full"
                          disabled={!title.trim() || blocked}
                          onClick={publishTrack}
                        >
                          {studioBlock ||
                            (!title.trim() ? 'Donne un titre au morceau' : 'Publier · ' + money(cost))}
                        </button>
                      </section>
                    </div>
                  </>
                ) : (
                  empty
                )}
                {g.tracks.length > 0 && tracks}
              </>
            )}
            {page === 'Tournées' && (
              <>
                {activeSelect}
                {a && active(g, a) ? (
                  <div className="split">
                    <section className="panel">
                      <h3>Réserver une tournée</h3>
                      <p>
                        Une ville par jour, dans l’ordre choisi. Les concerts consomment 22 d’énergie. Sous 45
                        à l’entrée en scène, les recettes baissent de 25 %.
                      </p>
                      <div className="switch">
                        {E.venues.map((v, i) => (
                          <button key={i} aria-pressed={venue === i} onClick={() => V(i)}>
                            {v.name}
                          </button>
                        ))}
                      </div>
                      <div className="dest">
                        {E.cities.map((city) => (
                          <button
                            key={city}
                            aria-pressed={route.includes(city)}
                            onClick={() =>
                              R(route.includes(city) ? route.filter((x) => x !== city) : [...route, city])
                            }
                          >
                            {route.includes(city) ? route.indexOf(city) + 1 + ' · ' : ''}
                            {city}
                          </button>
                        ))}
                      </div>
                      <label>
                        Billet ·{' '}
                        {((E.venues[venue].price * ticket) / 100).toLocaleString('fr-FR', {
                          style: 'currency',
                          currency: 'EUR',
                        })}
                        <select value={ticket} onChange={(e) => TicketPrice(+e.target.value)}>
                          <option value={80}>Accessible · −20 %</option>
                          <option value={100}>Standard</option>
                          <option value={120}>Premium · +20 %</option>
                        </select>
                      </label>
                      {!!route.length && (
                        <p className="advice">
                          J{nextBooking} à J{nextBooking + route.length - 1} · contrat jusqu’au J{a.until}
                          <br />
                          {overrun
                            ? 'Retire une ville ou choisis un autre artiste.'
                            : overlap
                              ? 'Un festival occupe déjà une date.'
                              : 'Frais payés maintenant, recettes le jour de chaque concert.'}
                          {projectRank(g, 'stage') > 0 &&
                            ' Bonus scène inclus · +' + 4 * projectRank(g, 'stage') + ' %.'}
                        </p>
                      )}
                      {dates.map((v, i) => (
                        <div className="hitRow" key={i}>
                          <div>
                            {route[i]}
                            <p>
                              Popularité {v.local} % · {v.crowd}/{v.cap}
                            </p>
                          </div>
                          <span>{money(v.income)}</span>
                        </div>
                      ))}
                      <div className="row">
                        <b>Résultat prévisionnel</b>
                        <b>{money(gross - routeCost)}</b>
                      </div>
                      <button
                        className="primary full"
                        disabled={!route.length || routeCost > g.cash || overrun || overlap}
                        onClick={() => {
                          if (act((s) => E.book(s, a.id, route, venue, ticket))) R([])
                        }}
                      >
                        {overrun
                          ? 'Contrat trop court'
                          : overlap
                            ? 'Festival déjà réservé'
                            : routeCost > g.cash
                              ? 'Budget insuffisant'
                              : 'Réserver · ' + money(routeCost)}
                      </button>
                    </section>
                    <section className="panel">
                      <h3>Agenda</h3>
                      {g.bookings.length ? (
                        [...g.bookings]
                          .sort((a, b) => a.day - b.day)
                          .map((b) => (
                            <div className="rank" key={b.artist + b.day}>
                              <b>J{b.day}</b>
                              <strong>{b.city}</strong>
                              <span>{g.team.find((t) => t.id === b.artist)?.name}</span>
                            </div>
                          ))
                      ) : (
                        <p>Aucun concert prévu. Choisis une salle et une ou plusieurs villes.</p>
                      )}
                      <p className="advice">
                        Passe au jour suivant pour jouer les dates et encaisser la billetterie. Un artiste
                        sous 45 % d’énergie à l’ouverture du concert rapporte 25 % de moins.
                      </p>
                    </section>
                  </div>
                ) : (
                  empty
                )}
              </>
            )}
            {page === 'Matériel' && (
              <div className="store">
                {E.gear.map((item, i) => {
                  const Icon = [MicVocal, SlidersHorizontal, Zap, Headphones, Radio, Music2][i],
                    owned = g.gear.includes(item.id)
                  return (
                    <section className="panel item" key={item.id}>
                      <Icon />
                      <h3>{item.name}</h3>
                      <p>{item.desc}</p>
                      <button
                        className="secondary"
                        disabled={owned || g.cash < item.cost}
                        onClick={() =>
                          act((s) => {
                            if (s.gear.includes(item.id) || s.cash < item.cost)
                              throw Error('Achat indisponible.')
                            s.gear.push(item.id)
                            s.cash -= item.cost
                            return item.name + ' installé · −' + money(item.cost)
                          })
                        }
                      >
                        {owned ? (
                          <>
                            <Check />
                            Installé
                          </>
                        ) : (
                          'Acheter · ' + money(item.cost)
                        )}
                      </button>
                    </section>
                  )
                })}
              </div>
            )}
            {page === 'Missions' && (
              <>
                <Hub g={g} go={go} />
                {projectBar}
                <ProjectHistory g={g} />
                <div className="section-title">
                  <h3>
                    Objectifs · {g.goals.length}/{goals.length}
                  </h3>
                  <select
                    aria-label="Filtrer les missions"
                    style={{ width: 'auto' }}
                    value={category}
                    onChange={(e) => showCategory(e.target.value)}
                  >
                    {['Toutes', 'À réclamer', 'En cours', 'Longue durée', 'Terminées', 'Palmarès'].map(
                      (n) => (
                        <option key={n}>{n}</option>
                      ),
                    )}
                  </select>
                </div>
                {category === 'Palmarès' ? (
                  <TrophyRoom g={g} go={go} />
                ) : (
                  <>
                    <button
                      className="link"
                      style={{ marginBottom: 15 }}
                      onClick={() => showCategory('Palmarès')}
                    >
                      <Trophy /> Prestige et disques certifiés <ArrowRight />
                    </button>
                    {category === 'À réclamer' && !openGoals.some(ready) && <p>Aucune prime en attente.</p>}
                    {category === 'Terminées' && !g.goals.length && (
                      <p>Réclame ta première prime pour valider une mission.</p>
                    )}
                    <div className="store">
                      {goals.map(([name, total, fn, prize, dest], i) => {
                        const done = g.goals.includes('m' + i),
                          v = done ? total : Math.min(total, fn(g))
                        if (
                          category === 'Longue durée'
                            ? i < 50
                            : category !== 'Toutes' &&
                              category !== (done ? 'Terminées' : ready(i) ? 'À réclamer' : 'En cours')
                        )
                          return null
                        return (
                          <section className="panel item" key={i}>
                            <small>
                              {i >= 50 ? 'Longue durée' : 'Mission'} {String(i + 1).padStart(2, '0')} · +
                              {money(prize)}
                            </small>
                            <h3>{name}</h3>
                            <div>
                              <Meter v={v} max={total} />
                              <p>
                                {fmt(v)} / {fmt(total)}
                              </p>
                            </div>
                            <button
                              disabled={done}
                              className={!done && ready(i) ? 'primary' : 'secondary'}
                              onClick={() => (ready(i) ? claim(i) : go(dest))}
                            >
                              {done ? 'Terminée' : ready(i) ? 'Réclamer la prime' : dest}
                              <ArrowRight />
                            </button>
                          </section>
                        )
                      })}
                    </div>
                  </>
                )}
              </>
            )}
            {page === 'Classement' && (
              <div className="split">
                {rankings}
                <section className="panel">
                  <h3>Battle des labels</h3>
                  <p>
                    Défie un rival une fois par jour. Le score de ton meilleur titre, ton artiste et ta
                    réputation améliorent tes chances. Mise de 4 000 €, victoire à 12 000 € et 2 000 fans.
                  </p>
                  {a && active(g, a) ? (
                    <>
                      {activeSelect}
                      {ranking
                        .filter((r) => !r.mine && !Dyn.closed(g, W.rivals.indexOf(r.name)))
                        .map((r, i) => {
                          const chance = Math.min(
                            92,
                            Math.round(
                              10 +
                                i * 8 +
                                Math.max(
                                  0,
                                  ...g.tracks.filter((t) => t.artist === a.id).map((t) => t.score),
                                ) *
                                  0.35 +
                                a.level +
                                Math.min(g.rep, 100) * 0.18,
                            ),
                          )
                          return (
                            <div key={r.name} className="row battle">
                              <b>{r.name}</b>
                              <button
                                disabled={
                                  g.events.includes('battle' + g.day) || g.cash < 4000 || a.energy < 10
                                }
                                className="secondary"
                                onClick={() =>
                                  act((s) => {
                                    if (
                                      !E.active(s, a) ||
                                      a.energy < 10 ||
                                      s.events.includes('battle' + s.day) ||
                                      s.cash < 4000
                                    )
                                      throw Error('Défi indisponible.')
                                    s.events.push('battle' + s.day)
                                    Social.rapport(s, W.rivals.indexOf(r.name), -5)
                                    s.cash -= 4000
                                    const t = s.team.find((t) => t.id === a.id)!
                                    t.energy -= 10
                                    const opponent = s.world?.labels.find((l) => l.name === r.name)
                                    if (Math.random() * 100 >= chance) {
                                      if (opponent) opponent.score += 1000
                                      W.post(s, r.name, 'Victoire face à ' + a.name + ' !')
                                      return r.name + ' gagne le duel · −4 000 €'
                                    }
                                    W.post(s, a.name, 'Victoire contre ' + r.name + ' !', a.id)
                                    s.cash += 12000
                                    s.income += 12000
                                    t.fans += 2000
                                    s.rep += 5
                                    return 'Battle gagnée · +2 000 fans et 12 000 €'
                                  })
                                }
                              >
                                {chance} % <Zap />
                                10
                              </button>
                            </div>
                          )
                        })}
                      <p>
                        {g.events.includes('battle' + g.day)
                          ? 'Prochain défi demain.'
                          : 'Chances de victoire · Coût en énergie'}
                      </p>
                    </>
                  ) : (
                    <button className="link" onClick={explore}>
                      Recruter un artiste
                    </button>
                  )}
                </section>
              </div>
            )}
            {page === 'Statistiques' && (
              <>
                <Accounts g={g} />
                <div className="panel">
                  <h3>Évolution du budget</h3>
                  <div className="bars">
                    {g.history.map((v, i) => (
                      <span
                        title={'J' + (g.day - g.history.length + i + 1) + ' · ' + money(v)}
                        key={i}
                        style={{ height: Math.max(2, (v / Math.max(...g.history, 1)) * 100) + '%' }}
                      />
                    ))}
                  </div>
                  <p>
                    Budget à l’ouverture de chaque journée · J{g.day - g.history.length + 1} à J{g.day}
                  </p>
                  <div className="stats">
                    <div>
                      <small>Recettes</small>
                      <b>{money(g.income)}</b>
                    </div>
                    <div>
                      <small>Écoutes</small>
                      <b>{short(streams(g))}</b>
                    </div>
                    <div>
                      <small>Concerts</small>
                      <b>{shows(g)}</b>
                    </div>
                  </div>
                </div>
                <div className="split">
                  {tracks}
                  {log}
                </div>
              </>
            )}
            {page === 'Défi rythme' && (
              <>
                <Rhythm
                  running={tappingNow}
                  sound={sound}
                  played={g.challenge === g.day}
                  finish={(score) =>
                    act((s) => {
                      s.record = Math.max(s.record, score)
                      if (s.challenge === s.day) return 'Entraînement · ' + score + ' points'
                      s.challenge = s.day
                      s.cash += score * 10
                      s.income += score * 10
                      s.promo = Math.max(s.promo, Math.round(score / 40))
                      return 'Défi · +' + money(score * 10) + ' et bonus de portée de ' + s.promo + ' %'
                    })
                  }
                />
                <p className="center">Record · {g.record} / 800</p>
              </>
            )}
            {page === 'Sauvegardes' && (
              <>
                <div className="split">
                  <section className="panel">
                    <h3>{g.label}</h3>
                    <p>
                      La partie est enregistrée automatiquement dans ce navigateur. Exporte un fichier pour
                      changer d’appareil ou garder une copie.
                    </p>
                    <div className="actions">
                      <button
                        className="primary"
                        onClick={() =>
                          updateSlots([{ name: g.label, gameState: g, id: crypto.randomUUID() }, ...slots])
                        }
                      >
                        <Save />
                        Créer une copie
                      </button>
                      <button className="secondary" onClick={download}>
                        <Download />
                        Exporter
                      </button>
                      <button className="secondary" onClick={() => saved.current?.click()}>
                        <Upload />
                        Importer
                      </button>
                    </div>
                    <input
                      hidden
                      ref={saved}
                      type="file"
                      accept=".json"
                      onChange={async (e) => {
                        const f = e.target.files?.[0]
                        e.target.value = ''
                        if (!f) return
                        try {
                          loadSave(JSON.parse(await f.text()))
                        } catch {
                          status('Fichier invalide.', false)
                        }
                      }}
                    />
                    <button
                      className="link"
                      onClick={() => {
                        N('')
                        Mode(0)
                        D('new')
                      }}
                    >
                      Nouvelle carrière <RefreshCcw />
                    </button>
                  </section>
                  <section className="panel">
                    <h3>Mes parties</h3>
                    {![...slots, ...legacy].length && <p>Aucune copie enregistrée.</p>}
                    {[...slots, ...legacy].map((s, i) => (
                      <div className="rank" key={i}>
                        <strong>
                          {s.name} · J{s.gameState?.day}
                        </strong>
                        <button className="round" title="Charger" onClick={() => loadSave(s)}>
                          <FolderOpen />
                        </button>
                        {i < slots.length && (
                          <button
                            className="round"
                            title="Supprimer"
                            onClick={() =>
                              confirm('Supprimer cette copie ?') && updateSlots(slots.filter((x) => x !== s))
                            }
                          >
                            <Trash2 />
                          </button>
                        )}
                      </div>
                    ))}
                    {legacy.length > 0 && (
                      <p>
                        Anciennes parties conservées. Les contrats importés repartent pour 30 jours et le
                        matériel est converti en améliorations.
                      </p>
                    )}
                  </section>
                </div>
                <Recovery load={loadSave} />
              </>
            )}
          </div>
        </main>
      </div>
      <Launcher g={g} page={page} go={go} />
      <div className="dock">
        {pages.slice(0, 4).map(([name, Icon]) => (
          <button
            key={name}
            onClick={() => (name === 'Explorer' ? explore() : go(name))}
            aria-current={page === name ? 'page' : undefined}
          >
            <Icon />
            {name}
          </button>
        ))}
        <Launcher g={g} page={page} go={go} mobile />
      </div>
      {playing && (
        <div className="player">
          <Portrait a={playing.a} />
          <div>
            <b>{playing.a.name}</b>
            <p>{playing.pending ? 'Préparation…' : playing.name + ' · ' + playing.beat.bpm + ' BPM'}</p>
          </div>
          {playing.pending ? <LoaderCircle className="waiting" /> : <Equalizer />}
          {playing.demo && (
            <button
              className="round remix"
              title="Nouvel extrait"
              aria-label="Nouvel extrait"
              onClick={() => listen(playing.a, undefined, false, true)}
            >
              <Shuffle />
            </button>
          )}
          <button className="round" aria-label="Arrêter" title="Arrêter" onClick={stop}>
            <Pause fill="currentColor" />
          </button>
        </div>
      )}
      {msg && (
        <div className={page === 'Messages' ? 'toast dmToast' : 'toast'} role="status">
          {msg}
        </div>
      )}
      {modal && (
        <React.Fragment key={modal}>
          <Modal
            close={() => {
              if (modal === 'guest') stop()
              D('')
            }}
          >
            {modal === 'project' && <ProjectPicker g={g} act={act} selected={a?.id} close={() => D('')} />}
            {modal === 'deadlines' && (
              <section className="closing">
                <small>Fin du jour {g.day}</small>
                <h2>Avant de passer à demain</h2>
                {due.map((x, i) => (
                  <button key={i} onClick={() => go(x.page, x.id)}>
                    <span>
                      <b>{x.title}</b>
                      <span>{x.why}</span>
                    </span>
                    <ArrowRight />
                  </button>
                ))}
                <label>
                  <input type="checkbox" checked={!remind} onChange={(e) => remindMe(!e.target.checked)} />
                  Ne plus prévenir pendant cette session
                </label>
                <button className="primary full" onClick={endDay}>
                  Passer quand même au J{g.day + 1}
                  <FastForward />
                </button>
              </section>
            )}
            {modal === 'guest' && a && (
              <Guests
                g={g}
                lead={a}
                previous={starter ?? invite}
                list={[
                  ...free,
                  ...artists.filter(
                    (t) => reserved.has(t.id) && !signedNames.has(t.name) && !free.some((u) => u.id === t.id),
                  ),
                ]}
                portrait={(t) => <Portrait a={t} />}
                demo={preview}
                choose={(o) => {
                  stop()
                  changeFeat(o.id)
                  offerGuest(o)
                  D('')
                }}
              />
            )}
            {modal === 'clip' && video && <Clip g={g} act={act} t={video} art={artFor} />}
            {msg.startsWith('Lecture interrompue') && <p role="alert">{msg}</p>}
            {modal === 'offer' && offer && (
              <Contract
                key={offer.id}
                a={offer}
                demo={preview(offer)}
                guest={
                  available.length && free.some((t) => t.id === offer.id)
                    ? () => {
                        const lead = a && active(g, a) ? a : available[0]
                        stop()
                        go('Studio', lead.id)
                        setStarter({ id: offer.id, fee: ask(g, lead, offer, 10), royalty: 10 })
                        D('guest')
                      }
                    : undefined
                }
                g={g}
                act={act}
                close={() => {
                  D('')
                  stop()
                  go('Artistes', offer.id)
                }}
              />
            )}
            {modal === 'deal' && deal && (
              <>
                <small>Proposition du jour · J{g.day}</small>
                <h2>{deal.title}</h2>
                <p>{deal.desc} Offre valable jusqu’à ce soir.</p>
                <label>Artiste{activeSelect}</label>
                <button
                  className="primary full"
                  disabled={!active(g, a)}
                  onClick={() => {
                    if (act((s) => E.decide(s, a.id, false))) D('')
                  }}
                >
                  Accepter · +{money(deal.fee)}
                </button>
                <button
                  className="secondary full"
                  disabled={!active(g, a) || g.cash < deal.cost}
                  onClick={() => {
                    if (act((s) => E.decide(s, a.id, true))) D('')
                  }}
                >
                  +{fmt(deal.audience)} fans · {deal.cost ? '−' + money(deal.cost) : 'Gratuit'}
                </button>
                <p>La deuxième option rapporte aussi 4 points de réputation.</p>
              </>
            )}
            {modal === 'help' && (
              <>
                <small>Beat Hunter · Guide</small>
                <h2>À toi de jouer</h2>
                <p>Tu diriges un label indépendant. Clique sur son nom pour le personnaliser.</p>
                <h3>01 · Repère un talent</h3>
                <p>
                  Chaque écoute crée une nouvelle démo instrumentale selon le style de l’artiste. Appuie sur
                  les flèches croisées pour la renouveler. Écoute les extraits, compare son potentiel et
                  négocie sa prime contre une part des revenus.
                </p>
                <h3>02 · Crée un titre</h3>
                <p>
                  En studio, façonne ton beat. La tendance, la formation, le matériel et la promo influencent
                  tes résultats.
                </p>
                <h3>03 · Développe ton public</h3>
                <p>
                  Joue des concerts et grimpe au classement. « Jour suivant » rend 30 d’énergie, distribue les
                  revenus du catalogue et fait avancer les contrats. Le temps est sous ton contrôle.
                </p>
                <h3>04 · Joue en live</h3>
                <p>
                  Choisis Live Tour pour jouer sur huit scènes. Chaque étoile améliore les recettes des
                  prochaines tournées. Les artistes débloquent aussi leur spécialité au niveau 2.
                </p>
                <h3>04 · Construis ton identité</h3>
                <p>
                  Après un premier titre, choisis un projet sur l’accueil. Les sept jours incluent le jour de
                  départ. Au quatrième jour, discute du partenariat avec ton artiste. Les niveaux acquis
                  restent au label. Retrouve les bilans dans Missions.
                </p>
                <p>
                  Dans Messages, demande « On fait quoi ? » à Inès pour obtenir un conseil gratuit lié à ta
                  partie, même sans modèle IA.
                </p>
                <button className="primary full" onClick={() => go('Missions')}>
                  Voir les missions
                </button>
              </>
            )}
            {modal === 'release' && last && (
              <div className="result">
                <div className="vinyl">
                  <Disc3 />
                </div>
                <small>
                  {last.release
                    ? (last.format || 'Album') + ' · ' + releaseTracks.length + ' pistes'
                    : 'Single'}{' '}
                  en ligne
                </small>
                <h2>{last.name}</h2>
                <p className="receipt">{receipt}</p>
                <div className="stats">
                  <div>
                    <small>Qualité</small>
                    <b>{last.score}/100</b>
                  </div>
                  <div>
                    <small>Écoutes</small>
                    <b>{short(E.sum(releaseTracks.map((t) => t.streams)))}</b>
                  </div>
                  <div>
                    <small>Recettes</small>
                    <b>{money(E.sum(releaseTracks.map((t) => t.income)))}</b>
                  </div>
                </div>
                <button
                  className="primary full"
                  onClick={() => {
                    D('')
                    listen(a, last)
                  }}
                >
                  Écouter <Play />
                </button>
                {shows(g) < 2 && (
                  <button className="secondary full" onClick={() => go('Tournées', last.artist)}>
                    Préparer mes concerts <Ticket />
                  </button>
                )}
                <button className="secondary full" onClick={() => go('Accueil')}>
                  Retour au label <ArrowRight />
                </button>
                <button className="secondary full" onClick={() => go('Live Tour')}>
                  Jouer ce titre en live <Gamepad2 />
                </button>
                <button className="secondary full" onClick={() => openClip(last.id)}>
                  Créer un clip <Film />
                </button>
              </div>
            )}
            {(modal === 'label' || modal === 'new') && (
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  if (!newName.trim()) return
                  if (modal === 'new')
                    loadSave(mode === 4 ? E.successor(g, newName.trim()) : E.career(newName.trim(), mode))
                  else {
                    commit({ ...g, label: newName.trim() })
                    D('')
                  }
                }}
              >
                <small>Identité du label</small>
                <h2>{modal === 'label' ? 'Nom du label' : 'Nouvelle carrière'}</h2>
                {modal === 'new' && (
                  <>
                    <select aria-label="Mode de jeu" value={mode} onChange={(e) => Mode(+e.target.value)}>
                      {g.honors?.awards.length > 0 && <option value={4}>Nouvelle Partie +</option>}
                      {H.modes.map((n, i) => (
                        <option key={i} value={i}>
                          {n}
                        </option>
                      ))}
                    </select>
                    <p>
                      {mode === 4
                        ? 'Carrière classique · +5 réputation. Conserve les records de tes anciens labels dans Awards. Exporte ta partie pour la rejouer.'
                        : H.briefs[mode]}
                    </p>
                  </>
                )}
                <input
                  maxLength={30}
                  autoFocus
                  placeholder="Nom du label"
                  value={newName}
                  onChange={(e) => N(e.target.value)}
                />
                <button className="primary full" disabled={!newName.trim()}>
                  Valider <Check />
                </button>
              </form>
            )}
          </Modal>
        </React.Fragment>
      )}
    </div>
  )
}
export default App
