import { test } from 'node:test'
import assert from 'node:assert/strict'
import worker, { DailyQuota } from './cloudflare/quota.mjs'
import { reserveQuota } from './quota-client.mjs'
const req = () => new Request('https://example.invalid/reserve', { method: 'POST' })
function store() {
  let data = new Map(),
    queue = Promise.resolve()
  return {
    data,
    transaction(fn) {
      const p = queue.then(() => fn({ get: async (k) => data.get(k), put: async (k, v) => data.set(k, v) }))
      queue = p.catch(() => {})
      return p
    },
  }
}
const env = { DAILY_CALL_LIMIT: '100', RESERVED_NEURONS_PER_CALL: '80' }
test('concurrent requests, shared storage, restart', async () => {
  const storage = store()
  const a = new DailyQuota({ storage }, env),
    b = new DailyQuota({ storage }, env)
  const results = await Promise.all(Array.from({ length: 130 }, (_, i) => (i % 2 ? a : b).fetch(req())))
  assert.equal(results.filter((r) => r.status === 204).length, 100)
  assert.equal((await new DailyQuota({ storage }, env).fetch(req())).status, 429)
})
test('budget and UTC rollover', async () => {
  const storage = store()
  const a = new DailyQuota({ storage }, { ...env, RESERVED_NEURONS_PER_CALL: '5000' })
  assert.equal((await a.fetch(req())).status, 204)
  assert.equal((await a.fetch(req())).status, 429)
  storage.data.set('quota', { day: '2000-01-01', calls: 100, units: 8000 })
  assert.equal((await a.fetch(req())).status, 204)
})
test('disabled by default', async () => {
  assert.equal((await new DailyQuota({ storage: store() }, {}).fetch(req())).status, 503)
  assert.equal(await reserveQuota({}, () => assert.fail('network')), 503)
})
test('client fails closed', async () => {
  const e = {
    DIALOGUE_CLOUD_ENABLED: 'true',
    DIALOGUE_QUOTA_SECRET: 'fake',
    DIALOGUE_QUOTA_URL: 'https://example.invalid/reserve',
  }
  for (const status of [204, 429, 500, 200])
    assert.equal(
      await reserveQuota(e, async () => new Response(null, { status })),
      status === 204 || status === 429 ? status : 503,
    )
  assert.equal(
    await reserveQuota(e, async () => {
      throw Error('offline')
    }),
    503,
  )
})

test('only authenticated callers reach the shared object and storage failures deny requests', async () => {
  const send = (secret = 'dummy') =>
    worker.fetch(
      new Request('https://quota.invalid/reserve', {
        method: 'POST',
        headers: { Authorization: 'Bearer ' + secret },
      }),
      config,
    )
  const storage = store()
  const object = new DailyQuota({ storage }, { ...env, DAILY_CALL_LIMIT: '1' })
  const config = {
    QUOTA_SECRET: 'dummy',
    QUOTA: {
      idFromName: (name) => name,
      get: (name) => {
        assert.equal(name, 'beat-hunter-account-global')
        return object
      },
    },
  }
  assert.equal((await send('wrong')).status, 403)
  assert.equal((await send()).status, 204)
  assert.equal((await send()).status, 429)
  storage.data.set('quota', { day: '9999-12-31', calls: 0, units: 0 })
  assert.equal((await send()).status, 503)
  storage.transaction = async () => {
    throw new Error('offline')
  }
  assert.equal((await send()).status, 503)
})
