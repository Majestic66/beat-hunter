import React, { useState } from 'react'
import { Award, ChevronRight, LockKeyhole, Trophy } from 'lucide-react'
import * as H from './honors'
import * as I from './industry'
import * as E from './engine'
import type { PanelProps } from './IndustryView'
import { TrophyRoom } from './Career'
const themes = ['Éclipse', 'Vagues', 'Signal']
export function Sleeve({ title, artist, n }: { title: string; artist: string; n: number }) {
  return (
    <div className={'sleeve theme' + Math.floor(n / 3) + ' hue' + (n % 3)}>
      <i />
      <small>{artist}</small>
      <b>{title}</b>
    </div>
  )
}
export function CoverStudio({
  name,
  artist,
  n,
  set,
}: {
  name: string
  artist: string
  n: number
  set: (n: number) => void
}) {
  return (
    <details className="covers">
      <summary>Créer la pochette · {themes[Math.floor(n / 3)]}</summary>
      <Sleeve artist={artist} title={name || 'Sans titre'} n={n} />
      <div className="switch">
        {themes.map((t, i) => (
          <button key={i} aria-pressed={i === Math.floor(n / 3)} onClick={() => set(i * 3 + (n % 3))}>
            {t}
          </button>
        ))}
      </div>
      <div className="switch">
        {['Acide', 'Iris', 'Corail'].map((t, i) => (
          <button key={i} aria-pressed={i === n % 3} onClick={() => set(n - (n % 3) + i)}>
            {t}
          </button>
        ))}
      </div>
    </details>
  )
}
export function HonorsView({ g, go, act }: PanelProps) {
  const [tab, set] = useState(0),
    [index, F] = useState(0),
    [revealed, R] = useState(0)
  const awards = g.honors?.awards || [],
    event = awards[index],
    season = I.season(g.day)
  return (
    <>
      <div className="seasonArt gold">
        <small>
          {H.modes[g.honors?.mode || 0]} · Saison {season}
        </small>
        <h2>
          Beat <em>Awards</em>
        </h2>
        <strong>
          {awards.reduce((n, a) => n + a.winners.filter((t) => t.mine).length, 0)} trophées · Prochaine
          cérémonie à la clôture du jour {season * 30}
        </strong>
        {g.honors?.score !== undefined && <p>Score des 100 jours · {E.fmt(g.honors.score)}</p>}
      </div>
      <div className="seasonNav">
        {['Cérémonie', 'Défis', 'Musée', 'Pochettes'].map((t, i) => (
          <button key={t} aria-pressed={i === tab} onClick={() => set(i)}>
            {t}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <div className="split">
          <section className="panel bureau">
            <h3>Nominations de la saison</h3>
            <p>
              Note du titre + 1 point par tranche de 30 000 écoutes ou vues, jusqu’à 14 points. Chaque
              victoire rapporte 15 000 € et 10 de réputation.
            </p>
            {H.ballot(g).map((b) => (
              <div key={b.name} className="hitRow">
                <Trophy />
                <div>
                  <b>{b.name}</b>
                  <p>{b.entry || 'Pas encore de candidat'}</p>
                </div>
                <span>
                  {b.points} / {b.min}
                </span>
              </div>
            ))}
            <button className="link" onClick={() => go('Studio')}>
              Enregistrer un titre
              <ChevronRight />
            </button>
          </section>
          <section className="panel gala">
            {event ? (
              <>
                <select
                  aria-label="Édition"
                  value={index}
                  onChange={(e) => {
                    F(+e.target.value)
                    R(0)
                  }}
                >
                  {awards.map((a, i) => (
                    <option key={i} value={i}>
                      Saison {a.season}
                    </option>
                  ))}
                </select>
                <Award className="cup" />
                <h3>Le prix revient à…</h3>
                {event.winners.slice(0, revealed).map((t) => (
                  <div className="prize" key={t.name}>
                    <small>
                      {t.name}
                      {t.mine ? ' · ' + g.label : ''}
                    </small>
                    <strong>{t.entry}</strong>
                  </div>
                ))}
                {revealed < 4 ? (
                  <button className="primary full" onClick={() => R(revealed + 1)}>
                    Ouvrir · {event.winners[revealed].name}
                  </button>
                ) : (
                  <button className="link" onClick={() => R(0)}>
                    Revoir la cérémonie
                  </button>
                )}
              </>
            ) : (
              <>
                <Award className="cup" />
                <h3>Rendez-vous à la fin de la saison</h3>
                <p>
                  Le jury remet les prix au passage au jour {season * 30 + 1}. Les gains sont versés
                  automatiquement.
                </p>
              </>
            )}
          </section>
        </div>
      )}
      {tab === 1 && (
        <div className="store">
          {H.tasks.map(([name, desc, ok], i) => (
            <section key={name} className="panel item">
              <small>Défi · +12 000 €</small>
              <h3>{name}</h3>
              <p>{desc}</p>
              <button
                className="secondary"
                disabled={!ok(g) || g.events.includes('quest' + i)}
                onClick={() => act((s) => H.collect(s, i))}
              >
                {g.events.includes('quest' + i) ? 'Obtenu' : ok(g) ? 'Récupérer' : 'En cours'}
              </button>
            </section>
          ))}
        </div>
      )}
      {tab === 2 && (
        <>
          <TrophyRoom g={g} go={go} />
          <section className="panel">
            <h3>Succès secrets</h3>
            {H.hidden.map(([n, d], i) =>
              g.honors?.unlocked.includes(n) ? (
                <div className="hitRow" key={i}>
                  <Trophy />
                  {n} · {d}
                </div>
              ) : (
                <div className="hitRow" key={i}>
                  <LockKeyhole />
                  Secret 0{i + 1}
                </div>
              ),
            )}
          </section>
        </>
      )}
      {tab === 3 && (
        <div className="store">
          {!g.tracks.length && (
            <button className="secondary" onClick={() => go('Studio')}>
              Créer ma première sortie
            </button>
          )}
          {g.tracks
            .filter((t) => !t.release || t.position === 1)
            .map((t) => (
              <section className="panel" key={t.id}>
                <Sleeve
                  title={t.name}
                  artist={g.team.find((a) => a.id === t.artist)?.name || g.label}
                  n={g.honors?.covers[t.id] || 0}
                />
                <h3>{t.name}</h3>
                {g.tracks
                  .filter((s) => s.id === t.id || s.release === t.id)
                  .map((s) => (
                    <p key={s.id}>
                      {s.position || 1} · {s.name} · {E.short(s.streams)}
                    </p>
                  ))}
              </section>
            ))}
        </div>
      )}
    </>
  )
}
