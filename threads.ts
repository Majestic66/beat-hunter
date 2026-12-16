import { staff, expired } from './dialogue'
import type { Game } from './engine'
import { nextStory } from './soul'
import { week } from './industry'
export function threads(g: Game) {
  const story = nextStory(g)
  const artists = g.team.map((a) => {
    const id = a.id,
      m = g.world?.mail.find((x) => x.id === id),
      last = g.chat.history.filter((x) => x.id === id).at(-1),
      echo = g.memories?.echoes.filter((e) => e.artist === id && e.day <= g.day) || [],
      item = story?.a.id === id ? story : null
    const pending = !!((m && !m.answer && m.day === g.day) || item || echo.length) && a.until >= g.day
    const day = Math.max(last?.day || 0, m?.day || 0, ...echo.map((e) => e.day))
    const key = [
      last?.n,
      m?.day,
      item?.episode,
      echo.map((e) => e.day).join(','),
      g.journal?.entries.find((x) => x.includes(a.name)),
    ].join('|')
    return {
      a,
      id,
      name: a.name,
      role: '',
      active: a.until >= g.day,
      day,
      key,
      pending,
      unread: !!(last || (m && m.answer !== expired) || item || echo.length) && g.chat.seen[id] !== key,
      preview:
        item?.lines[1] ||
        (echo.length
          ? 'Un souvenir à partager'
          : last && last.day >= day
            ? last.text || 'Vous · ' + last.out
            : (m?.answer === expired ? expired : m?.question) || 'Écrire un message'),
    }
  })
  return [
    ...artists,
    ...staff(g).map((person) => {
      const last = g.chat.history.filter((x) => x.id === person.id).at(-1)
      const key = String(last?.n || 0)
      return {
        ...person,
        a: undefined as Game['team'][number] | undefined,
        key,
        pending: false,
        day: last?.day || 0,
        preview: last?.text || person.role,
        unread: !!last && g.chat.seen[person.id] !== key,
      }
    }),
  ]
    .map((t) => {
      const request = g.agenda?.open.find((r) => r.from === t.id)
      return {
        ...t,
        request,
        pending: t.pending || !!request,
        preview: request
          ? (request.phase === 'accepted' ? 'Promis · J' + request.due : 'À décider aujourd’hui') +
            ' · ' +
            request.message
          : t.preview,
      }
    })
    .sort(
      (x, y) =>
        Number(!!y.request) - Number(!!x.request) ||
        Number(y.unread) - Number(x.unread) ||
        Number(y.pending) - Number(x.pending) ||
        y.day - x.day,
    )
}
export const pressKey = (g: Game) => String(week(g.day))
export const pressUnread = (g: Game) =>
  g.team.length > 0 && g.chat.seen.press !== pressKey(g) && !g.events.includes('press' + week(g.day))
export const unread = (g: Game) => threads(g).filter((t) => t.unread).length + Number(pressUnread(g))
