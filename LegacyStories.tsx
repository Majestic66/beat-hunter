import React from 'react'
import * as L from './legacy'
import * as D from './dynasty'
import { themes } from './episodes'
import type { PanelProps } from './IndustryView'
export function Echoes({ g, act, go, contact }: PanelProps & { contact: string }) {
  return (
    <>
      {g.memories?.echoes
        .filter((e) => e.artist === contact && e.day <= g.day)
        .map((e) => {
          const a = g.team.find((t) => t.id === e.artist)
          return (
            <section className="panel bureau intimate" key={e.artist + e.day}>
              <small>EN PRIVÉ · JUSQU’AU J{Math.min(e.day + 3, a.until)}</small>
              <h3>
                {a.name} · {themes[e.kind]}
              </h3>
              <p>« {L.words(e)} »</p>
              {L.options[e.outcome].map(([label, price], i) => (
                <button
                  key={i}
                  className="secondary full"
                  disabled={g.cash < price}
                  onClick={() => act((s) => L.respond(s, e.artist, e.day, i as 0 | 1))}
                >
                  {label}
                </button>
              ))}
              <button className="link" onClick={() => go('Artistes', a.id)}>
                Voir sa fiche →
              </button>
            </section>
          )
        })}
    </>
  )
}
export function StudioLegacy({ g, go, act }: PanelProps) {
  const old = g.team.filter((a) => D.retired(g, a.id)),
    l = g.memories?.lesson
  if (!old.length) return null
  const eligible = g.team.filter((a) => a.until >= g.day + 7 && !g.memories?.trained.includes(a.id))
  return (
    <section className="panel bureau intimate">
      <small>TRANSMISSION · {old.length} LÉGENDE(S)</small>
      {l ? (
        <>
          <h3>
            {g.team.find((a) => a.id === l.mentor).name} × {g.team.find((a) => a.id === l.student).name}
          </h3>
          <p>
            {g.tracks.slice(0, g.tracks.length - l.start).some((t) => t.artist === l.student)
              ? 'Titre enregistré. Bilan J' + l.due
              : 'Publie un titre avant le passage au J' + l.due + '.'}
          </p>
          <button className="link" onClick={() => go('Studio', l.student)}>
            Ouvrir le studio →
          </button>
        </>
      ) : (
        <>
          <h3>Passer le flambeau</h3>
          <p>
            Choisis un artiste retraité et son élève. Publie un titre avec l’élève en sept jours pour gagner 2
            000 fans et 4 points de potentiel, plafonné à 100. Une réussite par élève.
          </p>
          {old.map((a) => (
            <details key={a.id}>
              <summary>
                {a.name} · retraite J{g.dynasty.retired[a.id]}
              </summary>
              <p>
                {a.shows} concerts · {g.tracks.filter((t) => t.artist === a.id).length} titres
              </p>
              {!eligible.length && <p>Il faut un élève disponible pour sept jours.</p>}
              {eligible.map((t) => (
                <button
                  key={t.id}
                  disabled={g.cash < 5000}
                  className="secondary full"
                  onClick={() => act((s) => L.mentor(s, a.id, t.id))}
                >
                  Accompagner {t.name} · 5 000 €
                </button>
              ))}
            </details>
          ))}
        </>
      )}
    </section>
  )
}
