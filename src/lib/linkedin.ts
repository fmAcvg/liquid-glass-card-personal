// Reads the raw LinkedIn Member Snapshot POSITIONS response. Strings stay verbatim;
// only ordering and grouping are derived, the way LinkedIn groups roles per employer.
export type Role = {
  id: string
  title: string
  company: string
  description: string
  location: string
  startedOn: string
  finishedOn: string
  range: string
  current: boolean
}

export type Station = { id: string; company: string; roles: Role[]; range: string; current: boolean }

const months = ['jan', 'feb', 'mar', 'apr', 'may', 'jun', 'jul', 'aug', 'sep', 'oct', 'nov', 'dec']

// "Oct 2026" or "2014" → sortable month number; anything else sorts last.
function monthKey(value: string): number {
  const match = value.trim().match(/^(?:([A-Za-z]{3})[a-z]*\.?\s+)?(\d{4})$/)
  if (!match) return -Infinity
  const month = match[1] ? months.indexOf(match[1].toLowerCase()) : 0
  return Number(match[2]) * 12 + Math.max(month, 0)
}

const text = (value: unknown) => (typeof value === 'string' ? value : '')

function positionsFrom(response: unknown): Record<string, unknown>[] {
  if (!response || typeof response !== 'object') return []
  const elements = (response as { elements?: unknown }).elements
  if (!Array.isArray(elements)) return []
  return elements
    .filter(element => element && typeof element === 'object' && (element as { snapshotDomain?: unknown }).snapshotDomain === 'POSITIONS')
    .flatMap(element => {
      const rows = (element as { snapshotData?: unknown }).snapshotData
      if (!Array.isArray(rows)) return []
      return rows.filter((row): row is Record<string, unknown> => !!row && typeof row === 'object')
    })
}

export function careerFromSnapshot(response: unknown): Station[] {
  const roles = positionsFrom(response)
    .filter(row => text(row['Title']).trim())
    .map((row, index): Role => {
      const startedOn = text(row['Started On']).trim()
      const finishedOn = text(row['Finished On']).trim()
      const current = !finishedOn
      return {
        id: `role-${index}`,
        title: text(row['Title']),
        company: text(row['Company Name']),
        description: text(row['Description']),
        location: text(row['Location']),
        startedOn,
        finishedOn,
        current,
        range: [startedOn, current ? 'present' : finishedOn].filter(Boolean).join(' – '),
      }
    })
    .sort((a, b) =>
      (b.current ? Infinity : monthKey(b.finishedOn)) - (a.current ? Infinity : monthKey(a.finishedOn))
      || monthKey(b.startedOn) - monthKey(a.startedOn))

  const stations: Station[] = []
  for (const role of roles) {
    const previous = stations[stations.length - 1]
    const sameCompany = previous && role.company.trim() && previous.company.trim().toLowerCase() === role.company.trim().toLowerCase()
    if (sameCompany) previous.roles.push(role)
    else stations.push({ id: `station-${stations.length}`, company: role.company, roles: [role], range: '', current: false })
  }
  for (const station of stations) {
    station.roles.sort((a, b) => monthKey(b.startedOn) - monthKey(a.startedOn) || 0)
    const earliest = station.roles.reduce((first, role) => (monthKey(role.startedOn) < monthKey(first.startedOn) ? role : first))
    const latest = station.roles.reduce((last, role) => (monthKey(role.finishedOn) > monthKey(last.finishedOn) ? role : last))
    station.current = station.roles.some(role => role.current)
    station.range = [earliest.startedOn, station.current ? 'present' : latest.finishedOn].filter(Boolean).join(' – ')
  }
  return stations
}
