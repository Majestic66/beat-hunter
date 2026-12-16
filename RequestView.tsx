import React from 'react'
import { MessagesSquare, ArrowRight } from 'lucide-react'
import { delegated, achieved, answerRequest, goal, goals, Request, reward } from './initiatives'
import type { PanelProps } from './IndustryView'
import { threads } from './threads'
export function RequestOverview({ g, go }: Pick<PanelProps, 'g' | 'go'>) {
  if (!g.agenda?.open.length) return null
  const contacts = threads(g)
  return (
    <section className="rqOverview">
      <small>
        <MessagesSquare size={15} /> Dans ta boîte · {g.agenda.open.length}
      </small>
      {g.agenda.open.map((r) => (
        <button key={r.from} onClick={() => go('Messages', r.from)}>
          <div>
            <b>{contacts.find((x) => x.id === r.from)?.name}</b>
            <span>
              {goal(g, r)} · {g.team.find((a) => a.id === r.artist)?.name}
            </span>
          </div>
          <strong>
            {achieved(g, r) ? 'Réussi' : r.phase === 'accepted' ? 'Avant la fin du J' + r.due : 'Aujourd’hui'}
          </strong>
          <ArrowRight size={16} />
        </button>
      ))}
    </section>
  )
}
export function RequestCard({ g, r, act, go }: PanelProps & { r: Request }) {
  const send = (action: Parameters<typeof answerRequest>[3]) =>
    act((s) => answerRequest(s, r.from, r.created, action))
  const done = achieved(g, r),
    agreed = r.phase === 'accepted'
  const name = g.team.find((a) => a.id === r.artist)?.name
  return (
    <section className="rqCard">
      <small>
        {done
          ? 'Objectif atteint'
          : agreed
            ? 'Parole donnée · J' + r.due + ' inclus'
            : r.phase === 'counter'
              ? 'Compromis · Ce soir'
              : 'Réponse attendue ce soir'}
      </small>
      <h3>{goal(g, r)}</h3>
      <p>
        {name} · +{reward(r)} fans · +6 confiance et moral
      </p>
      {done ? (
        <button onClick={() => send('claim')}>Confirmer la réussite</button>
      ) : agreed ? (
        <>
          {!r.delayed && <button onClick={() => send('delay')}>Demander deux jours de plus</button>}
          <p>En cas d’échec · −7 confiance et moral</p>
          <button onClick={() => go(goals[r.kind][1], r.artist)}>
            Aller à {goals[r.kind][1]} <ArrowRight size={15} />
          </button>
        </>
      ) : (
        <>
          <p>
            {delegated(g)
              ? 'Sans réponse, ton manager déclinera sans pénalité.'
              : 'Silence · −2 confiance et moral. Refus sans pénalité.'}
          </p>
          <button onClick={() => send('accept')}>
            Je m’engage d’ici au J
            {Math.min(g.day + (r.phase === 'counter' ? 4 : 3), g.team.find((a) => a.id === r.artist).until)}
          </button>
          <div>
            {!r.asked && <button onClick={() => send('why')}>Pourquoi ?</button>}
            {r.phase === 'open' && <button onClick={() => send('counter')}>Négocier</button>}
            <button onClick={() => send('decline')}>Refuser</button>
          </div>
        </>
      )}
    </section>
  )
}
