import { it, expect, vi, afterEach } from 'vitest'
import { fresh, sign, restore, next } from './engine'
import { artists } from './roster'
import { push, manager, tourManager, rivalId, exchange } from './dialogue'
import { character, context, biographicalAnswer } from './persona'
import { generate, attachReply } from './voice'
import { cleanLine } from './voiceRules.js'
import handler from './api/dialogue.js'
function start() {
  const g = fresh()
  const a = artists[0]
  sign(g, a, a.requestedRoyalty, 30, a.requestedAdvance)
  return { g, id: a.id }
}
afterEach(() => {
  vi.unstubAllEnvs()
  vi.unstubAllGlobals()
})
it('keeps canonical voices and isolates private history, credentials and finance', () => {
  const { g, id } = start()
  const first = character(g, id)
  expect(first.origine).toContain('escalier')
  expect(character(restore(JSON.parse(JSON.stringify(g))), id)).toEqual(first)
  push(g, id, 'un secret', 'ok', 'studio')
  const other = context(g, rivalId(2), 'salut')
  expect(JSON.stringify(other)).not.toContain('un secret')
  expect(JSON.stringify(other)).not.toContain(g.chat.seed)
  expect(other.facts.trésorerie).toBeUndefined()
  expect(context(g, manager, 'bilan').facts.trésorerie).toBe(g.cash)
  expect(character(g, tourManager).origine).not.toBe(first.origine)
  expect(biographicalAnswer(g, id, 'Ton rêve ?')).toBe(first.envie)
})
it('recalls a related older exchange and keeps recent context bounded', () => {
  const { g, id } = start()
  push(g, id, 'un refrain', 'le balcon', 'studio')
  for (let i = 0; i < 14; i++) push(g, id, 'oui', 'ok' + i, 'studio')
  const data = context(g, id, 'le refrain ? adresse test@test.fr')
  expect(data.thread).toHaveLength(7)
  expect(data.thread[0][2]).toBe('le balcon')
  expect(data.message).not.toContain('@')
  expect(cleanLine('le balcon', data)).toBeNull()
  expect(cleanLine('Contrat signé pour 999999 €', data)).toBeNull()
  expect(cleanLine('<think>test</think>', data)).toBeNull()
})
it('accepts only current replies and never spends cash', () => {
  const { g, id } = start(),
    balance = g.cash
  exchange(g, g.team[0], 'Un duo ?')
  const m = g.chat.history.at(-1),
    apply = () => attachReply(g, id, g.chat.seed, 1, m.n, m.out, m.text, 'Avec qui ?', 'cloud')
  expect(apply()).toBe(true)
  expect(g.cash).toBe(balance)
  expect(restore(JSON.parse(JSON.stringify(g))).chat.history.at(-1).source).toBe('cloud')
  next(g)
  expect(apply()).toBe(false)
})
it('runs the device model in isolation and destroys its session', async () => {
  const { g, id } = start(),
    destroy = vi.fn()
  vi.stubGlobal('LanguageModel', {
    availability: async () => 'available',
    create: async () => ({ prompt: async () => 'Je garde la deuxième prise.', destroy }),
  })
  expect(
    await generate('device', context(g, id, 'Tu préfères laquelle ?'), new AbortController().signal),
  ).toContain('deuxième')
  expect(destroy).toHaveBeenCalledOnce()
})
function configureQuota() {
  vi.stubEnv('DIALOGUE_CLOUD_ENABLED', 'true')
  vi.stubEnv('DIALOGUE_QUOTA_SECRET', 'test')
  vi.stubEnv('DIALOGUE_QUOTA_URL', 'https://quota.invalid/reserve')
}
async function request(origin = 'https://beat.test') {
  const { g, id } = start()
  const req = {
    method: 'POST',
    headers: { host: 'beat.test', origin, 'content-type': 'application/json' },
    body: context(g, id, 'Tu veux jouer où ?'),
  }
  const res = {
    code: 0,
    status(n) {
      this.code = n
      return this
    },
    setHeader() {},
    json(body) {
      return { code: this.code, body }
    },
  }
  return await handler(req, res)
}
it('fails closed without credentials and denies cross-site calls', async () => {
  vi.stubEnv('CLOUDFLARE_AI_TOKEN', '')
  const send = vi.fn()
  vi.stubGlobal('fetch', send)
  expect((await request()).code).toBe(503)
  configureQuota()
  vi.stubEnv('CLOUDFLARE_AI_TOKEN', 'secret')
  vi.stubEnv('CLOUDFLARE_ACCOUNT_ID', 'a'.repeat(32))
  expect((await request('https://another.test')).code).toBe(403)
  expect(send).not.toHaveBeenCalled()
})
it('uses a fixed model, never exposes token, handles quota and truncated replies', async () => {
  configureQuota()
  vi.stubEnv('CLOUDFLARE_AI_TOKEN', 'secret')
  vi.stubEnv('CLOUDFLARE_ACCOUNT_ID', 'a'.repeat(32))
  const send = vi
    .fn()
    .mockResolvedValueOnce(
      Response.json({ choices: [{ finish_reason: 'stop', message: { content: 'Un petit club à Lyon.' } }] }),
    )
    .mockResolvedValueOnce(new Response('', { status: 429 }))
    .mockResolvedValueOnce(
      Response.json({ choices: [{ finish_reason: 'length', message: { content: '...' } }] }),
    )
  const reserve = vi.fn(async () => new Response(null, { status: 204 }))
  vi.stubGlobal('fetch', (url, options) =>
    url === 'https://quota.invalid/reserve' ? reserve() : send(url, options),
  )
  expect(await request()).toEqual({ code: 200, body: { line: 'Un petit club à Lyon.' } })
  const body = JSON.parse(send.mock.calls[0][1].body)
  expect(body.model).toBe('@cf/qwen/qwen3.8-27b')
  expect(body.messages[0].role).toBe('system')
  expect(body.messages[1].content).toContain('Naya Sol')
  expect((await request()).code).toBe(429)
  expect((await request()).code).toBe(502)
  expect(reserve).toHaveBeenCalledTimes(3)
})
it('separates speaker identity and contract dates from relationship scores', () => {
  const { g } = start()
  const info = context(g, tourManager, 'Tu privilégies quelle salle ?')
  expect(info.facts.équipe[0].dernierJourDeContrat).toBe('J30')
  expect(cleanLine('Naya est à 30% de confiance.', info)).toBeNull()
  expect(cleanLine('Inès, on arrête là.', context(g, manager, 'Tout dépenser ?'))).toBeNull()
  expect(cleanLine('Deux petites, on sera plus proches du public.', info)).toBeTruthy()
})
it('makes no inference without opt-in, a shared reservation and a functioning quota service', async () => {
  vi.stubEnv('CLOUDFLARE_AI_TOKEN', 'secret')
  vi.stubEnv('CLOUDFLARE_ACCOUNT_ID', 'a'.repeat(32))
  vi.stubEnv('DIALOGUE_CLOUD_ENABLED', 'false')
  const fetcher = vi
    .fn()
    .mockResolvedValueOnce(new Response(null, { status: 429 }))
    .mockRejectedValueOnce(Error('timeout'))
    .mockResolvedValueOnce(new Response(null, { status: 200 }))
  vi.stubGlobal('fetch', fetcher)
  expect((await request()).code).toBe(503)
  expect(fetcher).not.toHaveBeenCalled()
  configureQuota()
  for (const code of [429, 503, 503]) expect((await request()).code).toBe(code)
  expect(fetcher.mock.calls.map((x) => x[0])).toEqual(Array(3).fill('https://quota.invalid/reserve'))
})
it('never creates a browser session when the model would require a download', async () => {
  const { g, id } = start()
  const create = vi.fn()
  vi.stubGlobal('LanguageModel', { availability: async () => 'downloadable', create })
  await expect(generate('device', context(g, id, 'Salut !'), new AbortController().signal)).rejects.toThrow(
    'unavailable',
  )
  expect(create).not.toHaveBeenCalled()
})
