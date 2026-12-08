export type DescriptionBlock =
  | { kind: 'paragraph'; text: string }
  | { kind: 'list'; ordered: boolean; items: { text: string; value?: number }[] }

export function formatDescription(input: string, limit = 120): { blocks: DescriptionBlock[]; preview: string; expandable: boolean } {
  const blocks: DescriptionBlock[] = []
  let current: DescriptionBlock | undefined
  for (const rawLine of input.replace(/\r\n?/g, '\n').split('\n')) {
    const line = rawLine.trim()
    if (!line) {
      current = undefined
      continue
    }
    const marker = line.match(/^(?:[-*•]\s+|(\d+)[.)]\s+)(.+)$/)
    const value = marker?.[1] === undefined ? undefined : Number(marker[1])
    if (marker && (value === undefined || Number.isSafeInteger(value))) {
      const ordered = value !== undefined
      if (current?.kind !== 'list' || current.ordered !== ordered) {
        current = { kind: 'list', ordered, items: [] }
        blocks.push(current)
      }
      current.items.push(value === undefined ? { text: marker[2] } : { text: marker[2], value })
    } else if (current?.kind === 'list' && /^\s/.test(rawLine)) {
      current.items[current.items.length - 1].text += `\n${line}`
    } else if (current?.kind === 'paragraph') {
      current.text += `\n${line}`
    } else {
      current = { kind: 'paragraph', text: line }
      blocks.push(current)
    }
  }
  const first = blocks[0]
  const firstText = first?.kind === 'list' ? first.items[0].text : first?.text ?? ''
  const characters = Array.from(firstText)
  const preview = characters.length > limit
    ? `${characters.slice(0, limit).join('').replace(/\s+\S*$/u, '')}…`
    : firstText
  const expandable = blocks.length > 1 || (first?.kind === 'list' && first.items.length > 1) || preview !== firstText
  return { blocks, preview, expandable }
}
