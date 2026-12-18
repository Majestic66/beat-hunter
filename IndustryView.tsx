import React, { useState } from 'react'
import * as I from './industry'
import { Game, fmt, short, money, Track } from './engine'
import { Beat, compose, styleOf } from './music'
import { rivals } from './world'
import { Play, ArrowUp, Shuffle, Plus, Trash2, ArrowRight } from 'lucide-react'
import './seasons.css'
export type PanelProps = {
  g: Game
  go: (page: string, id?: string) => void
  act: (fn: (g: Game) => string) => boolean
}
export function Mix({ beat }: { beat: Beat }) {
  const s = I.songwriting(beat)
  return (
    <div className="mixScore">
      <b>{s.total}/10</b> Pulsation {s.groove}/4 · Mélodie {s.melody}/4 · Style {s.style}/2
      <p>
        {s.groove < 4
          ? 'Place le kick au départ et cale une basse dessus. Décale la caisse claire.'
          : s.melody < 4
            ? 'Varie les deux moitiés de la mélodie et essaie une note à contretemps.'
            : s.style < 2
              ? 'Vérifie le tempo du genre et évite les pistes vides ou saturées.'
              : 'Bon équilibre. Essaie une autre tonalité pour changer la couleur du morceau.'}
      </p>
    </div>
  )
}
export function Tracklist({
  format,
  sides,
  set,
  title,
  listen,
  beat,
}: {
  format: string
  sides: I.Song[]
  set: (s: I.Song[]) => void
  title: string
  listen: (s: I.Song) => void
  beat: Beat
}) {
  const [edit, pick] = useState(-1)
  function patch(n: number, obj: Partial<I.Song>) {
    set(sides.map((s, i) => (i === n ? { ...s, ...obj } : s)))
  }
  const generate = () => compose(styleOf(beat), crypto.getRandomValues(new Uint32Array(1))[0])
  return (
    <div className="sequence">
      <small>
        {format} · {1 + sides.length} pistes
      </small>
      <p>
        01 · {title || 'Titre principal'} · Le séquenceur pilote cette piste. Les invités figurent sur ce
        titre.
      </p>
      {sides.map((s, i) => (
        <div key={i}>
          <div className="seqLine">
            <button aria-label={'Écouter la piste ' + (i + 2)} onClick={() => listen(s)}>
              <Play />
            </button>
            <input
              aria-label={'Piste ' + (i + 2)}
              value={s.name}
              maxLength={48}
              onChange={(e) => patch(i, { name: e.target.value })}
            />
            <button title="Changer la boucle" onClick={() => patch(i, { beat: generate() })}>
              <Shuffle />
            </button>
            <button
              title="Remonter"
              disabled={!i}
              onClick={() => {
                const l = [...sides]
                l.splice(i - 1, 0, ...l.splice(i, 1))
                set(l)
                pick(-1)
              }}
            >
              <ArrowUp />
            </button>
            <button
              title="Retirer"
              disabled={sides.length <= (format === 'Album' ? 6 : 2)}
              onClick={() => {
                set(sides.filter((_, k) => k !== i))
                pick(-1)
              }}
            >
              <Trash2 />
            </button>
          </div>
          <button className="link" onClick={() => pick(i === edit ? -1 : i)}>
            {i === edit ? 'Fermer' : 'Modifier'} · {s.beat.bpm} BPM
          </button>
          {edit === i && (
            <div>
              {s.beat.rows.map((row, j) => (
                <div key={j} className="miniSteps">
                  {row.map((v, k) => (
                    <button
                      aria-label={['Kick', 'Caisse', 'Charleston', 'Basse', 'Mélodie'][j] + ' ' + (k + 1)}
                      aria-pressed={v}
                      key={k}
                      onClick={() => {
                        const b = structuredClone(s.beat)
                        b.rows[j][k] = !v
                        patch(i, { beat: b })
                      }}
                    />
                  ))}
                </div>
              ))}
              <Mix beat={s.beat} />
            </div>
          )}
        </div>
      ))}
      <button
        className="link"
        disabled={sides.length >= (format === 'EP' ? 5 : 19)}
        onClick={() =>
          set([
            ...sides,
            { name: 'Piste ' + (sides.length + 2) + ' · ' + title.slice(0, 27), beat: generate() },
          ])
        }
      >
        <Plus />
        Ajouter une piste
      </button>
    </div>
  )
}
export function Charts({ g, go, listen }: { g: Game; go: PanelProps['go']; listen: (t: Track) => void }) {
  const [filter, F] = useState(-2),
    x = g.industry ?? I.createIndustry(g),
    chart = I.charts(g)
  const rows = chart.map((t, i) => ({ ...t, rank: i + 1 })).filter((t) => filter === -2 || t.label === filter)
  return (
    <>
      <div className="seasonArt">
        <small>SEMAINE {I.week(g.day)} · CLASSEMENT PROVISOIRE</small>
        <h2>
          BEAT <em>100</em>
        </h2>
        <strong>
          01 · {chart[0].name} — {chart[0].artist}
        </strong>
      </div>
      <div className="panel">
        <div className="row">
          <h3>Top titres</h3>
          <select
            aria-label="Label du classement"
            className="narrow"
            value={filter}
            onChange={(e) => F(+e.target.value)}
          >
            <option value={-2}>Tous les labels</option>
            <option value={-1}>Mon label</option>
            {rivals.map((r, i) => (
              <option key={i} value={i}>
                {r}
              </option>
            ))}
          </select>
        </div>
        <p>
          Écoutes de la semaine en cours. Les projections des autres labels sont simulées. Clôture à la fin du
          jour {I.week(g.day) * 7}.
        </p>
        {filter >= 0 && (
          <div className="advice">
            {I.roster(g, filter)
              .map((a) => a.name)
              .join(' · ')}
            <p>{g.world?.labels[filter].action}</p>
          </div>
        )}
        {!rows.length && (
          <button className="link" onClick={() => go('Studio')}>
            Aucun titre classé · Ouvrir le studio <ArrowRight />
          </button>
        )}
        {rows.map((t) => {
          const prev = x.previous[t.id],
            delta = prev - t.rank
          return (
            <div className={'hitRow ' + (t.mine ? 'ours' : '')} key={t.id}>
              <b>{t.rank}</b>
              <div>
                <strong>{t.name}</strong>
                <p>
                  {t.artist} · {t.mine ? g.label : rivals[t.label]}
                </p>
                {t.mine && x.best[t.id] && (
                  <small>
                    Record #{x.best[t.id]} · {x.weeks[t.id]} sem.
                  </small>
                )}
              </div>
              <span>
                {short(t.plays)}
                <small>{!prev ? 'Entrée' : delta > 0 ? '↑ ' + delta : delta < 0 ? '↓ ' + -delta : '='}</small>
              </span>
              {t.mine && (
                <button
                  className="round"
                  aria-label={'Lire ' + t.name}
                  onClick={() => listen(g.tracks.find((z) => z.id === t.id)!)}
                >
                  <Play />
                </button>
              )}
            </div>
          )
        })}
      </div>
    </>
  )
}
export function Agenda({ g, go }: Pick<PanelProps, 'g' | 'go'>) {
  const [offset, set] = useState(0)
  return (
    <>
      <div className="seasonArt calendar">
        <small>CALENDRIER DU LABEL</small>
        <h2>
          Saison <em>{I.season(g.day)}</em>
        </h2>
        <strong>Journée {((g.day - 1) % 30) + 1} sur 30</strong>
      </div>
      <div className="panel">
        <div className="row">
          <button disabled={!offset} className="secondary" onClick={() => set(offset - 7)}>
            − 7 j
          </button>
          <h3>
            J{g.day + offset} – J{g.day + offset + 6}
          </h3>
          <button className="secondary" onClick={() => set(offset + 7)}>
            + 7 j
          </button>
        </div>
        {Array.from({ length: 7 }, (_, i) => g.day + i + offset).map((d) => {
          const events: string[][] = []
          const project = g.projects?.active
          if (project?.start + 3 === d && project.choice === 'open')
            events.push(['Projet · choix du partenariat', 'Messages', project.id])
          if (project?.start + 6 === d) events.push(['Projet · dernier jour', 'Accueil'])
          for (const r of g.agenda?.open || [])
            if (r.due === d)
              events.push([
                r.phase === 'accepted' ? 'Promesse à tenir' : 'Réponse attendue',
                'Messages',
                r.from,
              ])
          if (g.memories?.lesson?.due === d) events.push(['Bilan de la résidence', 'Awards'])
          for (const e of g.memories?.echoes || [])
            if (e.day === d) events.push(['Conversation privée', 'Accueil'])
          if (g.rollout && g.rollout.start + 3 === d) events.push(['Sortie annoncée', 'Studio', g.rollout.id])
          if (g.journal?.pending?.due === d) events.push(['Promesse · bilan', 'Accueil'])
          if (g.empire?.festival?.date === d) events.push([g.empire.festival.name, 'Empire'])
          if (g.life?.story?.day === d) events.push(['Bilan de l’interview', 'BeatFeed'])
          if (g.life?.sponsor?.until === d) events.push(['Dernier jour · ' + g.life.sponsor.name, 'Messages'])
          if (d % 30 === 0) events.push(['Beat Awards · clôture', 'Awards'])
          if (d % 7 === 0) events.push(['Clôture du BEAT 100', 'BEAT 100'])
          if (d % 3 === 0) events.push(['Proposition si contrat actif', 'Accueil'])

          for (const a of g.team)
            if (a.until === d) events.push(['Dernier jour · ' + a.name, 'Artistes', a.id])
          for (const b of g.bookings)
            if (b.day === d)
              events.push([
                b.city + ' · ' + g.team.find((a) => a.id === b.artist)?.name,
                'Tournées',
                b.artist,
              ])
          return (
            <div className="hitRow" key={d}>
              <b>J{d}</b>
              <div>
                {events.length ? (
                  events.map(([text, page, id], i) => (
                    <button className="link" key={i} onClick={() => go(page, id)}>
                      {text} <ArrowRight />
                    </button>
                  ))
                ) : (
                  <p>Journée libre</p>
                )}
              </div>
            </div>
          )
        })}
      </div>
    </>
  )
}
export function Accounts({ g }: { g: Game }) {
  const [span, set] = useState(7),
    x = g.industry ?? I.createIndustry(g),
    lines = x.ledger.filter((l) => l.day > g.day - span)
  const inc = lines.reduce((n, e) => n + e.inflow, 0),
    out = lines.reduce((n, e) => n + e.out, 0)
  const csv = [
    'Jour;Opération;Entrées;Sorties;Solde',
    ...x.ledger.map((l) =>
      [l.day, '" ' + l.name.replaceAll('"', '""') + '"', l.inflow, l.out, l.balance].join(';'),
    ),
  ].join('\n')
  return (
    <section className="panel ledger">
      <div className="row">
        <h3>Trésorerie</h3>
        <select className="narrow" aria-label="Période" value={span} onChange={(e) => set(+e.target.value)}>
          <option value={7}>7 jours</option>
          <option value={30}>30 jours</option>
        </select>
      </div>
      <div className="stats">
        <div>
          <small>Entrées</small>
          <b>{short(inc)} €</b>
        </div>
        <div>
          <small>Sorties</small>
          <b>{short(out)} €</b>
        </div>
        <div>
          <small>Net</small>
          <b>{short(inc - out)} €</b>
        </div>
      </div>
      <p>
        Depuis le début du suivi · {money(x.opening)} + {money(x.earned)} − {money(x.spent)} = {money(g.cash)}
      </p>
      <details>
        <summary>Journal des opérations · {lines.length}</summary>
        {lines.map((l, i) => (
          <div className="hitRow" key={i}>
            <b>J{l.day}</b>
            <div>
              {l.name}
              <p>Solde · {money(l.balance)}</p>
            </div>
            <span>
              +{money(l.inflow)}
              <p>−{money(l.out)}</p>
            </span>
          </div>
        ))}
      </details>
      <a
        className="link"
        download="BeatHunter-Finances.csv"
        href={'data:text/csv;charset=utf-8,' + encodeURIComponent('\ufeff' + csv)}
      >
        Exporter les 500 dernières opérations
      </a>
    </section>
  )
}
