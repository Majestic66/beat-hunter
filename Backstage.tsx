import React, { useEffect, useRef, useState } from 'react'
import { Game, Track, money, fmt, short } from './engine'
import { Artist } from './roster'
import { Play, Pause, Film, Check, Download } from 'lucide-react'
import * as P from './production'
import { rate, render } from './music'
import './backstage.css'
export function Guests({
  g,
  lead,
  list,
  portrait,
  choose,
  previous,
  demo,
}: {
  g: Game
  lead: Artist
  list: Artist[]
  portrait: (a: Artist) => React.ReactNode
  choose: (o: P.Offer) => void
  previous?: P.Offer
  demo: (a: Artist) => React.ReactNode
}) {
  const [q, Q] = useState(''),
    [id, set] = useState(previous?.id || ''),
    [royalty, R] = useState(previous?.royalty ?? 10),
    [fee, F] = useState(previous?.fee ?? 0),
    [offer, send] = useState(false),
    [filter, S] = useState('Tous'),
    [limit, L] = useState(12)
  const guest = list.find((t) => t.id === id)
  const normalize = (s: string) =>
    s
      .toLowerCase()
      .normalize('NFD')
      .replace(/[\u0300-\u036f]/g, '')
  const matches = list.filter(
    (a) =>
      normalize(a.name + ' ' + a.country + ' ' + a.genre).includes(normalize(q)) &&
      (filter === 'Tous' ||
        (filter === 'Favoris'
          ? g.likes.includes(a.id)
          : filter === 'Réseau'
            ? P.network(g, a.id) > 0
            : a.genre === lead.genre)),
  )
  if (!guest)
    return (
      <div className="casting">
        <small>Studio · {lead.name}</small>
        <h2>Inviter un artiste</h2>
        <p>Une sortie ensemble, sans contrat de label.</p>
        <input
          placeholder="Nom, pays ou genre"
          value={q}
          onChange={(e) => {
            Q(e.target.value)
            L(12)
          }}
        />
        <div className="switch">
          {['Tous', 'Même style', 'Favoris', 'Réseau'].map((n) => (
            <button
              key={n}
              aria-pressed={filter === n}
              onClick={() => {
                S(n)
                L(12)
              }}
            >
              {n}
            </button>
          ))}
        </div>
        {matches.slice(0, limit).map((t) => (
          <button
            key={t.id}
            className="guestRow"
            onClick={() => {
              set(t.id)
              R(10)
              F(P.ask(g, lead, t, 10))
              send(false)
              document.querySelector('dialog')?.scrollTo(0, 0)
            }}
          >
            {portrait(t)}
            <div>
              <strong>{t.name}</strong>
              <p>
                {t.genre} · {short(t.fans)} fans
              </p>
            </div>
            <b>
              {money(P.ask(g, lead, t, 10))}
              <small>+ 10 %</small>
            </b>
          </button>
        ))}
        {!matches.length && <p>Aucun invité dans cette sélection.</p>}
        {limit < matches.length && (
          <button className="secondary full" onClick={() => L(limit + 12)}>
            Voir plus
          </button>
        )}
      </div>
    )
  const asking = P.ask(g, lead, guest, royalty),
    ok = fee >= asking,
    part = 100 - lead.currentContract.royalty - royalty
  return (
    <div className="casting">
      <button className="link" onClick={() => set('')}>
        ← Changer d’invité
      </button>
      <div className="bio">
        {portrait(guest)}
        <div>
          <small>
            {guest.genre} · {guest.country}
          </small>
          <h2>{guest.name}</h2>
          <p>{fmt(guest.fans)} fans</p>
        </div>
      </div>
      {demo(guest)}
      <p>
        {guest.genre === lead.genre ? 'Même style · remise de 8 %. ' : ''}
        {P.network(g, id) > 0 ? 'Fidélité · remise de ' + Math.min(3, P.network(g, id)) * 6 + ' %. ' : ''}
        Cachet payé à la publication.
      </p>
      <label>
        Royalties de l’invité · {royalty} %
        <input
          type="range"
          min="0"
          max="25"
          value={royalty}
          onChange={(e) => {
            R(+e.target.value)
            send(false)
          }}
        />
      </label>
      <label>
        Cachet · {money(fee)}
        <input
          type="range"
          min="1000"
          max="65000"
          step="500"
          value={fee}
          onChange={(e) => {
            F(+e.target.value)
            send(false)
          }}
        />
      </label>
      <p>
        Ton label conserve {part} % des revenus. {lead.name} touche {lead.currentContract.royalty} %.
      </p>
      {offer && (
        <div className="advice">
          {ok
            ? 'Accord trouvé ! Le duo ajoutera une seconde mélodie.'
            : 'Contre-proposition de ' + guest.name + ' · ' + money(asking) + ' et ' + royalty + ' %.'}
        </div>
      )}
      <button
        className="primary full"
        onClick={() => {
          if (!offer) send(true)
          else if (!ok) {
            F(asking)
          } else choose({ id, fee, royalty })
        }}
      >
        {!offer ? 'Envoyer l’offre' : ok ? 'Confirmer le feat' : 'Reprendre la contre-offre'}
        <Check />
      </button>
    </div>
  )
}
type Art = { src: string; x: number; y: number; cols: number; rows: number }
const images = new Map<string, HTMLImageElement>()
function img(src: string) {
  if (!images.has(src)) {
    const im = new Image()
    im.src = src
    images.set(src, im)
  }
  return images.get(src)!
}
export function Clip({
  g,
  t,
  act,
  art,
}: {
  g: Game
  t: Track
  act: (fn: (s: Game) => string) => boolean
  art: (id: string) => Art | undefined
}) {
  const canvas = useRef<HTMLCanvasElement>(null),
    stop = useRef(() => {}),
    [scene, S] = useState(t.clip?.scene ?? 0),
    [palette, C] = useState(t.clip?.palette ?? 0),
    [busy, B] = useState(''),
    [download, D] = useState(''),
    [error, E] = useState('')
  const cost = P.shoots[scene].price
  const lead = g.team.find((a) => a.id === t.artist)!,
    guest = g.team.find((a) => a.id === t.feat) || P.guests.get(t.feat)
  const actors = [lead, ...(guest ? [guest] : [])]
  const sources = actors.map((a) => art(a.id))
  const backdrop = img('/art/' + ['stage', 'city-6', 'city-7'][scene] + '.webp')
  const [, color, shade] = P.palettes[palette]
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  function frame(time: number) {
    const ctx = canvas.current?.getContext('2d')
    if (!ctx) return
    const beat = (time * t.beat.bpm) / 60,
      bar = Math.floor(beat / 4),
      phase = (beat % 4) / 4,
      pulse = reduced ? 0 : Math.pow(1 - (beat % 1), 3)
    const who = bar % actors.length,
      artist = actors[who],
      pic = sources[who]
    ctx.fillStyle = '#090810'
    ctx.fillRect(0, 0, 960, 540)
    if (backdrop.naturalWidth) ctx.drawImage(backdrop, 0, 0, 960, 540)
    ctx.fillStyle = shade + '72'
    ctx.fillRect(0, 0, 960, 540)
    ctx.save()
    ctx.globalCompositeOperation = 'screen'
    for (let i = 0; i < 16; i++) {
      const offset = reduced ? 0 : Math.sin(time + i * 0.6)
      ctx.fillStyle = color + '42'
      ctx.beginPath()
      if (scene === 0) {
        ctx.arc(670, 252, 120 + i * 13 + offset * 9, 0, Math.PI * 2)
        ctx.strokeStyle = color + '66'
        ctx.lineWidth = 2
        ctx.stroke()
      }
      if (scene === 1) ctx.fillRect(i * 68, 370 + offset * 115, 48, 320)
      if (scene === 2) {
        ctx.moveTo(i * 70, 540)
        ctx.lineTo(i * 80 + offset * 330, 0)
        ctx.lineTo(i * 80 + offset * 330 + 14, 0)
        ctx.fill()
      }
    }
    ctx.restore()
    if (pic) {
      const photo = img(pic.src),
        w = photo.naturalWidth / pic.cols,
        h = photo.naturalHeight / pic.rows
      const size = bar % 3 === 2 ? 525 : 390,
        x = bar % 3 === 2 ? 434 : 495,
        y = (540 - size) / 2
      if (w) {
        ctx.save()
        ctx.beginPath()
        if (scene === 0) ctx.arc(x + size / 2, 270, size / 2, 0, 2 * Math.PI)
        else ctx.roundRect(x, y, size, size, scene === 1 ? 10 : 48)
        ctx.clip()
        ctx.drawImage(photo, w * pic.x + 2, h * pic.y + 2, w - 4, h - 4, x, y, size, size)
        ctx.restore()
      }
    }
    const gradient = ctx.createLinearGradient(0, 0, 660, 0)
    gradient.addColorStop(0, '#070612fa')
    gradient.addColorStop(0.64, '#090712cc')
    gradient.addColorStop(1, '#09071a00')
    ctx.fillStyle = gradient
    ctx.fillRect(0, 0, 960, 540)
    ctx.fillStyle = color
    ctx.font = 'bold 20px sans-serif'
    ctx.fillText('BEAT HUNTER   /   ' + String(bar + 1).padStart(2, '0'), 46, 64)
    ctx.fillStyle = 'white'
    ctx.font = 'italic 800 78px "Barlow Condensed", sans-serif'
    ctx.fillText(t.name.toUpperCase(), 42, 252, 435)
    ctx.font = 'bold 29px sans-serif'
    ctx.fillStyle = color
    ctx.fillText(artist.name, 46, 305, 400)
    ctx.fillStyle = 'white'
    ctx.font = 'bold 18px sans-serif'
    ctx.fillText(
      bar === 7 ? g.label : guest ? (who === 0 ? 'FEAT. ' + guest.name : 'AVEC ' + lead.name) : artist.genre,
      46,
      343,
      410,
    )
    for (let i = 0; i < 40; i++) {
      const height = reduced ? 15 : 7 + 22 * Math.abs(Math.sin(i * 0.62 + time * 3)) + pulse * 30
      ctx.fillStyle = i / 40 <= phase ? color : '#ffffff55'
      ctx.fillRect(46 + 9 * i, 474 - height, 5, height)
    }
  }
  useEffect(() => {
    let active = true
    frame(0)
    for (const image of [backdrop, ...sources.map((s) => s && img(s.src))])
      if (image && !image.complete)
        image
          .decode()
          .then(() => {
            if (active) frame(0)
          })
          .catch(() => {})
    return () => {
      active = false
    }
  }, [scene, palette])
  useEffect(() => {
    const hide = () => {
      if (document.hidden) stop.current()
    }
    document.addEventListener('visibilitychange', hide)
    return () => {
      stop.current()
      document.removeEventListener('visibilitychange', hide)
    }
  }, [])
  useEffect(
    () => () => {
      if (download) URL.revokeObjectURL(download)
    },
    [download],
  )
  const mime =
    typeof MediaRecorder !== 'undefined' && typeof HTMLCanvasElement.prototype.captureStream === 'function'
      ? ['video/webm;codecs=vp8,opus', 'video/mp4'].find((m) => MediaRecorder.isTypeSupported(m))
      : null
  async function play(save: boolean) {
    if (busy) {
      stop.current()
      return
    }
    E('')
    B(save ? 'Export en cours' : 'Lecture')
    let raf = 0,
      ended = false,
      rec: MediaRecorder | undefined,
      ctx: AudioContext | undefined,
      stream: MediaStream | undefined
    const close = (complete = false) => {
      if (ended) return
      ended = true
      cancelAnimationFrame(raf)
      if (rec && rec.state !== 'inactive') {
        if (!complete) rec.onstop = null
        rec.stop()
      }
      stream?.getTracks().forEach((t) => t.stop())
      void ctx?.close()
      B('')
    }
    stop.current = () => close()
    try {
      const ac = (ctx = new AudioContext())
      await ac.resume()
      if (ended) return
      const samples = render(t.beat, 8, false),
        buffer = ac.createBuffer(1, samples.length, rate)
      buffer.getChannelData(0).set(samples)
      const source = ac.createBufferSource()
      source.buffer = buffer
      source.connect(ac.destination)
      if (save && mime) {
        const bus = ac.createMediaStreamDestination()
        source.connect(bus)
        stream = canvas.current!.captureStream(30)
        stream.addTrack(bus.stream.getAudioTracks()[0])
        rec = new MediaRecorder(stream, { mimeType: mime, videoBitsPerSecond: 3000000 })
        const chunks: Blob[] = []
        rec.ondataavailable = (e) => {
          if (e.data.size) chunks.push(e.data)
        }
        rec.onstop = () => {
          if (chunks.length) D(URL.createObjectURL(new Blob(chunks, { type: mime })))
          else E('Export indisponible sur ce navigateur.')
        }
        rec.onerror = () => {
          close()
          E('Export interrompu.')
        }
        rec.start()
      }
      const start = ac.currentTime
      source.onended = () => close(true)
      source.start()
      const paint = () => {
        if (!ended) {
          frame(ac.currentTime - start)
          raf = requestAnimationFrame(paint)
        }
      }
      paint()
    } catch {
      close()
      E('Lecture ou export indisponible sur ce navigateur.')
    }
  }
  return (
    <div className="director">
      <small>{t.clip ? 'Clip officiel' : 'Réalisation · Aperçu'}</small>
      <h2>{t.name}</h2>
      <canvas width="960" height="540" ref={canvas} aria-label={'Clip de ' + t.name} />
      <div className="actions">
        <button className="secondary" onClick={() => play(false)}>
          {busy ? <Pause /> : <Play />}
          {busy ? 'Arrêter' : 'Visionner'}
        </button>
        {t.clip && mime && !download && (
          <button disabled={!!busy} className="secondary" onClick={() => play(true)}>
            <Film />
            {busy === 'Export en cours' ? busy : 'Exporter'}
          </button>
        )}
        {download && (
          <a href={download} download={'BeatHunter-' + t.id + (mime?.includes('mp4') ? '.mp4' : '.webm')}>
            <Download /> Télécharger
          </a>
        )}
      </div>
      {error && <p role="alert">{error}</p>}
      {t.clip ? (
        <>
          <h3>
            {fmt(t.clip.views)} vues · {money(t.clip.gain)}
          </h3>
          <p>
            {P.shoots[scene].name} · {P.palettes[palette][0]} · Sorti J{t.clip.day}
          </p>
          <p>
            {g.day - t.clip.day < 6
              ? 'Campagne active jusqu’au jour ' + (t.clip.day + 6)
              : 'Campagne terminée'}
          </p>
        </>
      ) : (
        <>
          <h3>Choisis ta scène</h3>
          {P.shoots.map((v, i) => (
            <button
              disabled={!!busy}
              key={i}
              className="guestRow"
              aria-pressed={scene === i}
              onClick={() => S(i)}
            >
              <div>
                <strong>{v.name}</strong>
                <p>{v.style}</p>
              </div>
              <b>{money(v.price)}</b>
            </button>
          ))}
          <div className="switch">
            {P.palettes.map(([name, color], i) => (
              <button
                disabled={!!busy}
                key={i}
                style={{ color }}
                aria-pressed={palette === i}
                onClick={() => C(i)}
              >
                {name}
              </button>
            ))}
          </div>
          <p>
            Projection · {short(P.expected(t, scene))} vues au lancement. Le clip attire des fans et des
            écoutes pendant 7 jours de jeu. Un seul clip par titre.
          </p>
          <button
            className="primary full"
            disabled={!!busy || cost > g.cash}
            onClick={() => act((s) => P.shoot(s, t.id, scene, palette))}
          >
            {cost > g.cash ? 'Budget insuffisant' : 'Publier le clip · ' + money(cost)}
          </button>
        </>
      )}
    </div>
  )
}
