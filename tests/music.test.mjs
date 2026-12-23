import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { positions, position, family, roots } from '../src/data/chords/catalog.ts'
import { fingering, sounding, stringAt, stringLabel } from '../src/lib/music/strings.ts'
import { crossing, sequence } from '../src/lib/music/performance.ts'
import { prepareSample } from '../src/lib/audio/samples.ts'

// Independent transcription, low to high. Positions with different fingerings
// can sound identical on a string (notably the two F shapes).
const reference = {
  C:         ['x32010', 'x32010', 'C3 E3 G3 C4 E4'],
  D:         ['xx0232', 'xx0132', 'D3 A3 D4 F♯4'],
  Dm:        ['xx0231', 'xx0231', 'D3 A3 D4 F4'],
  D7:        ['xx0212', 'xx0213', 'D3 A3 C4 F♯4'],
  E:         ['022100', '023100', 'E2 B2 E3 G♯3 B3 E4'],
  Em:        ['022000', '023000', 'E2 B2 E3 G3 B3 E4'],
  E7:        ['020100', '020100', 'E2 B2 D3 G♯3 B3 E4'],
  'F-three': ['xx321x', 'xx321x', 'F3 A3 C4'],
  'F-barre': ['133211', '134211', 'F2 C3 F3 A3 C4 F4'],
  G:         ['320003', '210003', 'G2 B2 D3 G3 B3 G4'],
  G7:        ['320001', '320001', 'G2 B2 D3 G3 B3 F4'],
  A:         ['x02220', 'x01230', 'A2 E3 A3 C♯4 E4'],
  Am:        ['x02210', 'x02310', 'A2 E3 A3 C4 E4'],
  A7:        ['x02020', 'x01020', 'A2 E3 G3 C♯4 E4'],
}

test('six families, thirteen symbols and fourteen distinct positions', () => {
  assert.deepEqual(roots, ['C', 'D', 'E', 'F', 'G', 'A'])
  assert.deepEqual(roots.map(root => family(root).length), [1, 3, 3, 2, 2, 3])
  assert.equal(new Set(positions.map(item => item.symbol)).size, 13)
  assert.deepEqual(positions.map(item => item.id), Object.keys(reference))
  assert.equal(positions.filter(item => item.barre).length, 1)
  assert.deepEqual(position('F-barre').barre, { fret: 1, finger: 1 })
})

for (const [id, [frets, fingers, pitches]] of Object.entries(reference)) {
  test(`${id} matches the neck, fingering, tablature and sample reference`, () => {
    const chord = position(id)
    const notes = fingering(chord)
    const played = sounding(chord)
    assert.equal(notes.map(n => n.fret ?? 'x').join(''), frets)
    assert.equal(notes.map(n => n.fret === null ? 'x' : n.finger ?? 0).join(''), fingers)
    assert.equal(played.map(n => n.pitch + n.octave).join(' '), pitches)
    assert.equal(played[0].pitch, chord.root)
    assert.equal([...notes].reverse().map(n => n.fret ?? ' ').join(''), [...frets].reverse().join('').replaceAll('x', ' '))
    for (const [index, note] of notes.entries()) {
      assert.equal(note.number, 6 - index)
      if (note.fret === null) {
        assert.ok(!('sample' in note))
        assert.match(stringLabel(note), /omite/)
      } else {
        assert.equal(note.sample, `s${6 - index}-f${frets[index]}`)
        assert.equal(note.fret === 0, note.finger === null)
      }
    }
    for (const mode of ['strum', 'arpeggio']) {
      const strokes = sequence(chord, mode)
      assert.deepEqual(strokes.map(item => item.note), played)
      assert.equal(strokes[0].delay, 0)
      assert.ok(strokes.every((item, i) => !i || item.delay > strokes[i - 1].delay))
    }
  })
}

test('the third string distinguishes the Am and C shapes', () => {
  assert.match(stringLabel(stringAt(position('Am'), 3)), /A · La, traste 2, dedo 3, Anular/)
  assert.match(stringLabel(stringAt(position('C'), 3)), /G · Sol, al aire, sin dedo/)
  assert.equal(stringAt(position('C'), 6).fret, null)
})

test('F keeps the same fourth-string recording but changes fingers', () => {
  const basic = stringAt(position('F-three'), 4)
  const full = stringAt(position('F-barre'), 4)
  assert.equal(basic.sample, 's4-f3')
  assert.equal(full.sample, basic.sample)
  assert.deepEqual([basic.finger, full.finger], [3, 4])
})

test('a fast drag traverses all skipped strings in either direction', () => {
  assert.deepEqual(crossing(1, 6, 90).map(hit => hit.number), [2, 3, 4, 5, 6])
  assert.deepEqual(crossing(6, 1, 90).map(hit => hit.number), [5, 4, 3, 2, 1])
  assert.deepEqual(crossing(5, 5, 0), [])
  assert.ok(crossing(5, 1, 20).at(-1).delay < crossing(5, 1, 120).at(-1).delay)
  assert.ok(sequence(position('G'), 'arpeggio').at(-1).delay > sequence(position('G'), 'strum').at(-1).delay)
})

test('all and only the twenty required recordings are present in both formats', () => {
  const base = new URL('../public/assets/audio/nylon/', import.meta.url)
  const keys = new Set(positions.flatMap(chord => sounding(chord).map(note => note.sample)))
  assert.equal(keys.size, 20)
  const files = [...keys].flatMap(key => [key + '.ogg', key + '.m4a'])
  assert.deepEqual(readdirSync(base).sort(), files.sort())
  for (const file of files) {
    const bytes = readFileSync(new URL(file, base))
    assert.ok(bytes.length > 10000, file)
    const ogg = file.endsWith('.ogg')
    assert.equal(ogg ? bytes.toString('ascii', 0, 4) : bytes.toString('ascii', 4, 8), ogg ? 'OggS' : 'ftyp')
  }
})

test('sample preparation skips silence, bounds gain and adjusts measured pitch', () => {
  const data = new Float32Array(48000)
  const audio = { sampleRate: 48000, getChannelData: () => data }
  assert.throws(() => prepareSample(audio, 's6-f3'), /Silent/)
  data.fill(0.1, 2400)
  const note = prepareSample(audio, 's6-f3')
  assert.ok(Math.abs(note.offset - 0.048) < 1e-5)
  assert.ok(Math.abs(note.gain * 0.1 - 0.064) < 1e-5)
  assert.ok(note.playbackRate < 1)
  assert.ok(prepareSample(audio, 's2-f1').playbackRate > 1)
})

test('audio matches the checked inventory, including the fallback set', () => {
  const root = new URL('../', import.meta.url)
  const listing = readFileSync(new URL('docs/audio.sha256', root), 'utf8').trim().split('\n')
  const files = new Set()
  for (const entry of listing) {
    const [expected, path] = entry.split('  ')
    assert.match(path, /^public\/assets\/audio\/nylon\/s[1-6]-f[0-3]\.(ogg|m4a)$/)
    files.add(path)
    const bytes = readFileSync(new URL(path, root))
    assert.equal(createHash('sha256').update(bytes).digest('hex'), expected, path)
  }
  assert.equal(files.size, 40)
})
