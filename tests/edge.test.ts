import assert from 'node:assert/strict'
import { test } from 'node:test'
import handler, { injectPositions } from '../netlify/edge-functions/linkedin.ts'

const snapshot = { elements: [{ snapshotDomain: 'POSITIONS', snapshotData: [{ Title: 'A</script><script>alert(1)</script>' }] }] }
const page = '<html><head><title>x</title></head><body></body></html>'

test('injects the snapshot as inert JSON that cannot close the script tag', () => {
  const html = injectPositions(page, snapshot)
  const json = html.match(/<script id="linkedin-positions" type="application\/json">(.*)<\/script><\/head>/)?.[1]
  assert.ok(json)
  assert.ok(!json.includes('</script>'))
  assert.deepEqual(JSON.parse(json), snapshot)
})

function run(env: Record<string, string>, api: () => Promise<Response>) {
  ;(globalThis as any).Netlify = { env: { get: (key: string) => env[key] } }
  const originalFetch = globalThis.fetch
  globalThis.fetch = api as typeof fetch
  const context = { next: async () => new Response(page, { headers: { 'content-type': 'text/html; charset=utf-8' } }) }
  return handler(new Request('https://larshoehn.de/'), context).finally(() => { globalThis.fetch = originalFetch })
}

test('serves fresh API data on each request when the token is set', async () => {
  const response = await run({ LINKEDIN_TOKEN: 't' }, async () => Response.json(snapshot))
  assert.ok(response)
  assert.match(await response.text(), /linkedin-positions/)
  assert.equal(response.headers.get('x-linkedin-source'), 'live')
  assert.match(response.headers.get('netlify-cdn-cache-control') ?? '', /max-age=60/)
})

test('falls back to the static page without token, on API errors or unexpected data', async () => {
  const cases: [Record<string, string>, () => Promise<Response>, string][] = [
    [{}, async () => Response.json(snapshot), 'LINKEDIN_TOKEN not set'],
    [{ LINKEDIN_TOKEN: 't' }, async () => new Response('{}', { status: 401 }), 'LinkedIn HTTP 401'],
    [{ LINKEDIN_TOKEN: 't' }, async () => Response.json({ elements: [] }), 'no POSITIONS in response'],
    [{ LINKEDIN_TOKEN: 't' }, async () => { throw new Error('network') }, 'LinkedIn unreachable'],
  ]
  for (const [env, api, reason] of cases) {
    const response = await run(env, api)
    assert.equal(response.headers.get('x-linkedin-source'), `bundled; ${reason}`)
    assert.doesNotMatch(await response.text(), /linkedin-positions/)
    assert.equal(response.headers.get('netlify-cdn-cache-control'), null)
  }
})
