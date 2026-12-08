// Writes the raw LinkedIn POSITIONS snapshot to src/data/linkedin-positions.json.
// Usage: LINKEDIN_TOKEN=... node scripts/fetch-linkedin.mjs
// The token is read from the environment only and never written to disk.
import { writeFile } from 'node:fs/promises'

const token = process.env.LINKEDIN_TOKEN
if (!token) {
  console.error('Set LINKEDIN_TOKEN in the environment.')
  process.exit(1)
}

const response = await fetch('https://api.linkedin.com/rest/memberSnapshotData?q=criteria&domain=POSITIONS', {
  headers: { Authorization: `Bearer ${token}`, 'Linkedin-Version': '202312' },
})
const body = await response.json().catch(() => null)
const rows = body?.elements?.find(element => element?.snapshotDomain === 'POSITIONS')?.snapshotData
// Keep the last good file when the call fails or returns an unexpected shape.
if (!response.ok || !Array.isArray(rows)) {
  console.error(`LinkedIn returned ${response.status}; existing data left unchanged.`)
  process.exit(1)
}
await writeFile(new URL('../src/data/linkedin-positions.json', import.meta.url), `${JSON.stringify(body, null, 2)}\n`)
console.log(`Saved ${rows.length} positions. Compare them with the approved text before publishing (see AGENTS.md).`)
