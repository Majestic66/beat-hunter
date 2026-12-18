import { cleanLine, directions } from './voiceRules.js'
import { context } from './persona'
import type { Game } from './engine'
export type Voice = 'script' | 'device' | 'cloud'
const model = () => (globalThis as any).LanguageModel
const language = {
  expectedInputs: [{ type: 'text', languages: ['fr'] }],
  expectedOutputs: [{ type: 'text', languages: ['fr'] }],
}
export async function deviceAvailable() {
  try {
    return (await model()?.availability(language)) === 'available'
  } catch {
    return false
  }
}
export async function cloudAvailable() {
  try {
    return (
      (await (await fetch('/api/dialogue', { cache: 'no-store', signal: AbortSignal.timeout(4000) })).json())
        .enabled === true
    )
  } catch {
    return false
  }
}
export async function generate(provider: Voice, data: ReturnType<typeof context>, signal: AbortSignal) {
  let raw
  if (provider === 'device') {
    if (!(await deviceAvailable()) || signal.aborted) throw Error('unavailable')
    const session = await model().create({
      ...language,
      initialPrompts: [{ role: 'system', content: directions }],
      signal,
    })
    try {
      raw = await session.prompt(JSON.stringify(data), { signal })
    } finally {
      session.destroy()
    }
  } else if (provider === 'cloud') {
    const response = await fetch('/api/dialogue', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(data),
      signal,
      redirect: 'error',
    })
    if (response.status === 429) throw Error('quota')
    if (!response.ok) throw Error('service')
    raw = (await response.json()).line
  }
  const line = cleanLine(raw, data)
  if (!line) throw Error('invalid')
  return line
}
export function attachReply(
  s: Game,
  id: string,
  seed: string,
  day: number,
  n: number,
  out: string,
  fallback: string,
  line: string,
  source: Voice,
) {
  if (s.chat.seed !== seed || s.day !== day) return false
  const m = s.chat.history.filter((x) => x.id === id).at(-1)
  if (!m || m.n !== n || m.out !== out || m.text !== fallback) return false
  m.text = line
  m.source = source
  return true
}
