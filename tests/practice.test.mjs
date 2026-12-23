import assert from 'node:assert/strict'
import { test } from 'node:test'
import { Practice } from '../src/lib/practice.ts'
import { positions } from '../src/data/chords/catalog.ts'
import { suggestionFor, suggestions } from '../src/data/chords/practice.ts'

test('starts silently with one open tablature and a confirmed Am', () => {
  const state = new Practice()
  assert.equal(state.automatic, false)
  assert.equal(state.tabVisible, true)
  assert.equal(state.comparing, false)
  assert.equal(state.active, 'Am')
  assert.deepEqual(state.columns, ['Am'])
})

test('browsing a root with choices keeps the last confirmed position', () => {
  const state = new Practice()
  state.automatic = true
  state.browse('C')
  assert.equal(state.active, 'C')
  for (const root of ['A', 'G', 'E', 'D', 'F']) {
    state.browse(root)
    assert.equal(state.root, root)
    assert.equal(state.active, 'C')
    assert.deepEqual(state.columns, ['C'])
  }
  state.select('F-barre')
  assert.deepEqual(state.columns, ['F-barre'])
  state.select('F-three')
  assert.deepEqual(state.columns, ['F-three'])
})

test('compare, collapse, change, reopen and return to a single chord', () => {
  const state = new Practice()
  state.toggleComparison()
  assert.deepEqual(state.columns, ['Am'])
  assert.equal(suggestionFor(state.active, state.columns).to, 'C')
  assert.deepEqual(state.columns, ['Am'])
  state.select('C')
  state.select('Am')
  state.tabVisible = false
  state.browse('C')
  assert.equal(state.tabVisible, false)
  assert.deepEqual(state.columns, ['Am', 'C'])
  state.tabVisible = true
  assert.equal(state.active, 'C')
  state.toggleComparison()
  assert.deepEqual(state.columns, ['C'])
})

test('all positions fit in a comparison, including both Fs, with no duplicate', () => {
  const state = new Practice()
  state.toggleComparison()
  for (const item of positions) state.select(item.id)
  assert.equal(state.columns.length, 14)
  state.select('F-three')
  state.remove('F-three')
  assert.equal(state.active, 'F-barre')
  state.remove('C')
  assert.equal(state.active, 'F-barre')
  for (const id of [...state.columns]) state.remove(id)
  assert.deepEqual(state.columns, [state.active])
  assert.equal(state.columns.length, 1)
})

test('all suggestions are optional, available and skip already selected shapes', () => {
  const ids = positions.map(item => item.id)
  for (const id of ids) {
    const selected = [id]
    for (const next of suggestions[id]) {
      assert.ok(ids.includes(next.to))
      assert.ok(!selected.includes(next.to))
      assert.equal(suggestionFor(id, selected), next)
      selected.push(next.to)
    }
    assert.equal(suggestionFor(id, selected), undefined)
  }
})
