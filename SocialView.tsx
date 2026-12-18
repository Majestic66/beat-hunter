import * as Dyn from './dynasty'
import React, { useState } from 'react'
import * as S from './social'
import * as I from './industry'
import * as E from './engine'
import * as W from './world'
import { Artist } from './roster'
import type { PanelProps } from './IndustryView'
import { MicVocal, HandCoins, Music } from 'lucide-react'
export function Wish({ g, a, act }: Omit<PanelProps, 'go'> & { a: Artist }) {
  const m = S.ambition(g, a)
  return (
    <div className="advice">
      <small>Ambition · Moral {a.mood ?? 90} %</small>
      <b>
        {m.name} · {E.fmt(Math.min(m.n, m.target))}/{E.fmt(m.target)}
      </b>
      {g.events.includes(m.id) ? (
        <p>Fêté ensemble · prochaine ambition au niveau suivant</p>
      ) : (
        <button
          className="link"
          disabled={m.n < m.target || a.until < g.day}
          onClick={() => act((s) => S.grant(s, a.id))}
        >
          Fêter l’objectif · +6 réputation
        </button>
      )}
    </div>
  )
}
export function CommunityTools({ g, go, act, inbox }: PanelProps & { inbox: boolean }) {
  const active = S.working(g),
    [id, set] = useState(!inbox && g.journal?.pending?.k === 6 ? g.journal.pending.id : ''),
    [text, T] = useState('')
  const a = active.find((t) => t.id === id) || active[0],
    s = g.life?.story,
    brand = g.life?.sponsor
  const interview = S.story(g)
  return (
    <section className="panel bureau">
      {a && (
        <select aria-label="Porte-parole" value={a.id} onChange={(e) => set(e.target.value)}>
          {active.map((t) => (
            <option key={t.id} value={t.id}>
              {t.name}
            </option>
          ))}
        </select>
      )}
      {inbox ? (
        <>
          <details open={!!s}>
            <summary>
              <MicVocal /> Interview de la semaine
            </summary>
            {s ? (
              <p>
                {g.team.find((t) => t.id === s.id)?.name} ·{' '}
                {s.promise
                  ? ['Donne un concert', 'Publie un titre', 'Sors un duo', 'Publie un clip'][s.mode] +
                    ' avant le bilan pour gagner 3 500 fans. Sinon, −8 confiance.'
                  : 'Réponse prudente · +3 réputation au bilan.'}{' '}
                Bilan J{s.day}, dans BeatFeed.
              </p>
            ) : g.events.includes('press' + I.week(g.day)) ? (
              <p>Retour de la presse en semaine {I.week(g.day) + 1}.</p>
            ) : (
              <>
                <p>{interview[0]} Une promesse engage ton artiste sur quatre jours.</p>
                {interview.slice(1).map((name, i) => (
                  <button
                    key={i}
                    className="secondary full"
                    disabled={!a}
                    onClick={() => act((st) => S.interview(st, a.id, i === 0))}
                  >
                    {name}
                  </button>
                ))}
              </>
            )}
          </details>
          <details open={!!brand}>
            <summary>
              <HandCoins /> Sponsors
            </summary>
            {brand ? (
              <p>
                {brand.name} · {S.releasesSince(g, brand.start)}/{brand.goal} sorties avant la fin de J
                {brand.until} · {E.money(brand.reward)} au prochain bilan après réussite.
              </p>
            ) : g.events.includes('brand' + I.week(g.day)) ? (
              <p>Prochain contrat en semaine {I.week(g.day) + 1}.</p>
            ) : (
              <>
                <p>
                  Un contrat par semaine. Chaque album ou single compte une fois. Publie en sept jours de jeu
                  pour toucher la prime.
                </p>
                {S.patrons.map((n, i) => (
                  <button className="secondary full" key={n} onClick={() => act((st) => S.partner(st, i))}>
                    {n} · {i + 1} sortie{i ? 's' : ''} · {E.money((i + 1) * 9500)}
                  </button>
                ))}
              </>
            )}
          </details>
          <button className="link" onClick={() => go('Marché')}>
            Voir les transferts →
          </button>
        </>
      ) : a ? (
        <>
          <input
            placeholder="Une annonce pour tes fans ?"
            maxLength={140}
            value={text}
            onChange={(e) => T(e.target.value)}
          />
          <button
            className="primary full"
            disabled={!text.trim() || g.events.includes('post' + g.day)}
            onClick={() => {
              if (act((st) => S.publishPost(st, text, a.id))) T('')
            }}
          >
            {g.events.includes('post' + g.day) ? 'Annonce publiée aujourd’hui' : 'Publier sur BeatFeed'}
          </button>
        </>
      ) : (
        <button className="link" onClick={() => go('Explorer')}>
          Recruter un porte-parole
        </button>
      )}
    </section>
  )
}
export function Response({
  p,
  i,
  act,
}: {
  p: NonNullable<E.Game['world']>['posts'][number]
  i: number
  act: PanelProps['act']
}) {
  const [text, T] = useState('')
  return (
    <details className="response">
      <summary>
        {p.reactions ? E.fmt(p.reactions) + ' réactions · ' : ''}
        {p.comments?.length || 0} réponse(s) · Discussion
      </summary>
      {p.comments?.map((t, j) => (
        <p key={j}>{t}</p>
      ))}
      {!p.replied && (
        <form
          onSubmit={(e) => {
            e.preventDefault()
            act((s) => S.comment(s, i, text))
            T('')
          }}
        >
          <input
            maxLength={100}
            value={text}
            placeholder="Répondre au nom du label"
            onChange={(e) => T(e.target.value)}
          />
          <button className="link" disabled={!text.trim()}>
            Envoyer
          </button>
        </form>
      )}
    </details>
  )
}
export function Market({
  g,
  act,
  go,
  portrait,
  initial,
}: PanelProps & { initial: number; portrait: (a: Artist) => React.ReactNode }) {
  const [i, F] = useState(initial),
    [chosen, set] = useState(''),
    labels = g.world?.labels ?? W.initial(g.day)
  const roster = I.roster(g, i),
    active = S.working(g),
    a = active.find((t) => t.id === chosen) || active[0]
  const rel = S.relation(g, i)
  return (
    <>
      <div className="seasonArt transfer">
        <small>Marché international</small>
        <h2>
          Trans<em>ferts</em>
        </h2>
        <strong>Les relations avec tes rivaux font varier les prix.</strong>
      </div>
      <div className="split">
        <section className="panel bureau">
          <select aria-label="Label partenaire" value={i} onChange={(e) => F(+e.target.value)}>
            {W.rivals.map((n, j) => (
              <option value={j} key={j}>
                {n}
              </option>
            ))}
          </select>
          <p>
            Relations {rel > 0 ? '+' : ''}
            {rel} · Budget {E.money(labels[i].budget)}
          </p>
          <details>
            <summary>Alliance de distribution</summary>
            {Dyn.allied(g) ? (
              <p>
                {W.rivals[Dyn.allied(g).i]} · +12 % de portée jusqu’au J{Dyn.allied(g).end}
              </p>
            ) : (
              <>
                <p>
                  7 jours de promotion croisée · +12 % de portée. Réservé aux labels indépendants avec des
                  relations positives ou neutres. Une faillite met fin à l’accord.
                </p>
                <button
                  className="secondary full"
                  disabled={
                    !g.world || Dyn.closed(g, i) || g.cash < 9000 || rel < 0 || g.empire?.owned.includes(i)
                  }
                  onClick={() => act((s) => Dyn.alliance(s, i))}
                >
                  Signer · 9 000 €
                </button>
              </>
            )}
          </details>
          <h3>{Dyn.closed(g, i) ? labels[i].action : 'Recruter pour 30 jours'}</h3>
          {roster.map((t) => {
            const fee = S.transferCost(g, t, i)
            return (
              <div key={t.id} className="trade">
                {portrait(t)}
                <div>
                  <b>{t.name}</b>
                  <p>
                    {t.genre} · {E.short(t.fans)} fans · {t.requestedRoyalty} %
                  </p>
                  <button
                    className="link"
                    disabled={fee > g.cash}
                    onClick={() => {
                      if (confirm('Recruter ' + t.name + ' pour ' + E.money(fee) + ' ?'))
                        act((st) => E.buy(st, t.id, i))
                    }}
                  >
                    Recruter · {E.money(fee)}
                  </button>
                </div>
              </div>
            )
          })}
          <button className="link" onClick={() => go('BEAT 100')}>
            <Music />
            Consulter le BEAT 100
          </button>
        </section>
        <section className="panel bureau">
          <h3>Céder un contrat</h3>
          <p>
            Ton label conserve son catalogue. L’artiste rejoint le rival avec ses fans. Le prix tient compte
            de la durée restante.
          </p>
          {a && (
            <select aria-label="Artiste à transférer" value={a.id} onChange={(e) => set(e.target.value)}>
              {active.map((t) => (
                <option key={t.id} value={t.id}>
                  {t.name}
                </option>
              ))}
            </select>
          )}
          {active.length < 2 ? (
            <p>Il faut deux contrats actifs pour céder un artiste.</p>
          ) : g.bookings.some((b) => b.artist === a.id) ||
            g.empire?.festival?.ids.includes(a.id) ||
            g.projects?.active?.id === a.id ||
            g.rollout?.id === a.id ||
            g.memories?.lesson?.student === a.id ||
            g.journal?.pending?.id === a.id ||
            g.life?.story?.id === a.id ? (
            <p>Termine ses engagements avant le transfert.</p>
          ) : (
            <button
              className="secondary full"
              disabled={!S.sale(g, a, i)}
              onClick={() => {
                if (confirm('Céder le contrat de ' + a.name + ' à ' + W.rivals[i] + ' ?'))
                  act((st) => S.sell(st, a.id, i))
              }}
            >
              Accepter · {E.money(S.sale(g, a, i))}
            </button>
          )}
          <p>Une réponse sur BeatFeed améliore les relations. Un duel les détériore.</p>
        </section>
      </div>
    </>
  )
}
