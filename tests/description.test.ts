import assert from 'node:assert/strict'
import { test } from 'node:test'
import { formatDescription } from '../src/lib/description.ts'

test('keeps ordinary paragraphs and line breaks without rewriting sentences', () => {
  const input = 'First sentence. Second sentence.\nA second line.\n\nFinal paragraph.'
  assert.deepEqual(formatDescription(input).blocks, [
    { kind: 'paragraph', text: 'First sentence. Second sentence.\nA second line.' },
    { kind: 'paragraph', text: 'Final paragraph.' },
  ])
})

test('formats only explicit bullet markers and preserves the following paragraph', () => {
  const result = formatDescription('- First task\n• Second task\n* Third task\nA result, not an invented summary.')
  assert.deepEqual(result.blocks, [
    { kind: 'list', ordered: false, items: [{ text: 'First task' }, { text: 'Second task' }, { text: 'Third task' }] },
    { kind: 'paragraph', text: 'A result, not an invented summary.' },
  ])
})

test('keeps ordered-list numbers and indented continuations', () => {
  assert.deepEqual(formatDescription('3. One\n  continuation\n7) Two').blocks, [
    { kind: 'list', ordered: true, items: [{ text: 'One\ncontinuation', value: 3 }, { text: 'Two', value: 7 }] },
  ])
})

test('does not create details for a short single paragraph', () => {
  const result = formatDescription('A short description.')
  assert.equal(result.preview, 'A short description.')
  assert.equal(result.expandable, false)
})

test('truncates an excerpt at a word boundary while keeping the full text', () => {
  const input = 'Original wording that must not be summarized or generated.'
  const result = formatDescription(input, 22)
  assert.equal(result.preview, 'Original wording that…')
  assert.equal(result.blocks[0].text, input)
  assert.equal(result.expandable, true)
})

test('handles empty text, Windows newlines, Unicode and HTML-looking text', () => {
  assert.deepEqual(formatDescription(' \r\n ').blocks, [])
  assert.deepEqual(formatDescription('One\r\n\r\nTwo').blocks, [{ kind: 'paragraph', text: 'One' }, { kind: 'paragraph', text: 'Two' }])
  assert.equal(formatDescription('😀😀😀😀', 3).preview, '😀😀😀…')
  assert.equal(formatDescription('<script>alert(1)</script>').blocks[0].text, '<script>alert(1)</script>')
})

test('preserves very long descriptions without rewriting or dropping content', () => {
  const input = 'Original description text. '.repeat(1000).trim()
  const result = formatDescription(input)
  assert.equal(result.blocks[0].text, input)
  assert.ok(Array.from(result.preview).length <= 121)
  assert.equal(result.expandable, true)
})
