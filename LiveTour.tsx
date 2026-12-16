import React, { useEffect, useRef, useState } from 'react'
import {
  ArrowRight,
  Star,
  Play,
  Trophy,
  LockKeyhole,
  X,
  RotateCcw,
  Disc3,
  MapPin,
  AudioLines,
  Guitar,
  Gamepad2,
} from 'lucide-react'
import { Game, money, fmt } from './engine'
import { Beat } from './music'
import {
  venues,
  awards,
  best,
  stars,
  unlocked,
  festivalBeat,
  destination,
  finishSet,
  feePerStar,
  fanReward,
  chart,
  session,
} from './live'
import * as audio from './sound'
import './tour.css'

type Props = { g: Game; go: (page: string) => void; act: (fn: (state: Game) => string) => boolean }
const two = (n: number) => String(n).padStart(2, '0')
const art = (id: number) =>
  ({ '--cover': 'url(/art/city-' + id + '.webp)', '--tint': venues[id].color }) as React.CSSProperties
function Rating({ score }: { score: number }) {
  return (
    <span className="ratingStars" aria-label={awards(score) + ' étoiles sur 3'}>
      {[0, 1, 2].map((n) => (
        <Star key={n} className={n < awards(score) ? 'won' : ''} fill="currentColor" />
      ))}
    </span>
  )
}
export function TicketLink({ g, go }: Pick<Props, 'g' | 'go'>) {
  const i = destination(g),
    v = venues[i]
  return (
    <button className="tourPass" style={art(i)} onClick={() => go('Live Tour')}>
      <div className="tourStub">
        <Gamepad2 />
        <b>LIVE TOUR</b>
      </div>
      <div className="tourPassCity">
        <span>{two(i + 1)} / 08</span>
        <strong>{v.city}</strong>
      </div>
      <div className="tourPassRecord">
        <Star fill="currentColor" />
        {stars(g)} / 24
      </div>
      <span className="tourPlay">
        {stars(g) ? 'Continuer' : 'Jouer'} <ArrowRight />
      </span>
    </button>
  )
}

type Result = ReturnType<typeof finishSet> & { score: number; perfect: number; combo: number; count: number }
type Show = { i: number; id: string; beat: Beat; name: string }
const keyboard = ['d', 'f', 'j']
const words = ['Basse', 'Caisse', 'Mélodie']
const icons = [Guitar, Disc3, AudioLines]
function Stage({
  show,
  close,
  complete,
  replay,
  next,
  hasNext,
}: {
  show: Show
  close: () => void
  complete: (score: number) => ReturnType<typeof finishSet>
  replay: () => void
  next: () => void
  hasNext: boolean
}) {
  const dlg = useRef<HTMLDialogElement>(null)
  const field = useRef<HTMLDivElement>(null),
    progress = useRef<HTMLDivElement>(null),
    clock = useRef(0)
  const scoreText = useRef<HTMLElement>(null),
    combo = useRef<HTMLElement>(null),
    punch = useRef<HTMLSpanElement>(null)
  const [result, setResult] = useState<Result | null>(null),
    [error, setError] = useState(false)
  const { i, beat } = show,
    v = venues[i],
    duration = (16 * 8 * 15) / beat.bpm + 0.33
  const [cues] = useState(() => chart(i, beat))
  const [game] = useState(() => session(cues, i))
  const live = useRef(false),
    lastTap = useRef([-1, -1, -1])
  function update() {
    if (combo.current) combo.current.textContent = '×' + game.run.combo
    if (scoreText.current) scoreText.current.textContent = String(game.run.hits) + ' / ' + cues.length
  }
  function flash(label: string, ok: boolean) {
    if (!punch.current) return
    punch.current.textContent = label
    punch.current.dataset.good = String(ok)
    punch.current.getAnimations().forEach((a) => a.cancel())
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches)
      punch.current.animate(
        [
          { opacity: 0.55, transform: 'scale(.86)' },
          { opacity: 1, transform: 'scale(1.09)' },
          { opacity: 1, transform: 'scale(1)' },
        ],
        { duration: 210 },
      )
  }
  function tap(lane: number) {
    if (!live.current || clock.current - lastTap.current[lane] < 0.085) return
    lastTap.current[lane] = clock.current
    const grade = game.hit(lane, clock.current)
    flash(
      grade === 2
        ? 'Parfait !'
        : grade === 1
          ? 'Bien !'
          : clock.current < cues[0].at - 0.21
            ? 'Prépare-toi'
            : 'Décalé',
      !!grade,
    )
    const pad = field.current?.querySelectorAll('button')[lane]
    if (pad)
      pad.animate(
        [
          { background: 'var(--pad)', color: '#171720' },
          { background: '#191820', color: 'var(--pad)' },
        ],
        { duration: 160 },
      )
    update()
  }
  useEffect(() => {
    const el = dlg.current!
    el.showModal()
    const key = (e: KeyboardEvent) => {
      const lane = keyboard.indexOf(e.key.toLowerCase())
      if (lane === -1 || e.altKey || e.ctrlKey || e.metaKey || e.repeat) return
      e.preventDefault()
      tap(lane)
    }
    let finished = false
    const hide = () => {
      if (document.hidden && !finished) close()
    }
    window.addEventListener('keydown', key)
    document.addEventListener('visibilitychange', hide)
    const board = field.current!
    const notes = [...board.querySelectorAll<HTMLElement>('.cue')]
    let height = 0
    const resize = () => {
      height = board.querySelector('.highway')!.clientHeight
    }
    const ro = new ResizeObserver(resize)
    ro.observe(board)
    resize()
    function frame(n: number, part: number) {
      const t = part * duration
      if (t < clock.current - 0.4) {
        live.current = false
        audio.stop()
        setError(true)
        return
      }
      clock.current = t
      const missed = game.run.misses
      game.expire(t)
      if (game.run.misses > missed) {
        flash('Manqué', false)
        update()
      }
      if (progress.current) progress.current.style.transform = 'scaleX(' + part + ')'
      const travel = 1.6 - i * 0.068
      for (let j = 0; j < cues.length; j++) {
        const delta = cues[j].at - t
        if (game.done.has(j) || delta > travel) {
          notes[j].hidden = true
          continue
        }
        notes[j].hidden = false
        notes[j].style.transform = 'translate3d(-50%,' + Math.round((-height * delta) / travel) + 'px,0)'
      }
    }
    const fail = () => {
      live.current = false
      setError(true)
    }
    try {
      audio.play(beat, 'track', {
        step: frame,
        ready: () => {
          live.current = true
        },
        end: () => {
          if (!live.current) return
          live.current = false
          if (clock.current < duration - 0.6) {
            fail()
            return
          }
          finished = true
          const score = game.score()
          const earned = complete(score)
          setResult({
            ...earned,
            score,
            perfect: game.run.perfect,
            combo: game.run.maxCombo,
            count: cues.length,
          })
        },
        fail,
      })
    } catch {
      fail()
    }
    return () => {
      live.current = false
      el.close()
      ro.disconnect()
      window.removeEventListener('keydown', key)
      document.removeEventListener('visibilitychange', hide)
      audio.stop()
    }
  }, [])
  return (
    <dialog ref={dlg} onCancel={close} className="gig" style={art(i)} aria-label={'Concert à ' + v.city}>
      <div className="gigInner">
        <div className="gigHeader">
          <div>
            <small>
              {v.city} · {beat.bpm} BPM
            </small>
            <h3>{show.name}</h3>
          </div>
          <button className="round" onClick={close} aria-label="Quitter le concert">
            <X />
          </button>
        </div>
        {error ? (
          <div className="gigReport">
            <h2>Concert interrompu</h2>
            <p>Tu peux recommencer sans perdre de points.</p>
            <button className="primary" onClick={replay}>
              Relancer
            </button>
          </div>
        ) : result ? (
          <div className="gigReport">
            <small>
              {result.score > result.prev
                ? 'Nouveau record'
                : result.score >= 50
                  ? 'Concert réussi'
                  : 'Encore un essai ?'}
            </small>
            <Rating score={result.score} />
            <h2>
              {result.score}
              <em>%</em>
            </h2>
            <p>
              {result.perfect} parfaits sur {result.count} notes · Meilleure série ×{result.combo}
            </p>
            {result.amount > 0 && (
              <b>
                +{money(result.amount)} · +{result.earned * 2} de réputation
              </b>
            )}
            {result.newFans > 0 && (
              <b>
                +{fmt(result.newFans)} fans · +{fmt(result.newFans * 8)} écoutes
              </b>
            )}
            <p>
              {result.score < 50
                ? 'Vise 50 % pour gagner une étoile.'
                : result.score < 75
                  ? 'À 75 %, tu décroches la deuxième étoile.'
                  : result.score < 92
                    ? 'À 92 %, les trois étoiles sont à toi.'
                    : 'Trois étoiles, la salle est conquise !'}
            </p>
            <div className="actions">
              <button className="secondary" onClick={replay}>
                <RotateCcw /> Rejouer
              </button>
              <button className="primary" onClick={hasNext ? next : close}>
                {hasNext ? venues[i + 1].city : 'Retour'} <ArrowRight />
              </button>
            </div>
          </div>
        ) : (
          <>
            <div className="gigProgress">
              <div ref={progress} />
            </div>
            <div className="gigNumbers">
              <div>
                <small>Notes</small>
                <b ref={scoreText}>0 / {cues.length}</b>
              </div>
              <span ref={punch}>En rythme !</span>
              <div>
                <small>Série</small>
                <b ref={combo}>×0</b>
              </div>
            </div>
            <div className="gigField" ref={field}>
              <div className="highway">
                {[0, 1, 2].map((n) => (
                  <div key={n} className={'rail tone' + n} />
                ))}
                {cues.map((cue, j) => (
                  <div
                    hidden
                    key={j}
                    className={'cue tone' + cue.lane}
                    style={{ left: ((cue.lane + 0.5) * 100) / 3 + '%' }}
                  />
                ))}
              </div>
              <div className="gigPads">
                {icons.map((Icon, k) => (
                  <button
                    key={k}
                    className={'tone' + k}
                    onPointerDown={(e) => {
                      e.preventDefault()
                      tap(k)
                    }}
                    onClick={(e) => {
                      if (!e.detail) tap(k)
                    }}
                    aria-label={words[k]}
                  >
                    <Icon />
                    <b>{keyboard[k].toUpperCase()}</b>
                  </button>
                ))}
              </div>
            </div>
            <p className="gigHint">Touche la case quand la note franchit la ligne.</p>
          </>
        )}
      </div>
    </dialog>
  )
}

export function LiveTour({ g, act, go }: Props) {
  const [i, choose] = useState(() => destination(g)),
    [trackId, setTrack] = useState(g.tracks[0]?.id || '')
  const [show, start] = useState<Show | null>(null),
    [attempt, again] = useState(0)
  const catalog = g.tracks.filter((t) => g.team.some((a) => a.id === t.artist))
  const song = catalog.find((t) => t.id === trackId)
  const beat = song?.beat || festivalBeat(i),
    v = venues[i]
  const count = stars(g)
  const open = (num: number) => {
    choose(num)
    window.scrollTo({ top: 0, behavior: 'instant' })
  }
  const play = () => {
    start({ beat, i, id: song?.id || '', name: song?.name || v.title })
    again((n) => n + 1)
  }
  const earned = g.events.includes('showcase:' + i)
  return (
    <div className="tour">
      <div className="tourHead" style={art(i)}>
        <div>
          <small>
            <MapPin /> Étape {two(i + 1)} / 08 · {v.title}
          </small>
          <h2>{v.city}</h2>
          <div className="tourBest">
            <Rating score={best(g, i)} />
            Record · {best(g, i)} %
          </div>
        </div>
        <div className="tourStamp">
          <Trophy />
          {count} / 24
        </div>
      </div>
      <div className="tourBoard">
        <section className="panel soundcheck">
          <h3>Choisis ton morceau</h3>
          <select
            aria-label="Morceau du concert"
            value={song?.id || ''}
            onChange={(e) => setTrack(e.target.value)}
          >
            <option value="">
              Invité · {v.title} · {v.style}
            </option>
            {catalog.map((t) => (
              <option key={t.id} value={t.id}>
                {g.team.find((a) => a.id === t.artist)?.name} · {t.name}
              </option>
            ))}
          </select>
          <div className="gigMeta">
            <span>
              <AudioLines />
              {beat.bpm} BPM
            </span>
            <span>{chart(i, beat).length} notes</span>
            <span>{Math.ceil(1920 / beat.bpm + 0.33)} s</span>
          </div>
          <p>
            Les notes descendent sur trois pistes. Touche les cases au passage de la ligne ou utilise les
            touches <b>D</b>, <b>F</b> et <b>J</b>.
          </p>
          <button className="primary full" onClick={play}>
            <Play fill="currentColor" />
            Jouer à {v.city}
          </button>
          <div className="payoff">
            <b>
              <Star /> {money(feePerStar(i))} par nouvelle étoile
            </b>
            <p>
              Atteins 50, 75 puis 92 %. Chaque étoile gagnée augmente tes futures recettes de tournée de 1 %.
            </p>
            <b>
              <Disc3 />{' '}
              {earned ? 'Bonus du catalogue obtenu' : 'Bonus du catalogue · +' + fmt(fanReward(i)) + ' fans'}
            </b>
            <p>
              {earned
                ? 'Ton morceau a déjà conquis cette ville.'
                : 'Décroche au moins une étoile avec une de tes sorties. Bonus unique par ville.'}
            </p>
            {!catalog.length && (
              <button className="link" onClick={() => go(g.team.length ? 'Studio' : 'Explorer')}>
                {g.team.length ? 'Créer un morceau' : 'Signer un artiste'}
                <ArrowRight />
              </button>
            )}
          </div>
        </section>
        <section className="itinerary">
          <div className="row">
            <h3>Les huit scènes</h3>
            <span>Billetterie +{count} %</span>
          </div>
          <p>
            {count === 24
              ? 'Toutes les scènes sont au maximum. Bats tes records avec un nouveau titre.'
              : 'Une étoile suffit pour ouvrir la ville suivante.'}
          </p>
          <div>
            {venues.map((stage, k) => (
              <button
                key={stage.city}
                disabled={!unlocked(g, k)}
                style={art(k)}
                aria-pressed={i === k}
                onClick={() => open(k)}
              >
                <span>{two(k + 1)}</span>
                {!unlocked(g, k) ? <LockKeyhole /> : <Rating score={best(g, k)} />}
                <strong>{stage.city}</strong>
              </button>
            ))}
          </div>
        </section>
      </div>
      {show && (
        <React.Fragment key={attempt}>
          <Stage
            show={show}
            close={() => start(null)}
            replay={play}
            hasNext={unlocked(g, i + 1)}
            next={() => {
              start(null)
              open(i + 1)
            }}
            complete={(score) => {
              let result: ReturnType<typeof finishSet>
              act((state) => {
                result = finishSet(state, show.i, score, show.id)
                return (
                  show.name +
                  ' à ' +
                  v.city +
                  ' · ' +
                  score +
                  ' %' +
                  (result.amount ? ' · +' + money(result.amount) : '')
                )
              })
              return result!
            }}
          />
        </React.Fragment>
      )}
    </div>
  )
}
