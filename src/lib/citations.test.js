import test from 'node:test'
import assert from 'node:assert/strict'
import { findHighlightRange, linkifyCitations } from './citations.js'

test('linkifyCitations converts valid [n] markers and leaves code untouched', () => {
  const md = 'Claim one [1] and invalid [9].\n\n`code [1]`\n\n```\nblock [1]\n```'
  const out = linkifyCitations(md, [{ n: 1 }])
  assert.equal(
    out,
    'Claim one [1](#cite-1) and invalid [9].\n\n`code [1]`\n\n```\nblock [1]\n```'
  )
})

test('findHighlightRange matches across whitespace differences', () => {
  const text = 'Intro text.\n\nQuantum   computing\nuses   qubits and superposition for parallel search.'
  const snippet = 'Quantum computing uses qubits and superposition for parallel search.'
  const range = findHighlightRange(text, snippet)
  assert.ok(range)
  const matched = text.slice(range.start, range.end)
  assert.ok(matched.startsWith('Quantum'))
  assert.ok(matched.includes('superposition'))
})

test('findHighlightRange returns null when not found', () => {
  assert.equal(findHighlightRange('Hello world', 'Unrelated missing text'), null)
})
