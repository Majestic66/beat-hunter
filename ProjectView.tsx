import React, { useState } from 'react'
import { ArrowRight, AudioLines, Check, MessagesSquare, MicVocal, UsersRound } from 'lucide-react'
import type { PanelProps } from './IndustryView'
import * as P from './projects'
import { money, cost } from './engine'
import { trust } from './world'

const marks = { stage: MicVocal, studio: AudioLines, duo: UsersRound }

export function ProjectPicker({
  g,
  act,
  close,
  selected,
}: Pick<PanelProps, 'g' | 'act'> & { selected?: string; close: () => void }) {
  const available = P.eligible(g)
  const [id, set] = useState(available.find((a) => a.id === selected)?.id || available[0]?.id)
  const [key, pick] = useState<P.Path>('stage')
  const path = P.paths[key]
  const target = P.targetFor(g, key)
  return (
    <section className="planPicker">
      <small>Direction artistique · 7 jours</small>
      <h2>Choisis ton projet</h2>
      <p>
        Un projet à la fois pour le label. Il faut un titre publié et sept jours de contrat. L’artiste reste
        au label jusqu’au bilan.
      </p>
      <select aria-label="Artiste du projet" value={id} onChange={(e) => set(e.target.value)}>
        {available.map((a) => (
          <option key={a.id} value={a.id}>
            {a.name} · contrat jusqu’au J{a.until}
          </option>
        ))}
      </select>
      {P.keys.map((k) => {
        const Icon = marks[k],
          item = P.paths[k]
        return (
          <button className="planPath" key={k} aria-pressed={key === k} onClick={() => pick(k)}>
            <Icon />
            <span>
              <b>{item.title}</b>
              <span>
                {P.units(k, P.targetFor(g, k))} · niv. {P.rank(g, k)}/3
              </span>
            </span>
            {key === k && <Check />}
          </button>
        )
      })}
      <p className="planPitch">« {path.pitch} »</p>
      <p>
        {key === 'stage'
          ? 'Les dates déjà réservées comptent si elles sont jouées pendant le projet. Un club coûte 2 400 € par date.'
          : key === 'studio'
            ? 'Publie sur des jours différents. Un single sans promo coûte ' + money(cost(g, false, 0)) + '.'
            : 'Publie avec cet artiste en tête d’affiche. Les invités du label et les invités externes comptent.'}
      </p>
      <p>
        Après le lancement, vise <b>{P.units(key, target)}</b> avant la fin du J{g.day + 6}. Au J{g.day + 3},
        tu pourras accepter un partenariat plus risqué.
      </p>
      <div className="planPrize">
        Réussite · +1 800 fans, +9 confiance, +2 réputation
        <br />
        {P.rank(g, key) < 3 ? 'Bonus permanent · ' + path.perk : 'Bonus permanent déjà au maximum'}
        <br />
        Échec · −4 confiance
      </div>
      <button
        className="primary full"
        disabled={!id}
        onClick={() => {
          if (act((s) => P.begin(s, id, key))) close()
        }}
      >
        Lancer le projet <ArrowRight />
      </button>
    </section>
  )
}

export function ProjectChoice({ g, act }: Pick<PanelProps, 'g' | 'act'>) {
  const q = P.progress(g)
  if (!q?.decision) return null
  const feasible = q.count + q.room >= q.target + 1
  return (
    <div className="planChoice">
      <p>« {q.path.turn} »</p>
      <div>
        <button onClick={() => act((s) => P.choose(s, 'indie'))}>
          <b>Garder le cap · {q.target}</b>
          <span>+1 800 fans · +9 confiance · +2 réputation</span>
          <span>Échec · −4 confiance</span>
        </button>
        {!q.ready && q.target > 1 && q.count + q.room >= q.target - 1 && (
          <button disabled={!q.canLight} onClick={() => act((s) => P.choose(s, 'light'))}>
            <b>
              Alléger · {q.target - 1} pour {money(P.lightCost)}
            </b>
            <span>+800 fans · +5 confiance · aucun niveau gagné</span>
            <span>
              {trust(q.a) < P.minTrust
                ? 'Confiance requise · ' + P.minTrust + ' / 100'
                : g.cash < P.lightCost
                  ? 'Budget insuffisant'
                  : 'Échec · −2 confiance'}
            </span>
          </button>
        )}
        <button disabled={!feasible} onClick={() => act((s) => P.choose(s, 'partner'))}>
          <b>Signer le partenariat · {q.target + 1}</b>
          <span>+5 000 fans · +3 confiance · +6 réputation</span>
          <span>{feasible ? 'Échec · −12 confiance' : 'Trop peu de jours disponibles'}</span>
        </button>
      </div>
      <p>Sans réponse, tu gardes le cap. Choix définitif.</p>
    </div>
  )
}

export function ProjectCard({ g, go, act, show }: PanelProps & { show: () => void }) {
  const q = P.progress(g)
  const last = g.projects?.history[0]
  if (!g.tracks.length) return null
  if (!q) {
    const available = P.eligible(g)
    return (
      <section className="planCard">
        {last?.day === g.day - 1 && (
          <div className="planPrize">
            {P.paths[last.path].title} · {last.won ? 'Projet réussi' : 'Objectif manqué'}
            <br />
            {last.report}
          </div>
        )}
        <div className="planFlex">
          <div>
            <small>Projets · 7 jours</small>
            <h3>{available.length ? 'Quelle direction pour le label ?' : 'Prépare ton prochain projet'}</h3>
            <p>
              {available.length
                ? 'Scène, studio ou duos. Débloque des bonus permanents pour le label.'
                : 'Il te faut un artiste avec un titre publié et sept jours de contrat.'}
            </p>
          </div>
          <button className="secondary" onClick={() => (available.length ? show() : go('Artistes'))}>
            {available.length ? 'Choisir un projet' : 'Mes artistes'} <ArrowRight />
          </button>
        </div>
      </section>
    )
  }
  const { path, a, count, target, ready, p, booked, remaining, due, partner, decision, room } = q
  const enough = p.path === 'stage' && booked >= remaining
  return (
    <section className="planCard">
      <div className="planFlex">
        <div>
          <small>
            {a.name} · J{p.start} à J{due} inclus
          </small>
          <h3>
            {path.title}
            {partner ? ' · Partenariat' : q.light ? ' · Version allégée' : ''}
          </h3>
        </div>
        <button className="link" onClick={() => go('Messages', a.id)}>
          <MessagesSquare /> Parler à {a.name}
        </button>
      </div>
      <div
        className="planMeter"
        role="progressbar"
        aria-label={path.unit}
        aria-valuenow={Math.min(count, target)}
        aria-valuemin={0}
        aria-valuemax={target}
      >
        {Array.from({ length: target }, (_, i) => (
          <i key={i} className={count > i ? 'filled' : ''} />
        ))}
      </div>
      <div className="planFlex">
        <div>
          <b>
            {count}/{P.units(p.path, target)}
          </b>
          <p>
            {ready
              ? 'Objectif atteint. Bilan après le J' + due + '.'
              : room < remaining
                ? 'Délai trop court pour atteindre l’objectif.'
                : enough
                  ? 'Les dates sont réservées. Avance les jours pour les jouer.'
                  : p.path === 'stage'
                    ? booked +
                      (booked === 1 ? ' date à venir.' : ' dates à venir.') +
                      ' Les concerts commencent au plus tôt demain.'
                    : p.path === 'studio'
                      ? 'Un jour de sortie compte une fois, même pour un album.'
                      : 'Publie un duo avec une nouvelle voix.'}
          </p>
        </div>
        {!ready && room >= remaining && (
          <button className="link" onClick={() => go(enough ? 'Calendrier' : path.page, a.id)}>
            {enough ? 'Calendrier' : path.page} <ArrowRight />
          </button>
        )}
      </div>
      {decision ? (
        <ProjectChoice g={g} act={act} />
      ) : (
        <p className="planStakes">
          Réussite · +{q.reward.toLocaleString('fr-FR')} fans · +{q.trustWin} confiance · +{q.rep} réputation
          {q.light ? ' · aucun niveau gagné' : p.tier < 3 ? ' · ' + path.perk : ''} · Échec · −{q.trustLoss}{' '}
          confiance
        </p>
      )}
    </section>
  )
}

export function ProjectHistory({ g }: Pick<PanelProps, 'g'>) {
  if (!g.projects) return null
  return (
    <section className="planCard">
      <small>Projets du label · bonus permanents</small>
      {P.keys.map((key) => (
        <div className="planFlex" key={key}>
          <b>
            {P.paths[key].title} · {P.rank(g, key)}/3
          </b>
          <p>{P.paths[key].perk} par niveau</p>
        </div>
      ))}
      {!!g.projects.history.length && (
        <details>
          <summary>Derniers bilans</summary>
          {g.projects.history.map((h) => (
            <p key={h.day}>
              J{h.day} · {g.team.find((a) => a.id === h.id)?.name} · {P.paths[h.path].title} ·{' '}
              {h.choice === 'partner' ? 'Partenariat' : h.choice === 'light' ? 'Allégé' : 'Indépendant'} ·{' '}
              {h.won ? 'Réussi' : 'Manqué'}
              <br />
              {h.report}
            </p>
          ))}
        </details>
      )}
    </section>
  )
}
