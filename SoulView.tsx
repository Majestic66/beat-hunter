import React from 'react'
import * as V from './soul'
import * as E from './engine'
import type { PanelProps } from './IndustryView'
export function Offers({ g, act }: PanelProps) {
  const bids = V.bids(g)
  return (
    <section className="panel bureau">
      <small>MARCHÉ · SEMAINE {Math.ceil(g.day / 7)}</small>
      <h3>Offres directes</h3>
      <p>
        Les montants évoluent avec les budgets et les performances. Une vente par rival et par semaine. Ton
        catalogue reste au label.
      </p>
      {!bids.length && <p>Il faut deux contrats actifs et un artiste sans engagement en cours.</p>}
      {bids.map((b) => (
        <div key={b.i} className="hitRow">
          <div>
            <strong>{b.a.name}</strong>
            <p>
              {b.name} · {V.styles[b.i]}
            </p>
          </div>
          <button
            className="link"
            onClick={() => {
              if (confirm('Céder ' + b.a.name + ' à ' + b.name + ' pour ' + E.money(b.price) + ' ?'))
                act((s) => V.deal(s, b.i, b.a.id, b.price))
            }}
          >
            {E.money(b.price)} →
          </button>
        </div>
      ))}
    </section>
  )
}
export function Story({
  contact,
  g,
  act,
  go,
  portrait,
}: PanelProps & { contact: string; portrait: (a: E.Game['team'][number]) => React.ReactNode }) {
  const item = V.nextStory(g),
    p = g.journal?.pending,
    history = (g.journal?.entries || []).filter((t) =>
      t.includes(g.team.find((a) => a.id === contact)?.name || '???'),
    )
  const a = item?.a || g.team.find((t) => t.id === p?.id)
  if (a?.id !== contact && !history.length) return null
  return (
    <section className="panel bureau intimate">
      {a?.id === contact && a && (
        <div className="trade">
          {portrait(a)}
          <div>
            <small>EN PRIVÉ · {a.name}</small>
            <h3>{item?.lines[0] || 'Parole donnée'}</h3>
          </div>
        </div>
      )}
      {a?.id === contact && item && (
        <>
          <p>« {item.lines[1]} »</p>
          <p>
            {V.objectives[item.k]} d’ici au bilan J{g.day + 3} · +12 confiance et 1 800 fans en cas de
            réussite, −6 confiance en cas d’échec.
          </p>
          <button className="primary full" onClick={() => act((s) => V.answer(s, true))}>
            {item.lines[2]}
          </button>
          <button
            className="secondary full"
            disabled={g.cash < 1500}
            onClick={() => act((s) => V.answer(s, false))}
          >
            {item.lines[5]} · 1 500 € · +6
          </button>
        </>
      )}
      {a?.id === contact && p && (
        <>
          <p>
            Bilan J{p.due} · {p.bold ? V.objectives[p.k] : 'Moment partagé · +6 confiance'}
          </p>
          {p.bold && (
            <button
              className="link"
              onClick={() =>
                go(
                  [
                    'Tournées',
                    'Studio',
                    'Studio',
                    'Studio',
                    'Artistes',
                    'Artistes',
                    'BeatFeed',
                    'Empire',
                    'Studio',
                    'Artistes',
                  ][p.k],
                  p.id,
                )
              }
            >
              Voir avec {a.name} →
            </button>
          )}
        </>
      )}
      {history.length > 0 && (
        <>
          <p>{history[0]}</p>
          {history.length > 1 && (
            <details>
              <summary>Carnet de souvenirs</summary>
              {history.slice(1).map((t, i) => (
                <p key={i}>{t}</p>
              ))}
            </details>
          )}
        </>
      )}
    </section>
  )
}
export function Campaign({ g, act, go, id }: PanelProps & { id?: string }) {
  const r = g.rollout,
    a = g.team.find((t) => t.id === r?.id)
  if (!r && !id) return null
  return (
    <div className="advice">
      <b>{a ? 'Campagne · ' + a.name : 'Préparer une sortie'}</b>
      {r ? (
        <>
          <p>
            J{r.start + 3} · {r.teaser ? 'Extrait diffusé · +55 %' : 'Annonce · +25 %'} d’écoutes au
            lancement. Seule la première sortie de cet artiste ce jour-là en bénéficie.
          </p>
          {id !== r.id ? (
            <button className="link" onClick={() => go('Studio', r.id)}>
              Ouvrir le studio →
            </button>
          ) : !r.teaser && g.day > r.start && g.day < r.start + 3 ? (
            <button className="link" disabled={g.cash < 2000} onClick={() => act(V.tease)}>
              Diffuser un extrait · 2 000 €
            </button>
          ) : (
            <p>
              {g.day === r.start + 3
                ? 'C’est le grand jour. Publie maintenant !'
                : r.teaser
                  ? 'Le public attend la sortie.'
                  : 'Extrait possible demain.'}
            </p>
          )}
        </>
      ) : (
        <>
          <p>
            Annonce aujourd’hui, extrait facultatif puis publication manuelle J{g.day + 3}. Bonus de 25 à 55
            %. Le morceau reste à composer.
          </p>
          <button className="link" disabled={g.cash < 3500} onClick={() => act((s) => V.launch(s, id))}>
            Annoncer · 3 500 €
          </button>
        </>
      )}
    </div>
  )
}
export function Legacy({ g, act }: PanelProps) {
  const q = V.challenge(g),
    top = [...g.tracks].sort((a, b) => b.streams - a.streams)[0],
    clip = [...g.tracks].sort((a, b) => (b.clip?.views || 0) - (a.clip?.views || 0))[0]
  return (
    <section className="panel bureau intimate">
      <small>DIRECTEUR · {V.remaining(g)} POINT(S) DISPONIBLE(S)</small>
      {g.heritage?.map((t, i) => (
        <p key={i}>Héritage · {t}</p>
      ))}
      <h3>Ta signature</h3>
      <p>Un point à chaque cérémonie. Chaque niveau ajoute le bonus indiqué.</p>
      {V.paths.map((t, i) => (
        <div className="hitRow" key={t}>
          <div>
            {t}
            <p>
              {['+1 qualité par titre', '−3 % sur la production hors promo', '+4 % de portée de base'][i]}
            </p>
          </div>
          <button
            className="secondary"
            disabled={V.remaining(g) < 1 || g.training?.[i] >= 5}
            onClick={() => act((s) => V.train(s, i))}
          >
            + · {g.training?.[i] || 0}/5
          </button>
        </div>
      ))}
      <h3>Défi de saison · {q.name}</h3>
      <p>
        {q.count}/{q.target} avant la clôture J{Math.ceil(g.day / 30) * 30} · +5 réputation
      </p>
      <button
        className="secondary full"
        disabled={q.count < q.target || g.events.includes(q.key)}
        onClick={() => act(V.claim)}
      >
        {g.events.includes(q.key) ? 'Défi remporté' : 'Récupérer 12 000 €'}
      </button>
      {top && (
        <>
          <h3>Records du label</h3>
          <p>
            BeatStream · {top.name} · {E.fmt(top.streams)} écoutes
          </p>
          {clip?.clip && (
            <p>
              BeatTube · {clip.name} · {E.fmt(clip.clip.views)} vues
            </p>
          )}
        </>
      )}
    </section>
  )
}
