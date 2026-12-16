import { CommunityTools, Response } from './SocialView'
import React, { useState } from 'react'
import { Award, MessagesSquare, Radio, ArrowUpRight, Disc3, Heart, ChevronRight } from 'lucide-react'
import * as W from './world'
import { Game, fmt, short, money, goals } from './engine'
import './career.css'
type Props = {
  g: Game
  go: (name: string, id?: string) => void
  act: (fn: (g: Game) => string) => boolean
  portrait: (a: Game['team'][number]) => React.ReactNode
}
import { unread } from './threads'
export { unread }
export function Hub({ g, go }: Pick<Props, 'g' | 'go'>) {
  const level = W.level(g),
    limit = W.gates[level] || goals.length,
    prev = W.gates[level - 1],
    waiting = unread(g)
  const post = g.world?.posts[0]
  return (
    <div className="careerHub">
      <button className="prestige" onClick={() => go('Missions')}>
        <span className="crest">
          <Award />
          {level}
        </span>
        <div>
          <small>
            Prestige · {level}/{W.titles.length}
          </small>
          <strong>{W.titles[level - 1]}</strong>
          <div className="goalLine">
            <i
              style={{
                width:
                  (level === W.titles.length ? 100 : (100 * (g.goals.length - prev)) / (limit - prev)) + '%',
              }}
            />
          </div>
        </div>
        <span>
          {g.goals.length}/{limit}
          <ChevronRight />
        </span>
      </button>
      <button onClick={() => go('Messages')}>
        <MessagesSquare />
        <div>
          <small>Messages</small>
          <strong>{waiting ? waiting + ' à lire' : 'Boîte de réception'}</strong>
        </div>
        {waiting > 0 && <b>{waiting}</b>}
      </button>
      <button onClick={() => go('BeatFeed')}>
        <Radio />
        <div>
          <small>BeatFeed</small>
          <strong>{post?.name || 'Actus du label'}</strong>
        </div>
        <ArrowUpRight />
      </button>
    </div>
  )
}
export function Community({ g, go, act, portrait, inbox }: { inbox: boolean } & Props) {
  const [mine, filter] = useState(false)
  const letters = g.world?.mail || []
  const posts = g.world?.posts || []
  const items = posts.map((p, i) => ({ ...p, i })).filter((p) => !mine || p.liked)
  return (
    <div className="community">
      <div className="row">
        <h3>{inbox ? unread(g) + ' en attente' : 'Fil musical'}</h3>
        {!inbox && (
          <button className="secondary" aria-pressed={mine} onClick={() => filter(!mine)}>
            <Heart />
            J’aime
          </button>
        )}
        <button className="link" onClick={() => go(inbox ? 'BeatFeed' : 'Messages')}>
          {inbox ? 'BeatFeed' : 'Messages'}
          <ChevronRight />
        </button>
      </div>
      <CommunityTools inbox={inbox} g={g} act={act} go={go} />
      {inbox
        ? [...letters]
            .sort((a, b) => Number(!!a.answer) - Number(!!b.answer))
            .map((m) => {
              const a = g.team.find((t) => t.id === m.id)
              if (!a) return null
              return (
                <section className="panel letter" key={m.id + m.day}>
                  <article>
                    {portrait(a)}
                    <div>
                      <small>
                        J{m.day} · {W.trait(a)}
                      </small>
                      <h3>{a.name}</h3>
                    </div>
                    <button className="link" onClick={() => go('Artistes', a.id)}>
                      Profil
                      <ArrowUpRight />
                    </button>
                  </article>
                  <p>{m.question}</p>
                  {m.answer ? (
                    <b>✓ {m.answer}</b>
                  ) : a.until < g.day ? (
                    <button className="secondary" onClick={() => go('Artistes', a.id)}>
                      Renouveler le contrat
                    </button>
                  ) : (
                    <>
                      <small>Confiance {W.trust(a)} % · Dès 80 %, +3 en studio</small>
                      <div className="replies">
                        {[true, false].map((invest) => (
                          <button
                            key={String(invest)}
                            disabled={invest && g.cash < 5000}
                            onClick={() => act((s) => W.reply(s, m.id, m.day, invest))}
                          >
                            <strong>{invest ? 'Financer · 5 000 €' : 'Proposer une pause'}</strong>
                            <span>
                              {invest
                                ? '+' + fmt(W.audience(a)) + ' fans'
                                : '+' + Math.min(100 - a.energy, W.recovery(a)) + ' énergie · +2 réputation'}
                            </span>
                            <span>Confiance → {Math.min(100, W.trust(a) + (invest ? 10 : 4))} %</span>
                          </button>
                        ))}
                      </div>
                    </>
                  )}
                </section>
              )
            })
        : items.map((p) => {
            const a = g.team.find((t) => t.id === p.id)
            return (
              <section className="panel letter" key={p.i}>
                <article>
                  {a ? portrait(a) : <Radio />}
                  <div>
                    <small>Jour {p.day}</small>
                    <h3>{p.name}</h3>
                  </div>
                  <button
                    aria-label="Aimer la publication"
                    aria-pressed={!!p.liked}
                    className="round"
                    onClick={() =>
                      act((s) => {
                        const t = s.world!.posts[p.i]
                        t.liked = !t.liked
                        return t.liked ? 'Ajouté aux favoris du fil' : 'Retiré des favoris du fil'
                      })
                    }
                  >
                    <Heart fill={p.liked ? 'currentColor' : 'none'} />
                  </button>
                </article>
                <p>{p.text}</p>
                <Response p={p} i={p.i} act={act} />
                {a && (
                  <button className="link" onClick={() => go('Artistes', a.id)}>
                    Voir {a.name}
                    <ArrowUpRight />
                  </button>
                )}
              </section>
            )
          })}
      {!(inbox ? letters : items).length && (
        <section className="panel letter">
          <h3>{inbox ? 'Aucune conversation' : mine ? 'Aucun favori' : 'Bienvenue sur BeatFeed'}</h3>
          <p>
            {mine
              ? 'Touche le cœur d’une publication pour la retrouver ici.'
              : inbox
                ? 'Les artistes te contactent à la signature et au fil des jours.'
                : 'Suis les signatures, les sorties et les mouvements de tes concurrents à chaque nouvelle journée.'}
          </p>
          {!g.team.length && (
            <button className="primary" onClick={() => go('Explorer')}>
              Explorer les talents
            </button>
          )}
        </section>
      )}
    </div>
  )
}
export function TrophyRoom({ g, go }: Pick<Props, 'g' | 'go'>) {
  const l = W.level(g)
  return (
    <div className="room2">
      <section className="panel">
        <div className="row">
          <h3>
            Prestige {l} · {W.titles[l - 1]}
          </h3>
          <Award />
        </div>
        <p>
          Missions validées · {g.goals.length} sur {goals.length} · +{((l - 1) * 0.5).toLocaleString('fr-FR')}{' '}
          en production
        </p>
        <div className="levels">
          {W.titles.map((name, i) => (
            <div key={name} data-up={l > i}>
              <b>{i + 1}</b>
              <span>{name}</span>
              <small>{W.gates[i]} missions</small>
            </div>
          ))}
        </div>
      </section>
      <section className="panel">
        <h3>Disques certifiés</h3>
        <div className="wax">
          {W.discs.map((name, i) => {
            const count = g.tracks.filter((t) => t.streams >= W.limits[i]).length
            return (
              <div key={name} data-up={!!count}>
                <i
                  style={
                    {
                      '--foil': ['#ee9463', '#cfd2e1', '#ffd253', '#89e4ff', '#91ffde', '#c69bff', '#ff8bb3'][
                        i
                      ],
                    } as React.CSSProperties
                  }
                />
                <strong>
                  {name} ×{count}
                </strong>
                <small>{short(W.limits[i])}</small>
              </div>
            )
          })}
        </div>
        <p>Chaque titre conserve les paliers franchis. Les seuils sont en écoutes.</p>
        {[...g.tracks]
          .sort((a, b) => b.streams - a.streams)
          .slice(0, 5)
          .map((t) => (
            <div key={t.id} className="row song2">
              <Disc3 />
              <strong>{t.name}</strong>
              <span>{W.discs[W.medal(t.streams) - 1] || short(t.streams) + ' / 100 k'}</span>
            </div>
          ))}
        <button className="link" onClick={() => go('Studio')}>
          Ouvrir le studio <ArrowUpRight />
        </button>
      </section>
    </div>
  )
}
