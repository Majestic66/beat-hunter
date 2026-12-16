import React, { useState } from 'react'
import * as D from './dynasty'
import * as E from './engine'
import * as W from './world'
import type { PanelProps } from './IndustryView'
import { Sleeve } from './HonorsView'
import { Disc3, Play, Newspaper, Heart, Pause, Film, Radio } from 'lucide-react'
type Pics = { portrait: (a: E.Game['team'][number]) => React.ReactNode }
export function Relations({ a, g, act, go }: PanelProps & { a: E.Game['team'][number] }) {
  const [name, N] = useState('')
  const peers = g.team.filter((t) => t.id !== a.id && t.until >= g.day)
  return (
    <div className="advice">
      <b>
        {a.age || 25} ans ·{' '}
        {D.retired(g, a.id)
          ? 'Retraite · J' + g.dynasty.retired[a.id]
          : 'Départ à partir de ' + D.limit(a) + ' ans'}
      </b>
      {g.dynasty?.breaks?.[a.id] >= g.day && (
        <p>Repos en studio jusqu’au J{g.dynasty.breaks[a.id]} inclus.</p>
      )}
      {g.dynasty?.leave?.[a.id] >= g.day && <p>Retour aux négociations J{g.dynasty.leave[a.id] + 1}.</p>}
      {(g.dynasty?.fatigue?.[a.id] > 0 || a.energy < 20) && (
        <p>Trois fins de journée sous 20 % d’énergie imposent deux jours de repos.</p>
      )}
      <p>
        Un an tous les 60 jours. Les contrats en cours sont honorés. Le label conserve les enregistrements.
        Sous 35 de confiance, l’artiste refuse de prolonger pendant deux semaines.
      </p>
      {peers.length > 0 && a.until >= g.day && (
        <details>
          <summary>Relations · {peers.length} artiste(s)</summary>
          <p>
            Une forte différence de popularité peut créer des tensions chaque semaine. À 30 points vous pouvez
            former un duo officiel. Les duos rapprochent les artistes et leur entente influence la qualité.
          </p>
          {peers.map((b) => {
            const v = D.bond(g, a.id, b.id)
            return (
              <div key={b.id}>
                <button className="link" onClick={() => go('Artistes', b.id)}>
                  {b.name} · {v <= -25 ? 'Rivalité' : v >= 30 ? 'Amitié' : 'Entente'} {v}
                </button>
                <button
                  className="secondary full"
                  disabled={v >= 100 || g.cash < 2000 || Math.min(a.energy, b.energy) < 15}
                  onClick={() => act((s) => D.mediate(s, a.id, b.id))}
                >
                  Session +35 · 2 000 € · 15 énergie chacun
                </button>
                {D.group(g, a.id, b.id) ? (
                  <p>
                    {D.group(g, a.id, b.id)} ·{' '}
                    {v < 0 ? 'Bonus suspendu jusqu’à réconciliation' : '+15 % de portée en duo'}
                  </p>
                ) : (
                  v >= 30 && (
                    <>
                      <input
                        aria-label="Nom du duo"
                        placeholder="Nom du duo"
                        value={name}
                        onChange={(e) => N(e.target.value)}
                        maxLength={32}
                      />
                      <button
                        className="link"
                        disabled={!name.trim()}
                        onClick={() => {
                          if (act((s) => D.form(s, a.id, b.id, name))) N('')
                        }}
                      >
                        Officialiser le duo · +15 %
                      </button>
                    </>
                  )
                )}
              </div>
            )
          })}
        </details>
      )}
    </div>
  )
}
export function Platforms({
  g,
  act,
  go,
  portrait,
  play,
  clip,
  playing,
}: PanelProps &
  Pics & { play: (t: E.Track, next: E.Track[]) => void; clip: (id: string) => void; playing: string }) {
  const [tab, set] = useState(0),
    [filter, F] = useState(''),
    [sort, O] = useState('Récent'),
    [limit, L] = useState(12)
  const names = ['BeatStream', 'BeatTube', 'BeatNews', 'BeatLive', 'BeatChat', 'BeatFeed', 'BeatCharts']
  const icons = [Disc3, Film, Newspaper, Radio]
  const fav = tab === 1 ? 'saved' : 'playlist'
  const list = g.dynasty?.[fav] || []
  const who = (t: E.Track) => g.team.find((a) => a.id === t.artist)
  const rows = g.tracks.filter(
    (t) =>
      (tab !== 1 || t.clip) &&
      (sort !== 'Favoris' || list.includes(t.id)) &&
      (t.name + ' ' + who(t)?.name + ' ' + who(t)?.genre).toLowerCase().includes(filter.toLowerCase()),
  )
  const plays = (t: E.Track) => (tab === 1 ? t.clip?.views || 0 : t.streams)
  if (sort === 'Top') rows.sort((a, b) => plays(b) - plays(a))
  if (sort === 'Favoris') rows.sort((a, b) => list.indexOf(a.id) - list.indexOf(b.id))
  const Icon = icons[tab]
  const news = [
    ...(g.dynasty?.history || []),
    ...(g.world?.posts || []).filter((p) => !p.id).map((p) => 'J' + p.day + ' · ' + p.name + ' — ' + p.text),
  ]
  const stories = [...new Set(news)]
    .sort((a, b) => parseInt(b.slice(1)) - parseInt(a.slice(1)))
    .filter((t) => t.toLowerCase().includes(filter.toLowerCase()))
  return (
    <>
      <div className={'seasonArt station channel' + tab}>
        <Icon />
        <h2>{names[tab]}</h2>
        <strong>
          {
            [
              E.short(E.streams(g)) + ' écoutes',
              E.short(E.sum(g.tracks.map((t) => t.clip?.views || 0))) + ' vues',
              'Journal de l’industrie',
              E.shows(g) + ' concerts',
            ][tab]
          }{' '}
          · {g.label}
        </strong>
      </div>
      <div className="seasonNav services">
        {names.map((n, i) => (
          <button
            key={n}
            aria-pressed={i === tab}
            onClick={() => {
              if (i >= 4) return go(['Messages', 'BeatFeed', 'BEAT 100'][i - 4])
              set(i)
              F('')
              O('Récent')
              L(12)
            }}
          >
            {n}
          </button>
        ))}
      </div>
      {tab !== 3 && (
        <input
          aria-label="Recherche"
          placeholder={tab === 2 ? 'Rechercher une actualité' : 'Titre, artiste ou genre'}
          value={filter}
          onChange={(e) => {
            F(e.target.value)
            L(12)
          }}
        />
      )}
      {tab < 2 && (
        <>
          <div className="seasonNav">
            {['Récent', 'Top', 'Favoris'].map((n) => (
              <button
                key={n}
                aria-pressed={sort === n}
                onClick={() => {
                  O(n)
                  L(12)
                }}
              >
                {n}
              </button>
            ))}
          </div>
          {!rows.length && (
            <section className="panel">
              <p>
                {sort === 'Favoris'
                  ? 'Utilise le cœur pour composer ta sélection.'
                  : filter
                    ? 'Aucun résultat.'
                    : tab
                      ? 'Crée ton premier clip depuis le catalogue.'
                      : 'Publie ton premier titre au studio.'}
              </p>
              <button className="link" onClick={() => go('Studio')}>
                Ouvrir le studio →
              </button>
            </section>
          )}
          {rows.length > 0 && tab === 0 && (
            <button className="primary" onClick={() => play(rows[0], rows.slice(1))}>
              Lire la sélection · {rows.length}
            </button>
          )}
          <div className="recordGrid">
            {rows.slice(0, limit).map((t) => (
              <section className="panel" key={t.id}>
                <button
                  className="recordCover"
                  aria-label={'Ouvrir ' + t.name}
                  onClick={() => (tab ? clip(t.id) : play(t, []))}
                >
                  <Sleeve title={t.name} artist={who(t)?.name} n={g.honors?.covers[t.release || t.id] || 0} />
                  {playing === t.id ? <Pause /> : tab ? <Film /> : <Play />}
                </button>
                <div className="row">
                  <button className="link" onClick={() => go('Artistes', t.artist)}>
                    {who(t)?.name}
                  </button>
                  <button
                    className="round"
                    aria-label={'Favori ' + t.name}
                    aria-pressed={list.includes(t.id)}
                    onClick={() =>
                      act((s) => {
                        const d = D.state(s)
                        d[fav] = list.includes(t.id) ? list.filter((v) => v !== t.id) : [...list, t.id]
                        return 'Sélection mise à jour'
                      })
                    }
                  >
                    <Heart fill={list.includes(t.id) ? 'currentColor' : 'none'} />
                  </button>
                </div>
                <p>
                  {E.short(plays(t))} {tab ? 'vues' : 'écoutes'} · {E.money(tab ? t.clip.gain : t.income)}
                </p>
                {!tab && (
                  <button className="link" onClick={() => clip(t.id)}>
                    {t.clip ? 'Voir le clip' : 'Créer un clip'}
                  </button>
                )}
              </section>
            ))}
          </div>
        </>
      )}
      {tab === 2 && (
        <section className="panel bureau">
          <h3>Économie des labels</h3>
          {(g.world?.labels || W.initial(g.day)).map((l, i) => (
            <div className="hitRow" key={i}>
              <div>
                {l.name}
                <p>{l.action}</p>
              </div>
              <b>{E.short(l.budget)} €</b>
            </div>
          ))}
          <button className="link" onClick={() => go('Marché')}>
            Voir les transferts →
          </button>
          <h3>Fil de presse</h3>
          {!stories.length && <p>Aucune actualité pour le moment.</p>}
          {stories.slice(0, limit).map((t) => (
            <div className="hitRow" key={t}>
              {t}
            </div>
          ))}
        </section>
      )}
      {tab === 3 && (
        <section className="panel bureau">
          <h3>À l’affiche</h3>
          {!g.bookings.length && !g.empire?.festival && <p>Ton agenda est libre.</p>}
          {g.empire?.festival && (
            <button className="link" onClick={() => go('Empire')}>
              {g.empire.festival.name} · J{g.empire.festival.date}
            </button>
          )}
          {[...g.bookings]
            .sort((a, b) => a.day - b.day)
            .map((b) => {
              const a = g.team.find((t) => t.id === b.artist)
              return (
                <div className="trade" key={a.id + b.day}>
                  {portrait(a)}
                  <div>
                    <b>
                      {a.name} · {b.city} · J{b.day}
                    </b>
                    <p>
                      {b.crowd} entrées · {E.money(b.income)} prévus
                    </p>
                  </div>
                </div>
              )
            })}
          <div className="actions">
            <button className="primary" onClick={() => go('Tournées')}>
              Réserver
            </button>
            <button className="secondary" onClick={() => go('Live Tour')}>
              Jouer en live
            </button>
          </div>
        </section>
      )}
      {(tab === 2 ? stories.length : tab < 2 ? rows.length : 0) > limit && (
        <button className="secondary full" onClick={() => L(limit + 12)}>
          Voir la suite
        </button>
      )}
    </>
  )
}
