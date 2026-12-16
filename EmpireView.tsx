import * as Dyn from './dynasty'
import React, { useState } from 'react'
import * as B from './empire'
import * as S from './social'
import * as I from './industry'
import { money, fmt, short } from './engine'
import { rivals } from './world'
import type { PanelProps } from './IndustryView'
import { Building2, MapPin, Briefcase, ShoppingBag, AudioLines } from 'lucide-react'
const actions = ['Siège', 'Équipe', 'Boutique', 'Festival', 'International', 'Capital']
export function EmpireView({ g, act, go }: PanelProps) {
  const [tab, set] = useState(0),
    [country, C] = useState('France'),
    [price, P] = useState(35),
    [ids, F] = useState<string[]>([]),
    [title, T] = useState('')
  const e = g.empire ?? B.empty(),
    active = S.working(g),
    f = e.festival,
    est = B.attendance(g, ids, country, price)
  return (
    <>
      <div
        className={'seasonArt campus tower' + e.hq}
        style={{
          backgroundImage:
            'linear-gradient(90deg,#090818f5,#25173788),url(/art/city-' + [0, 3, 4, 5, 6][e.hq] + '.webp)',
        }}
      >
        <small>
          {g.label} · Siège {e.hq + 1}/5
        </small>
        <h2>{B.premises[e.hq]}</h2>
        <strong>
          {e.staff.length}/{e.hq + 1} postes · {money(B.upkeep(e))} par jour
        </strong>
        <div className="buildings" aria-hidden>
          {[0.55, 1, 0.75].map((v, i) => (
            <i key={i} style={{ height: (35 + e.hq * 30) * v }} />
          ))}
        </div>
      </div>
      <div className="seasonNav">
        {actions.map((t, i) => (
          <button key={i} aria-pressed={i === tab} onClick={() => set(i)}>
            {t}
          </button>
        ))}
      </div>
      {tab === 0 && (
        <div className="split">
          <section className="panel bureau">
            <Building2 />
            <h3>{B.premises[e.hq + 1] || 'Siège au maximum'}</h3>
            {e.hq < 4 && (
              <>
                <p>Un nouveau poste salarié, quatre antennes supplémentaires et 5 points de réputation.</p>
                <button
                  className="primary full"
                  disabled={g.cash < B.upgrades[e.hq + 1]}
                  onClick={() => act(B.upgrade)}
                >
                  Agrandir · {money(B.upgrades[e.hq + 1])}
                </button>
              </>
            )}
            <p>
              Les charges sont prélevées chaque jour. En cas de déficit, les dernières antennes puis les
              derniers recrutements sont supprimés jusqu’à retrouver l’équilibre.
            </p>
          </section>
          <section className="panel bureau">
            <h3>Bilan de la direction</h3>
            {e.summary.length ? (
              e.summary.map((n, i) => <p key={i}>{n}</p>)
            ) : (
              <p>Aucun mouvement du siège aujourd’hui.</p>
            )}
            <button className="link" onClick={() => go('Statistiques')}>
              Voir le journal financier →
            </button>
          </section>
        </div>
      )}
      {tab === 1 && (
        <div className="store">
          {B.team.map(([name, cost, desc], i) => {
            const on = B.hired(g, i)
            return (
              <section className="panel bureau" key={i}>
                <Briefcase />
                <h3>{name}</h3>
                <small>{money(cost)} / jour · dès l’embauche</small>
                <p>{desc}</p>
                <button
                  className="secondary full"
                  disabled={!on && (g.cash < cost || e.staff.length > e.hq)}
                  onClick={() => act((st) => B.recruit(st, i))}
                >
                  {on ? 'Résilier' : e.staff.length > e.hq ? 'Siège complet' : 'Recruter'}
                </button>
                {on && (i === 2 || i === 3) && (
                  <>
                    <p>
                      {i === 2
                        ? '30 jours au tarif de base, si les fonds le permettent.'
                        : 'Commande 200 unités de chaque référence sous 20 pièces si possible.'}
                    </p>
                    <button
                      className="secondary full"
                      aria-pressed={i === 2 ? e.auto : e.restock}
                      onClick={() =>
                        act((st) => {
                          const b = B.office(st),
                            k = i === 2 ? 'auto' : 'restock'
                          b[k] = !b[k]
                          return b[k] ? 'Activé' : 'Désactivé'
                        })
                      }
                    >
                      {i === 2 ? 'Renouvellement' : 'Réassort'} ·{' '}
                      {(i === 2 ? e.auto : e.restock) ? 'Auto' : 'Manuel'}
                    </button>
                  </>
                )}
              </section>
            )
          })}
        </div>
      )}
      {tab === 2 && (
        <div className="store">
          {B.products.map(([name, cost, sale], i) => (
            <section className="panel bureau" key={i}>
              <ShoppingBag />
              <h3>{name}</h3>
              <small>
                {e.stock[i]} en stock · {fmt(e.sold[i])} vendus
              </small>
              <p>
                Prix {money(sale)} · marge unitaire {money(sale - cost)}. Ventes quotidiennes selon le public
                des artistes actifs.
              </p>
              <button
                disabled={g.cash < cost * 200}
                className="secondary full"
                onClick={() => act((st) => B.order(st, i))}
              >
                200 pièces · {money(cost * 200)}
              </button>
            </section>
          ))}
        </div>
      )}
      {tab === 3 && (
        <section className="panel bureau">
          <AudioLines />
          <h3>{f ? f.name : 'Ton festival · J' + (g.day + 3)}</h3>
          {f ? (
            <p>
              J{f.date} · {f.city} · {f.ids.map((id) => g.team.find((a) => a.id === id)?.name).join(' × ')} ·{' '}
              {money(f.price)} la place
            </p>
          ) : (
            <>
              <input
                placeholder="Nom du festival"
                maxLength={32}
                value={title}
                onChange={(ev) => T(ev.target.value)}
              />
              <select aria-label="Pays du festival" value={country} onChange={(ev) => C(ev.target.value)}>
                {I.countries.map((n) => (
                  <option key={n}>{n}</option>
                ))}
              </select>
              <p>
                Choisis 1 à 4 artistes disponibles dans trois jours. Chaque prestation coûte 30 d’énergie.
              </p>
              <div className="seasonNav">
                {active.map((a) => (
                  <button
                    key={a.id}
                    aria-pressed={ids.includes(a.id)}
                    disabled={
                      a.until < g.day + 3 || g.bookings.some((b) => b.day === g.day + 3 && b.artist === a.id)
                    }
                    onClick={() =>
                      F(ids.includes(a.id) ? ids.filter((i) => i !== a.id) : [...ids, a.id].slice(0, 4))
                    }
                  >
                    {a.name}
                  </button>
                ))}
              </div>
              {!active.length && (
                <button className="link" onClick={() => go('Explorer')}>
                  Recruter des artistes
                </button>
              )}
              <div className="switch">
                {[20, 35, 50].map((n) => (
                  <button key={n} aria-pressed={n === price} onClick={() => P(n)}>
                    {money(n)}
                  </button>
                ))}
              </div>
              <p>
                Estimation · {fmt(est)} entrées · {money(est * price - B.festivalCost(ids.length))} nets selon
                l’énergie du jour.
              </p>
              <button
                className="primary full"
                disabled={!ids.length || !title.trim() || g.cash < B.festivalCost(ids.length)}
                onClick={() => {
                  if (act((s) => B.festival(s, title, ids, country, price))) {
                    F([])
                    T('')
                  }
                }}
              >
                Réserver · {money(B.festivalCost(ids.length))}
              </button>
            </>
          )}
        </section>
      )}
      {tab === 4 && (
        <section className="panel bureau">
          <MapPin />
          <h3>
            {e.branches.length}/{e.hq * 4} antennes
          </h3>
          <p>
            35 000 € à l’ouverture puis 275 € par jour. Chaque antenne développe la popularité locale et les
            écoutes. Agrandis le siège pour ouvrir des antennes.
          </p>
          {I.countries.map((c) => (
            <div key={c} className="hitRow">
              <div>
                {c}
                <p>Influence locale +{g.industry?.local[c] || 0}</p>
              </div>
              <button
                className="secondary"
                disabled={!e.branches.includes(c) && (e.branches.length >= e.hq * 4 || g.cash < 35000)}
                onClick={() => act((s) => B.branch(s, c))}
              >
                {e.branches.includes(c) ? 'Fermer' : 'Ouvrir'}
              </button>
            </div>
          ))}
        </section>
      )}
      {tab === 5 && (
        <div className="split">
          <section className="panel bureau">
            <h3>Banque du label</h3>
            {g.dynasty?.loan ? (
              <>
                <p>
                  Reste à payer · {money(g.dynasty.loan)}. Prélèvement de 2 000 € par jour dans la limite du
                  solde disponible, avant les salaires.{' '}
                  {g.dynasty.dues > g.day ? 'Reprise J' + (g.dynasty.dues + 1) : ''}
                </p>
                <button
                  className="secondary full"
                  disabled={
                    g.dynasty.dues >= g.day || g.events.includes('delay' + Math.floor((g.day - 1) / 30))
                  }
                  onClick={() => act(Dyn.reschedule)}
                >
                  Reporter 3 jours · +1 000 € de dette
                </button>
                <button
                  className="link"
                  disabled={g.cash < g.dynasty.loan}
                  onClick={() => act((s) => Dyn.repay(s, true))}
                >
                  Solder le prêt
                </button>
              </>
            ) : (
              <>
                <p>50 000 € disponibles immédiatement. 27 échéances de 2 000 €, soit 54 000 € au total.</p>
                <button
                  className="secondary full"
                  onClick={() => {
                    if (confirm('Emprunter 50 000 € et rembourser 54 000 € ?')) act(Dyn.borrow)
                  }}
                >
                  Emprunter
                </button>
              </>
            )}
            <h3>Investisseur</h3>
            {g.events.includes('investor') ? (
              <p>Solde à reverser · {money(e.debt)}</p>
            ) : (
              <>
                <p>
                  Un apport unique de 100 000 € contre 15 % des prochaines recettes du label, jusqu’à 130 000
                  € reversés.
                </p>
                <button
                  className="primary full"
                  onClick={() => {
                    if (confirm('Accepter ces conditions de financement ?')) act(B.fund)
                  }}
                >
                  Lever 100 000 €
                </button>
              </>
            )}
          </section>
          <section className="panel bureau">
            <h3>Acquisitions</h3>
            <p>
              Dès le siège 3. Chaque filiale reverse 6 % de son budget par jour, limités à 0,06 € par fan.
              Elle reste classée séparément.
            </p>
            {rivals.map((n, i) => (
              <div className="hitRow" key={i}>
                <div>
                  {n}
                  <p>{Dyn.closed(g, i) ? 'Faillite' : money(B.price(g, i))}</p>
                </div>
                <button
                  disabled={
                    Dyn.allied(g)?.i === i ||
                    Dyn.closed(g, i) ||
                    e.owned.includes(i) ||
                    e.hq < 2 ||
                    g.cash < B.price(g, i)
                  }
                  className="secondary"
                  onClick={() => {
                    if (confirm('Racheter ' + n + ' pour ' + money(B.price(g, i)) + ' ?'))
                      act((s) => B.acquire(s, i))
                  }}
                >
                  {e.owned.includes(i) ? 'Filiale' : 'Racheter'}
                </button>
              </div>
            ))}
          </section>
        </div>
      )}
    </>
  )
}
