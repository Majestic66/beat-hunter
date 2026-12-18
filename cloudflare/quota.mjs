// One named Durable Object for all environments sharing the AI account.
export class DailyQuota {
  constructor(ctx, env) {
    this.ctx = ctx
    this.env = env
  }
  async fetch(request) {
    if (request.method !== 'POST') return new Response(null, { status: 405 })
    const limit = Number(this.env.DAILY_CALL_LIMIT || 0)
    const units = Number(this.env.RESERVED_NEURONS_PER_CALL || 0)
    if (
      !Number.isSafeInteger(limit) ||
      limit < 1 ||
      limit > 100 ||
      !Number.isSafeInteger(units) ||
      units < 1 ||
      units > 8000
    )
      return new Response(null, { status: 503 })
    const allowed = await this.ctx.storage.transaction(async (tx) => {
      const day = new Date().toISOString().slice(0, 10)
      const previous = await tx.get('quota')
      if (
        previous !== undefined &&
        (!previous ||
          typeof previous.day !== 'string' ||
          previous.day > day ||
          !Number.isSafeInteger(previous.calls) ||
          previous.calls < 0 ||
          !Number.isSafeInteger(previous.units) ||
          previous.units < 0)
      )
        throw new Error('Invalid quota state')
      const q = previous?.day === day ? previous : { day, calls: 0, units: 0 }
      if (q.calls >= limit || q.units + units > 8000) return false
      await tx.put('quota', { day, calls: q.calls + 1, units: q.units + units })
      return true
    })
    return new Response(null, { status: allowed ? 204 : 429 })
  }
}
export default {
  async fetch(request, env) {
    if (request.method !== 'POST' || new URL(request.url).pathname !== '/reserve')
      return new Response(null, { status: 404 })
    if (!env.QUOTA_SECRET || request.headers.get('Authorization') !== `Bearer ${env.QUOTA_SECRET}`)
      return new Response(null, { status: 403 })
    try {
      return await env.QUOTA.get(env.QUOTA.idFromName('beat-hunter-account-global')).fetch(request)
    } catch {
      return new Response(null, { status: 503 })
    }
  },
}
