import type { Game } from './engine'
import { nextStory } from './soul'
import { week } from './industry'
export function threads(g: Game) {
  const story = nextStory(g)
  return g.team
    .map((a) => {
      const id = a.id,
        m = g.world?.mail.find((x) => x.id === id),
        last = g.chat.history.filter((x) => x.id === id).at(-1),
        echo = g.memories?.echoes.filter((e) => e.artist === id && e.day <= g.day) || [],
        item = story?.a.id === id ? story : null
      const pending = !!((m && !m.answer) || item || echo.length) && a.until >= g.day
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
        day,
        key,
        pending,
        unread: !!(last || m || item || echo.length) && g.chat.seen[id] !== key,
        preview:
          item?.lines[1] ||
          (echo.length
            ? 'Un souvenir à partager'
            : last && last.day >= day
              ? last.text || 'Vous · ' + last.out
              : m?.question || 'Écrire un message'),
      }
    })
    .sort(
      (x, y) => Number(y.unread) - Number(x.unread) || Number(y.pending) - Number(x.pending) || y.day - x.day,
    )
}
export const pressKey = (g: Game) => String(week(g.day))
export const pressUnread = (g: Game) =>
  g.team.length > 0 && g.chat.seen.press !== pressKey(g) && !g.events.includes('press' + week(g.day))
export const unread = (g: Game) => threads(g).filter((t) => t.unread).length + Number(pressUnread(g))
