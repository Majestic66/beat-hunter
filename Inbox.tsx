import { advice, draftFromMessage, type Draft } from './guidance'
import { progress, projectBrief, units } from './projects'
import { ProjectChoice } from './ProjectView'
import { context, biographicalAnswer } from './persona'
import { Voice, cloudAvailable, deviceAvailable, generate, attachReply } from './voice'
import { Sparkles } from 'lucide-react'
import { push } from './dialogue'
import { discussRequest } from './initiatives'
import { RequestCard } from './RequestView'
import { nextStory } from './soul'
import React, { useEffect, useRef, useState } from 'react'
import { ArrowLeft, MessagesSquare, Send, Search, MicVocal, CheckCheck } from 'lucide-react'
import type { PanelProps } from './IndustryView'
import type { Game } from './engine'
import { Story } from './SoulView'
import { Echoes } from './LegacyStories'
import { CommunityTools } from './SocialView'
import { threads, unread, pressUnread, pressKey } from './threads'
import { exchange, talk, suggestions, manager, tourManager } from './dialogue'
import * as W from './world'
import './inbox.css'
export function Launcher({
  g,
  page,
  go,
  mobile = false,
}: Pick<PanelProps, 'g' | 'go'> & { page: string; mobile?: boolean }) {
  const n = unread(g)
  return (
    <button
      className={mobile ? 'dmTab' : 'dmFloat'}
      hidden={!mobile && page === 'Messages'}
      aria-current={page === 'Messages' ? 'page' : undefined}
      onClick={() => go('Messages')}
    >
      <MessagesSquare />
      Messages<span aria-live="polite">{n > 0 && <b>{n}</b>}</span>
    </button>
  )
}
export function Inbox({
  g,
  go,
  act,
  id,
  open,
  portrait,
  prepare,
  save,
}: PanelProps & {
  id: string
  open: (x: string) => void
  portrait: (a: Game['team'][number]) => React.ReactNode
  prepare: (draft: Draft) => void
  save: (fn: (s: Game) => void) => void
}) {
  const [search, setSearch] = useState(''),
    [only, filter] = useState(false),
    [draft, set] = useState<Record<string, string>>({})
  const list = threads(g),
    t = list.find((x) => x.id === id),
    a = t?.a,
    press = id === 'press',
    key = press ? pressKey(g) : t?.key,
    body = useRef<HTMLDivElement>(null)
  const visible = list.filter(
    (x) =>
      (!only || x.unread || x.id === id) &&
      [x.name, x.preview].join(' ').toLowerCase().includes(search.toLowerCase()),
  )
  const person = t?.role ? t : null
  const [typing, typingFor] = useState(0)

  const [mode, choose] = useState<Voice>('script')
  const [options, toggle] = useState(false)
  const [cloud, setCloud] = useState<boolean>(),
    [device, setDevice] = useState(false)
  const [notice, notify] = useState('')
  const manual = useRef(false)
  const live = useRef<AbortController | null>(null)
  useEffect(() => {
    let alive = true
    let saved: string | null = null
    try {
      saved = sessionStorage.getItem('bh.voice')
    } catch {}
    void deviceAvailable().then((available) => {
      if (!alive) return
      setDevice(available)
      if (available && (saved === null || saved === 'device') && !manual.current && !live.current)
        choose('device')
    })
    if (saved === 'cloud') {
      void cloudAvailable().then((available) => {
        if (!alive) return
        setCloud(available)
        if (available && !live.current && !manual.current) choose('cloud')
      })
    }
    return () => {
      alive = false
    }
  }, [])
  useEffect(() => {
    if (!options || cloud !== undefined) return
    let alive = true
    void cloudAvailable().then((value) => {
      if (alive) setCloud(value)
    })
    return () => {
      alive = false
    }
  }, [options, cloud])
  function changeMode(value: Voice) {
    manual.current = true
    live.current?.abort()
    live.current = null
    choose(value)
    typingFor(0)
    notify('')
    toggle(false)
    try {
      sessionStorage.setItem('bh.voice', value)
    } catch {}
  }
  useEffect(() => {
    typingFor(0)
    notify('')
    toggle(false)
    return () => {
      live.current?.abort()
      live.current = null
    }
  }, [id, g.day, g.chat.seed])
  useEffect(() => {
    if (!typing || mode !== 'script') return
    const timer = setTimeout(() => typingFor(0), 450)
    return () => clearTimeout(timer)
  }, [typing, mode])
  const active = person ? person.active : a && a.until >= g.day,
    txt = draft[id] || ''
  const mail =
    g.world?.mail
      .filter((m) => m.id === id)
      .slice()
      .reverse() || []
  const history = g.chat.history.filter((m) => m.id === id)
  const pending = mail.find((m) => !m.answer && m.day === g.day)
  useEffect(() => {
    if (key && g.chat.seen[id] !== key)
      save((s) => {
        s.chat.seen[id] = key
      })
  }, [id, key])
  useEffect(() => {
    const el = body.current
    if (el) {
      const choice = el.querySelector('.dmChoice')
      el.scrollTop = press ? 0 : el.scrollHeight
      if (!t?.request && choice && history.at(-1)?.day !== g.day)
        el.scrollTop += choice.getBoundingClientRect().top - el.getBoundingClientRect().top - 10
    }
    if (el && options) el.scrollTop = 0
  }, [id, key, history.length, pending?.day, typing, options])

  async function send(text: string) {
    if (!active || !text.trim() || typing) return
    const out = text.trim().slice(0, 320)
    const n = g.chat.seq + 1
    const controller = new AbortController()
    live.current = controller
    typingFor(n)
    notify('')
    let fallback = ''
    let precise = false
    save((s) => {
      const bio = biographicalAnswer(s, id, out)
      const draft = draftFromMessage(s, id, out)
      const tip = advice(s, id, out)
      if (draft) {
        push(s, id, out, draft.line, 'draft', 2)
        precise = true
      } else if (tip) {
        push(s, id, out, tip, 'advice', 2)
        precise = true
      } else if (discussRequest(s, id, out)) precise = true
      else if (bio) push(s, id, out, bio, 'bio', 2)
      else if (a) exchange(s, a, out)
      else talk(s, id, out)
      fallback = s.chat.history.at(-1)?.text || ''
    })
    if (text === txt) set({ ...draft, [id]: '' })
    if (mode === 'script') return
    if (precise) {
      typingFor(0)
      return
    }
    const timer = setTimeout(() => controller.abort('timeout'), mode === 'device' ? 4500 : 11500)
    try {
      const cancelled = new Promise<never>((_, reject) => {
        controller.signal.addEventListener('abort', () => reject(Error('aborted')), { once: true })
      })
      const line = await Promise.race([generate(mode, context(g, id, out), controller.signal), cancelled])
      if (!controller.signal.aborted)
        save((s) => {
          attachReply(s, id, g.chat.seed, g.day, n, out, fallback, line, mode)
        })
    } catch (err) {
      if (
        live.current === controller &&
        (!controller.signal.aborted || controller.signal.reason === 'timeout')
      ) {
        const fallbackMode = mode === 'cloud' && device ? 'device' : 'script'
        changeMode(fallbackMode)
        const reason =
          err instanceof Error && err.message === 'quota' ? 'Limite IA atteinte' : 'Réponse IA indisponible'
        notify(reason + ' · réponse du jeu' + (fallbackMode === 'device' ? ' · IA locale pour la suite' : ''))
      }
    } finally {
      clearTimeout(timer)
      if (live.current === controller) typingFor(0)
    }
  }
  const last = history.at(-1)
  const draftAction =
    active && last?.topic === 'draft' && last.day === g.day ? draftFromMessage(g, id, last.out) : undefined
  const plan = g.projects?.active?.id === id ? progress(g) : undefined
  const prompts = [
    ...(projectBrief(g, id) ? ['Notre projet ?'] : []),
    ...(a || id === manager || id === tourManager ? ['On fait quoi ?'] : []),
    ...(a || id === tourManager ? ['Un concert à Toulouse ?'] : []),
    ...(a && g.team.some((t) => t.id !== a.id && t.until >= g.day) ? ['Un duo avec qui ?'] : []),
    ...(g.projects?.history.some((h) => h.id === id) ? ['Notre dernier projet ?'] : []),
  ]
  return (
    <div className={'dm ' + (t || press ? 'dmOpen' : '')}>
      <div className="dmList">
        <div className="dmControls">
          <label>
            <Search size={16} />
            <input
              aria-label="Rechercher une discussion"
              placeholder="Rechercher…"
              value={search}
              onChange={(e) => setSearch(e.target.value)}
            />
          </label>
          <div>
            {['Toutes', 'Non lues'].map((l, i) => (
              <button key={l} aria-pressed={only === !!i} onClick={() => filter(!!i)}>
                {l}
              </button>
            ))}
          </div>
        </div>
        {visible.map((x) => (
          <button key={x.id} className="dmContact" aria-pressed={id === x.id} onClick={() => open(x.id)}>
            {x.a ? (
              portrait(x.a)
            ) : (
              <span className="dmInitial">{x.id === manager ? 'IM' : x.name.slice(0, 2).toUpperCase()}</span>
            )}
            <div>
              <strong>{x.name}</strong>
              <span>{x.preview}</span>
            </div>
            <small>
              {x.request ? (
                <b className="rqDue">{x.request.phase === 'accepted' ? 'J' + x.request.due : '!'}</b>
              ) : x.day ? (
                'J' + x.day
              ) : (
                ''
              )}
              {x.unread ? <i aria-label="Non lu" /> : x.pending ? ' •' : ''}
            </small>
          </button>
        ))}
        {(!only || pressUnread(g) || press) && 'presse & sponsors'.includes(search.toLowerCase()) && (
          <button className="dmContact" aria-pressed={press} onClick={() => open('press')}>
            <MicVocal />
            <div>
              <strong>Presse & sponsors</strong>
              <span>Interview · Semaine {pressKey(g)}</span>
            </div>
            {pressUnread(g) && (
              <small>
                <i aria-label="Non lu" />
              </small>
            )}
          </button>
        )}
        {!visible.length && (
          <p>
            {search
              ? 'Aucun contact trouvé'
              : only
                ? 'Toutes les discussions sont lues.'
                : 'Signe ton premier artiste pour discuter.'}
          </p>
        )}
      </div>
      {!t && !press ? (
        <div className="dmEmpty">
          <MessagesSquare size={48} />
          <h3>Dans les coulisses</h3>
          <p>Choisis une discussion pour lire tes messages.</p>
        </div>
      ) : (
        <div className="dmPane">
          <div className="dmHead">
            <button aria-label="Retour aux discussions" onClick={() => open('')}>
              <ArrowLeft />
            </button>
            {a ? (
              portrait(a)
            ) : person ? (
              <span className="dmInitial">
                {person.id === manager ? 'IM' : person.name.slice(0, 2).toUpperCase()}
              </span>
            ) : (
              <MicVocal />
            )}
            <div>
              <strong>{t?.name || 'Presse & sponsors'}</strong>
              <small>
                {a
                  ? active
                    ? W.trait(a) + ' · ' + W.trust(a) + ' % de confiance'
                    : 'Contrat terminé'
                  : person
                    ? person.active
                      ? person.role
                      : 'Activité suspendue'
                    : 'Relations publiques'}
              </small>
            </div>
            {active && (
              <button
                className="voiceButton"
                aria-label="Mode de dialogue"
                aria-expanded={options}
                onClick={() => toggle(!options)}
              >
                <Sparkles size={16} /> {mode === 'script' ? 'IA' : mode === 'device' ? 'Local' : 'Qwen'}
              </button>
            )}
            {a && <button onClick={() => go('Artistes', id)}>Profil</button>}
          </div>
          <div className="dmBody" key={id} ref={body}>
            {options && active && (
              <section className="voiceSettings">
                <h3>Voix des personnages</h3>
                <p>
                  Tout le jeu fonctionne gratuitement avec les dialogues intégrés. Les conseils et les
                  décisions sont calculés dans la partie.
                </p>
                <button aria-pressed={mode === 'script'} onClick={() => changeMode('script')}>
                  Dialogues du jeu · hors ligne et sans limite
                </button>
                <button
                  aria-pressed={mode === 'device'}
                  disabled={!device}
                  onClick={() => changeMode('device')}
                >
                  IA sur cet appareil · {device ? 'déjà installée' : 'modèle français indisponible'}
                </button>
                <p>
                  Aucun modèle à télécharger. Si le navigateur dispose déjà du modèle français, il peut
                  répondre sur l’appareil. En cas d’erreur, les dialogues intégrés prennent le relais.
                </p>
                {cloud && (
                  <p>
                    Qwen est facultatif et limité. Ton message, des extraits et les faits de la partie passent
                    par Vercel et Cloudflare. Évite les données personnelles. L’IA peut se tromper.
                  </p>
                )}
                <button aria-pressed={mode === 'cloud'} disabled={!cloud} onClick={() => changeMode('cloud')}>
                  {cloud
                    ? 'Activer Qwen 3.8 pour cet onglet'
                    : cloud === undefined
                      ? 'Vérification du service…'
                      : 'Qwen · accès distant désactivé'}
                </button>
                <button onClick={() => toggle(false)}>Fermer</button>
              </section>
            )}
            {press ? (
              <CommunityTools g={g} go={go} act={act} inbox />
            ) : (
              <>
                {[
                  ...mail
                    .filter((m) => m.answer || !active || m.day !== g.day)
                    .map((m) => ({
                      day: m.day,
                      node: (
                        <>
                          <div className="bubble">{m.question}</div>
                          <small>{m.answer || 'Proposition expirée'}</small>
                        </>
                      ),
                    })),
                  ...(pending
                    ? [
                        {
                          day: g.day,
                          node: a && active && pending && (
                            <div className="dmChoice">
                              <small>J{pending.day} · Dernier délai aujourd’hui</small>
                              <p>{pending.question}</p>
                              <button
                                disabled={g.cash < 5000}
                                onClick={() => act((s) => W.reply(s, id, pending.day, true))}
                              >
                                Financer · 5 000 € · +{W.audience(a)} fans · +{Math.min(100 - W.trust(a), 10)}{' '}
                                confiance
                              </button>
                              <button onClick={() => act((s) => W.reply(s, id, pending.day, false))}>
                                Pause · +{Math.min(100 - a.energy, W.recovery(a))} énergie · +2 réputation · +
                                {Math.min(100 - W.trust(a), 4)} confiance
                              </button>
                            </div>
                          ),
                        },
                      ]
                    : []),
                  ...(a &&
                  (g.journal?.pending?.id === id ||
                    g.journal?.entries?.some((x) => x.includes(a.name)) ||
                    g.memories?.echoes.some((e) => e.artist === id && e.day <= g.day) ||
                    nextStory(g)?.a.id === id)
                    ? [
                        {
                          day: g.day,
                          node: (
                            <>
                              {a && <Story g={g} go={go} act={act} portrait={portrait} contact={id} />}
                              {a && <Echoes g={g} go={go} act={act} contact={id} />}
                            </>
                          ),
                        },
                      ]
                    : []),
                  ...history.map((m) => ({
                    day: m.day,
                    node: (
                      <>
                        {m.out && (
                          <div className="bubble mine">
                            {m.out} <CheckCheck size={14} />
                          </div>
                        )}
                        {m.text && (
                          <div className="bubble">
                            {typing === m.n ? (
                              <span role="status" className="dmTyping">
                                En train d’écrire…
                              </span>
                            ) : (
                              <>
                                {m.text}
                                {draftAction && m === last && (
                                  <button className="draftLink" onClick={() => prepare(draftAction)}>
                                    {draftAction.label} →
                                  </button>
                                )}
                                {m.source && (
                                  <small className="aiOrigin">
                                    {m.source === 'cloud' ? 'Qwen' : 'IA locale'}
                                  </small>
                                )}
                              </>
                            )}
                          </div>
                        )}
                      </>
                    ),
                  })),
                ]
                  .sort((a, b) => a.day - b.day)
                  .map((x, i, arr) => (
                    <React.Fragment key={i}>
                      {x.day !== arr[i - 1]?.day && <small>Jour {x.day}</small>}
                      {x.node}
                    </React.Fragment>
                  ))}
                {plan?.decision && (
                  <section className="dmPlan">
                    <small>
                      {plan.path.title} · {plan.count}/{units(plan.p.path, plan.target)} · fin J{plan.due}
                    </small>
                    <ProjectChoice g={g} act={act} />
                  </section>
                )}
                {t?.request && <RequestCard g={g} r={t.request} go={go} act={act} />}
              </>
            )}
          </div>
          {active && (
            <div className="dmWrite">
              {notice && <small role="status">{notice}</small>}
              <div key={id + history.at(-1)?.n}>
                {[
                  ...new Set([
                    ...prompts,
                    ...(t?.request
                      ? [
                          'Tu te souviens de la dernière fois ?',
                          ...(t.request.phase === 'accepted'
                            ? ['On en est où ?', 'Quel délai ?', 'Quel budget ?']
                            : ['Pourquoi maintenant ?', 'Quel budget ?', 'Quel délai ?', 'Un autre plan ?']),
                        ]
                      : mode === 'script'
                        ? [...suggestions(g, id, a), 'Tes débuts ?', 'Ton rêve ?']
                        : [
                            'Tu peux préciser ?',
                            'Tes débuts ?',
                            'Ton rêve ?',
                            'Comment tu te sens ?',
                            'Et la suite ?',
                          ]),
                  ]),
                ].map((q) => (
                  <button key={q} disabled={!!typing} onClick={() => send(q)}>
                    {q}
                  </button>
                ))}
              </div>
              <form
                onSubmit={(e) => {
                  e.preventDefault()
                  send(txt)
                }}
              >
                <input
                  aria-label="Message"
                  value={txt}
                  onChange={(e) => set({ ...draft, [id]: e.target.value })}
                  maxLength={320}
                  placeholder="Écrire un message…"
                />
                <button aria-label="Envoyer" disabled={!!typing || !txt.trim()}>
                  <Send size={18} />
                </button>
              </form>
            </div>
          )}
        </div>
      )}
    </div>
  )
}
