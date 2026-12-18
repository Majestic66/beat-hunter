import { quotaConfigured, reserveQuota } from '../quota-client.mjs'
import { directions, cleanLine } from '../voiceRules.js'
const buckets = new Map()
function admit(ip) {
  const minute = Math.floor(Date.now() / 60000)
  for (const [k, v] of buckets) if (v.minute !== minute) buckets.delete(k)
  const n = buckets.get(ip)?.n || 0
  if (n >= 6 || buckets.size > 512) return false
  buckets.set(ip, { minute, n: n + 1 })
  return true
}
function valid(data) {
  return (
    data &&
    typeof data.persona?.nom === 'string' &&
    typeof data.persona?.role === 'string' &&
    Number.isSafeInteger(data.facts?.jour) &&
    typeof data.message === 'string' &&
    data.message.trim() &&
    data.message.length <= 340 &&
    Array.isArray(data.thread) &&
    data.thread.length <= 7 &&
    data.thread.every(
      (x) =>
        Array.isArray(x) &&
        x.length === 3 &&
        Number.isSafeInteger(x[0]) &&
        x.slice(1).every((y) => typeof y === 'string' && y.length <= 340),
    )
  )
}
export default async function handler(req, res) {
  res.setHeader('Cache-Control', 'private, no-store')
  const account = process.env.CLOUDFLARE_ACCOUNT_ID
  const token = process.env.CLOUDFLARE_AI_TOKEN
  const enabled = quotaConfigured() && !!token && /^[a-f0-9]{32}$/i.test(account || '')
  const end = (status, body = {}) => res.status(status).json(body)
  if (req.method === 'GET') return end(200, { enabled })
  if (req.method !== 'POST') return end(405)
  if (!enabled) return end(503)
  if (
    req.headers.origin !== 'https://' + req.headers.host &&
    !(req.headers.host?.startsWith('localhost:') && req.headers.origin === 'http://' + req.headers.host)
  )
    return end(403)
  if (!req.headers['content-type']?.startsWith('application/json')) return end(415)
  try {
    const input = req.body
    if (!valid(input)) return end(400)
    const { persona, facts, thread, message } = input
    const data = { persona, facts, thread, message }
    const content = JSON.stringify(data)
    if (Buffer.byteLength(content) > 9500) return end(413)
    if (!admit(req.headers['x-real-ip'] || req.socket?.remoteAddress || 'unknown')) return end(429)
    const quota = await reserveQuota()
    if (quota !== 204) return end(quota)
    const result = await fetch(
      'https://api.cloudflare.com/client/v4/accounts/' + account + '/ai/v1/chat/completions',
      {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + token, 'Content-Type': 'application/json' },
        body: JSON.stringify({
          model: '@cf/qwen/qwen3.8-27b',
          messages: [
            { role: 'system', content: directions },
            { role: 'user', content },
          ],
          max_tokens: 200,
          temperature: 0.83,
          chat_template_kwargs: { enable_thinking: false },
          stream: false,
        }),
        signal: AbortSignal.timeout(8000),
        redirect: 'error',
      },
    )
    if (!result.ok) return end(result.status === 429 ? 429 : 502)
    const choice = (await result.json()).choices?.[0]
    const line = choice?.finish_reason === 'stop' && cleanLine(choice.message?.content, data)
    return line ? end(200, { line }) : end(502)
  } catch {
    return end(503)
  }
}
