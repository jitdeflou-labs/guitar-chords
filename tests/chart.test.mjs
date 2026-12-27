import assert from 'node:assert/strict'
import { test } from 'node:test'
import { positions } from '../src/data/chords/catalog.ts'
import { renderChart } from '../src/lib/chart.ts'
import { parseChart } from '../src/lib/music/song.ts'

const song = { title: 'Mañana', author: 'Ángel', mode: 'arpeggio', bpm: 112 }

async function pdf(options, repeat = false, systemEnds) {
  const blob = renderChart({ ...song, ...options }, repeat, systemEnds)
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

test('only the final measure of a partial system receives a double bar and optional repeat dots', async () => {
  const chart = parseChart('C | Am | Dm | G7 | G#m G#m G#m G#m')
  const once = await pdf(chart)
  const repeat = await pdf(chart, true)
  for (const data of [once, repeat]) {
    assert.doesNotMatch(data, /66 132 m 66 176 l S/) // no barline between 4/4 and the first chord
    assert.match(data, /1 w 66 186 m 66 230 l S/) // the next system keeps its opening barline
    assert.match(data, /1 w 570 132 m 570 176 l S/) // single close on the full first system
    assert.match(data, /3 w 192 186 m 192 230 l S/)
    assert.match(data, /1 w 188 186 m 188 230 l S/)
  }
  assert.doesNotMatch(once, /1 J 4 w/)
  assert.match(repeat, /1 J 4 w 182 202 m 182 202 l S/)
  assert.match(repeat, /1 J 4 w 182 214 m 182 214 l S/)
  assert.equal(repeat.match(/1 J 4 w/g).length, 2)
})

test('a short system resets the four-bar limit without adding an extra barline', async () => {
  const chart = parseChart('C | D | E | F | G | A | B')
  const data = await pdf(chart, false, [2])
  assert.match(data, /1 w 318 132 m 318 176 l S/) // end of bar 2
  assert.doesNotMatch(data, /444 132 m 444 176 l S/)
  assert.match(data, /1 w 570 186 m 570 230 l S/) // four more bars
  assert.match(data, /3 w 192 240 m 192 284 l S/) // last bar on its own
  assert.equal(await pdf(chart, false, [4, 7]), await pdf(chart))
})

test('explicit one-bar systems paginate with a single meter and repeat ending', async () => {
  const chart = parseChart(Array(12).fill('Am').join('|'))
  const data = await pdf(chart, true, chart.bars.map((_, i) => i + 1))
  assert.match(data, /\/Count 2 /)
  assert.equal(data.match(/\/ActualText <FEFF0034002f0034>/g).length, 1)
  assert.equal(data.match(/1 w 66 \d+ m 66 \d+ l S/g).length, 11)
  assert.match(data, /72 142 Tm \(12\) Tj/)
  assert.match(data, /3 w 192 132 m 192 176 l S/)
  assert.equal(data.match(/1 J 4 w/g).length, 2)
})

test('the longest score paginates complete measures and all 36 diagrams', async () => {
  const bars = Array.from({ length: 64 }, (_, i) =>
    Array.from({ length: 4 }, (_, j) => positions[(i * 4 + j) % positions.length]),
  )
  const data = await pdf({ bars, mode: 'strum', title: 'W'.repeat(60), author: 'W'.repeat(60) })
  assert.match(data, /\/Count 3 /)
  assert.match(data, /64 compases.*Rasgueo/)
  assert.equal(data.match(/\/ActualText <FEFF0034002f0034>/g).length, 1) // one stacked 4/4
  assert.equal(data.match(/\(64\) Tj/g).length, 1)
  assert.equal(data.match(/-25 30 m 25 30 l S/g).length, 36)
  assert.ok(data.length < 200_000)
})
