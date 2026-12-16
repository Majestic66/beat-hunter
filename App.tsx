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
  ['Sauvegardes', Save],
] as const
const key = 'beat-hunter.career.v2'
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
function Portrait({ a }: { a: Artist }) {
  const canonical = byName.get(a.name) || a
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
function Contract({ a, act, g, close, demo }: any) {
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
function App() {
  const [g, G] = useState<Game>(load),
    current = useRef(g)
  const [page, P] = useState('Accueil'),
    [menu, M] = useState(false),
    [modal, D] = useState(''),
    [selected, S] = useState(''),
    [offer, O] = useState<Artist | null>(null)
  const [msg, T] = useState(''),
    [error, Err] = useState(''),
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
    [feat, Feat] = useState(''),
    [album, Album] = useState(false),
    [promo, Promo] = useState(0),
    [pattern, B] = useState<Beat | null>(null)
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
  const available = g.team.filter((a) => active(g, a))
  const a = g.team.find((t) => t.id === selected) || available[0] || g.team[0]
  const beat =
    pattern ||
    (a ? demos.current.get(a.id) || beatFor(a.name, a.genre, a.bio, a.country) : beatFor('intro', 'Pop'))
  const [extended, setExtended] = useState(false)
  const [special, filterSpecial] = useState('')
  const signedNames = new Set(g.team.map((a) => a.name))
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
      uid(t.name + ' ' + t.bio + ' ' + t.genre + ' ' + t.country).includes(uid(needle)),
  )
  if (sort === 'Potentiel') options.sort((a, b) => b.potential - a.potential)
  if (sort === 'Prime') options.sort((a, b) => a.requestedAdvance - b.requestedAdvance)
  const pool = listed.length ? listed : free
  const picks = Array.from(
    { length: Math.min(pool.length, 4) },
    (_, i) => pool[(i + offset + 4 * (g.day - 1)) % pool.length],
  )
  const ranking = E.rankings(g)
  const mission = goals.findIndex((_, i) => !g.goals.includes('m' + i)),
    goal = goals[mission]
  const ready = (i: number) => goals[i][2](g) >= goals[i][1]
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
  function commit(next: Game) {
    current.current = next
    G(next)
    try {
      localStorage.setItem(key, JSON.stringify(next))
      Err('')
    } catch {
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
      addLog(next, text)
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
  function listen(artist: Artist, track?: Track, studio = false, shuffle = false) {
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
        end: stop,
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
    B(null)
    Feat('')
    if (playing?.id === 'studio') stop()
  }
  function go(name: string, id?: string) {
    if (id) select(id)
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
    act((s) => {
      const id = 'm' + i
      if (s.goals.includes(id) || goals[i][2](s) < goals[i][1]) throw Error('Mission indisponible.')
      s.goals.push(id)
      s.cash += goals[i][3]
      return 'Mission accomplie · +' + money(goals[i][3])
    })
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
      commit(next)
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
    const open = () => (member ? go('Artistes', t.id) : sheet(t))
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
            {member ? 'Gérer' : 'Négocier'}
            <ArrowUpRight />
          </span>
        </button>
      </article>
    )
  }
  const tabs = (
    <nav>
      {pages.map(([name, Icon], i) => (
        <React.Fragment key={name}>
          {[0, 6, 11].includes(i) && (
            <small>{i === 0 ? 'Mon label' : i === 6 ? 'Progression' : 'Système'}</small>
          )}
          <button
            aria-current={page === name ? 'page' : undefined}
            onClick={() => (name === 'Explorer' ? explore() : go(name))}
          >
            <Icon />
            {name}
            {name === 'Live Tour' && <small className="liveBadge">{stars(g)}/24</small>}
            {name === 'Missions' && goals.some((_, k) => ready(k) && !g.goals.includes('m' + k)) && <i />}
          </button>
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
  const tracks = (
    <section className="panel">
      <div className="row">
        <h3>Catalogue</h3>
        <small>{g.tracks.length} sorties</small>
      </div>
      {!g.tracks.length && <p>Les titres publiés seront disponibles ici.</p>}
      {g.tracks.map((t) => {
        const artist = trackArtist(t)
        return (
          artist && (
            <div className="track" key={t.id}>
              <button className="round" aria-label={'Écouter ' + t.name} onClick={() => listen(artist, t)}>
                {playing?.id === t.id ? <Pause /> : <Play />}
              </button>
              <div>
                <b>{t.name}</b>
                <p>
                  {artist.name}
                  {t.feat ? ' feat. ' + g.team.find((z) => z.id === t.feat)?.name : ''} ·{' '}
                  {t.album ? 'Album' : 'Single'}
                </p>
              </div>
              <div>
                <b>{short(t.streams)} écoutes</b>
                <p>{money(t.income)}</p>
              </div>
            </div>
          )
        )
      })}
    </section>
  )

  const rank = ranking.findIndex((r) => r.mine) + 1
  const cost = E.cost(g, album, promo)
  const venueQuote = a && E.quote(g, a, venue)
  const deal = E.opportunity(g)
  const [tapping, tappingNow] = useState(false)
  const advance = () => {
    if (act(E.next)) {
      const state = current.current
      if (state.team.find((t) => t.id === feat && t.until < state.day)) Feat('')
      if (E.opportunity(state)) D('deal')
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
    </button>
  )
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
  ][mission] || ['Label', 'légendaire']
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
            {page === 'Accueil' && (
              <>
                <section className="hero">
                  <div className="hero-light" />
                  <div className="hero-body">
                    <button className="mission-tag" onClick={() => go('Missions')}>
                      <Target />{' '}
                      {goal
                        ? 'Mission ' + String(mission + 1).padStart(2, '0') + ' / 09'
                        : 'Carrière accomplie'}
                    </button>
                    <h2>
                      {heroText[0]}
                      <br />
                      <em>{heroText[1]}</em>
                    </h2>
                    <button
                      className="primary"
                      onClick={() =>
                        !goal
                          ? go('Classement')
                          : ready(mission)
                            ? claim(mission)
                            : goal[4] === 'Explorer'
                              ? explore()
                              : go(goal[4])
                      }
                    >
                      {!goal
                        ? 'Voir le classement'
                        : ready(mission)
                          ? 'Réclamer ' + money(goal[3])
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
                            ][mission]}
                      <ArrowRight />
                    </button>
                  </div>
                  <div className="hero-genre">
                    <Equalizer />
                    <span>En tendance · </span>
                    {E.trend(g)}
                  </div>
                </section>
                <TicketLink g={g} go={go} />
                {deal && (
                  <button className="opportunity" onClick={() => D('deal')}>
                    <Radio /> {deal.title} <ArrowRight />
                  </button>
                )}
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
                    <button
                      aria-label="Suivants"
                      className="round"
                      onClick={() => F((offset + 4) % pool.length)}
                    >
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
                <div className="split">
                  {rankings}
                  {log}
                </div>
              </>
            )}
            {page === 'Live Tour' && <LiveTour g={g} act={act} go={go} />}
            {page === 'Explorer' && (
              <>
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
                      <Specialty a={a} />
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
                        Contrat jusqu’au jour {a.until} · {a.currentContract.royalty} % de royalties.
                        <br />
                        {a.energy < 30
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
                          <button className="primary" onClick={() => sheet(a)}>
                            Renouveler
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
                      <p className="advice">
                        {a.genre === E.trend(g) ? 'Style en tendance · +9 de qualité. ' : ''}
                        {g.promo > 0 ? 'Bonus rythme · +' + g.promo + ' % de portée. ' : ''}Entre 12 et 48
                        cases actives, gagne 5 points de qualité. Total actuel :{' '}
                        {beat.rows.flat().filter(Boolean).length}.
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
                      <div className="switch">
                        <button aria-pressed={!album} onClick={() => Album(false)}>
                          Single
                        </button>
                        <button aria-pressed={album} onClick={() => Album(true)}>
                          Album
                        </button>
                      </div>
                      <label>
                        Collaboration
                        <select value={feat} onChange={(e) => Feat(e.target.value)}>
                          <option value="">Solo</option>
                          {available
                            .filter((t) => t.id !== a.id)
                            .map((t) => (
                              <option key={t.id} value={t.id}>
                                {t.name} · {t.energy} %
                              </option>
                            ))}
                        </select>
                      </label>
                      <label>
                        Promotion
                        <select value={promo} onChange={(e) => Promo(+e.target.value)}>
                          <option value="0">Organique · Gratuit</option>
                          <option value="15000">Réseaux · 15 000 €</option>
                          <option value="40000">Campagne nationale · 40 000 €</option>
                        </select>
                      </label>
                      <p>
                        Énergie requise · {album ? 60 : 30} % {feat ? ' + 20 % pour le duo' : ''}
                      </p>
                      <button
                        className="primary full"
                        disabled={!title.trim() || g.cash < cost || a.energy < (album ? 60 : 30)}
                        onClick={() => {
                          if (act((s) => E.publish(s, a.id, title, beat, album, promo, feat))) {
                            stop()
                            Last(current.current.tracks[0])
                            D('release')
                            Title('')
                            Feat('')
                            Promo(0)
                          }
                        }}
                      >
                        {g.cash < cost
                          ? 'Budget insuffisant'
                          : a.energy < (album ? 60 : 30)
                            ? 'Énergie insuffisante'
                            : 'Publier · ' + money(cost)}
                      </button>
                    </section>
                  </div>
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
                      <p>Une ville par jour, dans l’ordre choisi. Les concerts consomment 22 d’énergie.</p>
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
                      <p>
                        {venueQuote.crowd} / {venueQuote.cap} places par date · {money(venueQuote.fee)} de
                        frais par ville.
                      </p>
                      <div className="row">
                        <b>Recettes prévues</b>
                        <b>{money(venueQuote.income * route.length)}</b>
                      </div>
                      <button
                        className="primary full"
                        disabled={!route.length || venueQuote.fee * route.length > g.cash}
                        onClick={() => {
                          if (act((s) => E.book(s, a.id, route, venue))) R([])
                        }}
                      >
                        Réserver · {money(venueQuote.fee * route.length)}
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
              <div className="store">
                {goals.map(([name, total, fn, prize, dest], i) => {
                  const done = g.goals.includes('m' + i),
                    v = done ? total : Math.min(total, fn(g))
                  return (
                    <section className="panel item" key={i}>
                      <small>
                        Mission 0{i + 1} · +{money(prize)}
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
                        .filter((r) => !r.mine)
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
                                    if (s.events.includes('battle' + s.day) || s.cash < 4000)
                                      throw Error('Défi indisponible.')
                                    s.events.push('battle' + s.day)
                                    s.cash -= 4000
                                    const t = s.team.find((t) => t.id === a.id)!
                                    t.energy -= 10
                                    if (Math.random() * 100 >= chance)
                                      return r.name + ' gagne le duel · −4 000 €'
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
            )}
          </div>
        </main>
      </div>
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
        <button onClick={() => M(true)}>
          <Menu />
          Plus
        </button>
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
        <div className="toast" role="status">
          {msg}
        </div>
      )}
      {modal && (
        <Modal close={() => D('')}>
          {msg.startsWith('Lecture interrompue') && <p role="alert">{msg}</p>}
          {modal === 'offer' && offer && (
            <Contract
              key={offer.id}
              a={offer}
              demo={preview(offer)}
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
              <p>
                Tu diriges un label indépendant avec 500 000 € de départ. Clique sur son nom pour le
                personnaliser.
              </p>
              <h3>01 · Repère un talent</h3>
              <p>
                Chaque écoute crée une nouvelle démo instrumentale selon le style de l’artiste. Appuie sur les
                flèches croisées pour la renouveler. Écoute les extraits, compare son potentiel et négocie sa
                prime contre une part des revenus.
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
              <small>{last.album ? 'Album' : 'Single'} en ligne</small>
              <h2>{last.name}</h2>
              <div className="stats">
                <div>
                  <small>Qualité</small>
                  <b>{last.score}/100</b>
                </div>
                <div>
                  <small>Écoutes</small>
                  <b>{short(last.streams)}</b>
                </div>
                <div>
                  <small>Recettes</small>
                  <b>{money(last.income)}</b>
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
              <button className="secondary full" onClick={() => go('Live Tour')}>
                Jouer ce titre en live <Gamepad2 />
              </button>
            </div>
          )}
          {(modal === 'label' || modal === 'new') && (
            <form
              onSubmit={(e) => {
                e.preventDefault()
                if (!newName.trim()) return
                if (modal === 'new') loadSave(E.fresh(newName.trim()))
                else {
                  commit({ ...g, label: newName.trim() })
                  D('')
                }
              }}
            >
              <small>Identité du label</small>
              <h2>{modal === 'label' ? 'Nom du label' : 'Nouvelle carrière'}</h2>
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
      )}
    </div>
  )
}
export default App
