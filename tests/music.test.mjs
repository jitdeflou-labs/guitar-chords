import assert from 'node:assert/strict'
import { test } from 'node:test'
import { positions, position, family, roots } from '../src/data/chords/catalog.ts'
import { fingering, sounding, stringAt, stringLabel } from '../src/lib/music/strings.ts'
import { crossing, sequence, strumGap } from '../src/lib/music/performance.ts'

// Independent transcription from the sixth string to the first. Each row
// gives the frets, left-hand fingers and pitches in standard tuning.
const reference = {
  C:  ['x32010', 'x32010', 'C3 E3 G3 C4 E4'],
  Cm: ['x35543', 'x13421', 'C3 G3 C4 E♭4 G4'],
  C7: ['x32310', 'x32410', 'C3 E3 B♭3 C4 E4'],
  D:  ['xx0232', 'xx0132', 'D3 A3 D4 F♯4'],
  Dm: ['xx0231', 'xx0231', 'D3 A3 D4 F4'],
  D7: ['xx0212', 'xx0213', 'D3 A3 C4 F♯4'],
  E:  ['022100', '023100', 'E2 B2 E3 G♯3 B3 E4'],
  Em: ['022000', '023000', 'E2 B2 E3 G3 B3 E4'],
  E7: ['020100', '020100', 'E2 B2 D3 G♯3 B3 E4'],
  F:  ['133211', '134211', 'F2 C3 F3 A3 C4 F4'],
  Fm: ['133111', '134111', 'F2 C3 F3 A♭3 C4 F4'],
  F7: ['131211', '131211', 'F2 C3 E♭3 A3 C4 F4'],
  G:  ['320003', '210003', 'G2 B2 D3 G3 B3 G4'],
  Gm: ['355333', '134111', 'G2 D3 G3 B♭3 D4 G4'],
  G7: ['320001', '320001', 'G2 B2 D3 G3 B3 F4'],
  A:  ['x02220', 'x01230', 'A2 E3 A3 C♯4 E4'],
  Am: ['x02210', 'x02310', 'A2 E3 A3 C4 E4'],
  A7: ['x02020', 'x01020', 'A2 E3 G3 C♯4 E4'],
  B:  ['x24442', 'x12341', 'B2 F♯3 B3 D♯4 F♯4'],
  Bm: ['x24432', 'x13421', 'B2 F♯3 B3 D4 F♯4'],
  B7: ['x24242', 'x13141', 'B2 F♯3 A3 D♯4 F♯4'],
}

test('each of the seven natural roots offers major, minor and dominant seventh', () => {
  assert.deepEqual(roots, ['C', 'D', 'E', 'F', 'G', 'A', 'B'])
  for (const root of roots) {
    assert.deepEqual(family(root).map(item => item.symbol), [root, root + 'm', root + '7'])
  }
  assert.deepEqual(positions.map(item => item.id), Object.keys(reference))
})

test('each barre spans precisely the sounding strings at the specified fret', () => {
  const barres = {
    Cm: [3, 5], F: [1, 6], Fm: [1, 6], F7: [1, 6], Gm: [3, 6],
    B: [2, 5], Bm: [2, 5], B7: [2, 5],
  }
  for (const chord of positions) {
    if (!barres[chord.id]) {
      assert.equal(chord.barre, undefined, chord.id)
      continue
    }
    const [fret, from] = barres[chord.id]
    assert.deepEqual(chord.barre, { fret, finger: 1, from }, chord.id)
    for (const note of fingering(chord)) {
      if (note.number > from) assert.equal(note.fret, null)
      else {
        assert.ok(note.fret >= fret)
        assert.equal(note.finger === 1, note.fret === fret)
      }
    }
  }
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
      const gap = mode === 'strum' ? 0.007 : 0.46
      assert.deepEqual(strokes.map(item => item.delay), played.map((_, i) => i * gap))
    }
  })
}

test('the third string distinguishes the Am and C shapes', () => {
  assert.match(stringLabel(stringAt(position('Am'), 3)), /A · La, traste 2, dedo 3, Anular/)
  assert.match(stringLabel(stringAt(position('C'), 3)), /G · Sol, al aire, sin dedo/)
  assert.equal(stringAt(position('C'), 6).fret, null)
})

test('labels use the spelling of the selected chord without changing the tuning', () => {
  assert.match(stringLabel(stringAt(position('Cm'), 2)), /E♭ · Mi♭/)
  assert.match(stringLabel(stringAt(position('B'), 2)), /D♯ · Re♯/)
  assert.match(stringLabel(stringAt(position('Fm'), 3)), /A♭ · La♭/)
  assert.match(stringLabel(stringAt(position('Gm'), 3)), /B♭ · Si♭/)
  assert.equal(stringAt(position('Cm'), 2).sample, stringAt(position('B'), 2).sample)
})

test('a full downstroke spans 35 ms while the arpeggio still separates notes by 460 ms', () => {
  assert.equal(strumGap, 0.007)
  assert.equal(sequence(position('F'), 'strum').at(-1).delay, 0.035)
  assert.equal(sequence(position('F'), 'arpeggio')[1].delay, 0.46)
})

test('a fast drag traverses all skipped strings in either direction', () => {
  assert.deepEqual(crossing(1, 6, 90).map(hit => hit.number), [2, 3, 4, 5, 6])
  assert.deepEqual(crossing(6, 1, 90).map(hit => hit.number), [5, 4, 3, 2, 1])
  assert.deepEqual(crossing(5, 5, 0), [])
  assert.ok(crossing(5, 1, 20).at(-1).delay < crossing(5, 1, 120).at(-1).delay)
  assert.ok(sequence(position('G'), 'arpeggio').at(-1).delay > sequence(position('G'), 'strum').at(-1).delay)
})
