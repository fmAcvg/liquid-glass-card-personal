// Netlify Edge Function: fetches the LinkedIn POSITIONS snapshot server-side on each page
// request and embeds it in the HTML, so the token never reaches the browser.
// Without LINKEDIN_TOKEN, or when LinkedIn fails, the static page with the bundled data is served.
// The `x-linkedin-source` header names the data source or fallback reason (never the token).
declare const Netlify: { env: { get(key: string): string | undefined } }

const endpoint = 'https://api.linkedin.com/rest/memberSnapshotData?q=criteria&domain=POSITIONS'

export function injectPositions(html: string, snapshot: unknown) {
  // `<` escaping keeps API text from closing the script element.
  const json = JSON.stringify(snapshot).replace(/</g, '\\u003c').replace(/\u2028/g, '\\u2028').replace(/\u2029/g, '\\u2029')
  return html.replace('</head>', `<script id="linkedin-positions" type="application/json">${json}</script></head>`)
}

async function fallback(context: { next(): Promise<Response> }, reason: string) {
  const page = await context.next()
  const response = new Response(page.body, page)
  response.headers.set('x-linkedin-source', `bundled; ${reason}`)
  return response
}

export default async (_request: Request, context: { next(): Promise<Response> }) => {
  const token = Netlify.env.get('LINKEDIN_TOKEN')
  if (!token) return fallback(context, 'LINKEDIN_TOKEN not set')
  let snapshot: any
  try {
    const api = await fetch(endpoint, {
      headers: { Authorization: `Bearer ${token}`, 'Linkedin-Version': '202312' },
      signal: AbortSignal.timeout(3000),
    })
    if (!api.ok) return fallback(context, `LinkedIn HTTP ${api.status}`)
    snapshot = await api.json()
  } catch (error) {
    return fallback(context, error instanceof Error && error.name === 'TimeoutError' ? 'LinkedIn timeout' : 'LinkedIn unreachable')
  }
  const rows = snapshot?.elements?.find((element: { snapshotDomain?: string }) => element?.snapshotDomain === 'POSITIONS')?.snapshotData
  if (!Array.isArray(rows) || rows.length === 0) return fallback(context, 'no POSITIONS in response')
  const page = await context.next()
  if (!page.headers.get('content-type')?.includes('text/html')) return page
  const response = new Response(injectPositions(await page.text(), snapshot), page)
  response.headers.delete('content-length')
  response.headers.set('x-linkedin-source', 'live')
  // Visitors get data at most a minute old; LinkedIn is not called for every single hit.
  response.headers.set('Netlify-CDN-Cache-Control', 'public, max-age=60, stale-while-revalidate=86400')
  return response
}

export const config = { path: '/', cache: 'manual' }
