import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseChart, respell } from '../src/lib/music/song.ts'
import { positions, setSpelling } from '../src/data/chords/catalog.ts'

test('spaces share a bar, barlines and line breaks start a new one', () => {
  const { bars } = parseChart(' | C | Am | Dm G7 | C |\r\n\n A B C | D E F G')
  assert.deepEqual(bars.map(bar => bar.map(chord => chord.id)), [
    ['C'], ['Am'], ['Dm', 'G7'], ['C'], ['A', 'B', 'C'], ['D', 'E', 'F', 'G'],
  ])
})

test('mixed ASCII and Unicode spellings keep the same voicing in both directions', () => {
  const chart = 'dbm C#m | Gb7\nA♯ B♭ | F♯m'
  const { bars } = parseChart(chart)
  assert.deepEqual(bars.flat().map(p => p.symbol), ['D♭m', 'C♯m', 'G♭7', 'A♯', 'B♭', 'F♯m'])
  assert.equal(respell(chart, 'flat'), 'D♭m D♭m | G♭7\nB♭ B♭ | G♭m')
  assert.equal(respell(chart, 'sharp'), 'C♯m C♯m | F♯7\nA♯ A♯ | F♯m')
  assert.equal(respell('Gb | ?? Cmaj7', 'sharp'), 'F♯ | ?? Cmaj7')
  for (const mode of ['sharp', 'flat']) {
    setSpelling(mode)
    const input = positions.map(chord => chord.symbol).join('|')
    const parsed = parseChart(input)
    assert.deepEqual(parsed.bars.flat().map(p => p.id), positions.map(p => p.id))
    assert.deepEqual(parsed.bars.flat().map(p => p.shape), positions.map(p => p.shape))
  }
})

test('invalid input never produces a partial chart or silently changes time', () => {
  for (const bad of ['', ' ', '|', 'C||D', 'C | | F', 'CM', 'Cmaj7', 'C/G', 'Am7', '<b>', 'C D E F G']) {
    assert.ok(parseChart(bad).error, bad)
  }
  assert.match(parseChart('A B | D\nEm | X').error, /Compás 4/)
  assert.equal(parseChart('C|'.repeat(64)).bars.length, 64)
  assert.match(parseChart('C|'.repeat(65)).error, /64/)
})
