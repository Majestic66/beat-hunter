export function quotaConfigured(env = process.env) {
  try {
    const u = new URL(env.DIALOGUE_QUOTA_URL)
    return (
      env.DIALOGUE_CLOUD_ENABLED === 'true' &&
      !!env.DIALOGUE_QUOTA_SECRET &&
      u.protocol === 'https:' &&
      u.pathname === '/reserve' &&
      !u.username &&
      !u.password &&
      !u.search &&
      !u.hash
    )
  } catch {
    return false
  }
}
export async function reserveQuota(env = process.env, transport = fetch) {
  if (!quotaConfigured(env)) return 503
  try {
    const r = await transport(env.DIALOGUE_QUOTA_URL, {
      method: 'POST',
      headers: { Authorization: `Bearer ${env.DIALOGUE_QUOTA_SECRET}` },
      signal: AbortSignal.timeout(2500),
      redirect: 'error',
    })
    return r.status === 204 ? 204 : r.status === 429 ? 429 : 503
  } catch {
    return 503
  }
}
