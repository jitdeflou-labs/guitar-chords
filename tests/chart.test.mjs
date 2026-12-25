import assert from 'node:assert/strict'
import { test } from 'node:test'
import { positions } from '../src/data/chords/catalog.ts'
import { renderChart } from '../src/lib/chart.ts'
import { parseChart } from '../src/lib/music/song.ts'

const song = { title: 'Mañana', author: 'Ángel', mode: 'arpeggio', bpm: 112 }

async function pdf(options) {
  const blob = renderChart({ ...song, ...options })
  assert.equal(blob.type, 'application/pdf')
  const data = await blob.text()
  assert.ok(data.startsWith('%PDF-'))
  assert.equal(data.length, blob.size)
  const start = Number(data.match(/startxref\n(\d+)\n%%EOF\n$/)[1])
  assert.equal(data.slice(start, start + 4), 'xref')
  const entries = [...data.slice(start).matchAll(/^(\d{10}) 00000 n /gm)]
  assert.equal(entries.length, [...data.matchAll(/^\d+ 0 obj$/gm)].length)
  entries.forEach(([, offset], index) => {
    assert.ok(data.startsWith(`${index + 1} 0 obj\n`, Number(offset)))
  })
  for (const [, size, content] of data.matchAll(/\/Length (\d+) >>\nstream\n([\s\S]*?)endstream/g)) {
    assert.equal(Number(size), content.length)
  }
  return data
}

test('the chord chart escapes PDF literals and preserves title, author, beat and mode', async () => {
  const data = await pdf({ ...parseChart('C | Am | Dm G7 | C'), title: 'Mañana (1) \\ fin' })
  assert.ok(data.includes('Ma\\361ana \\0501\\051 \\134 fin'))
  assert.ok(data.includes('\\301ngel'))
  assert.match(data, /4 compases.*4\/4.*112 BPM.*Arpegio/)
  assert.equal(data.match(/\(C\) Tj/g).length, 3) // two occurrences and a single diagram
  assert.match(data, /\/Count 1 /)
})

test('mixed spellings share one barre diagram and keep their own chord labels', async () => {
  const data = await pdf(parseChart('D#m Ebm | Ebm'))
  assert.equal(data.match(/\/ActualText <FEFF0044266f006d>/g).length, 2)
  assert.equal(data.match(/\/ActualText <FEFF0045266d006d>/g).length, 3)
  assert.equal(data.match(/\(6\) Tj/g).length, 1) // first fret of the shared diagram
})

test('the longest score paginates complete measures and all 36 diagrams', async () => {
  const bars = Array.from({ length: 64 }, (_, i) =>
    Array.from({ length: 4 }, (_, j) => positions[(i * 4 + j) % positions.length]),
  )
  const data = await pdf({ bars, mode: 'strum', title: 'W'.repeat(60), author: 'W'.repeat(60) })
  assert.match(data, /\/Count 3 /)
  assert.match(data, /64 compases.*Rasgueo/)
  assert.equal(data.match(/\(64\) Tj/g).length, 1)
  assert.equal(data.match(/-25 30 m 25 30 l S/g).length, 36)
  assert.ok(data.length < 200_000)
})
