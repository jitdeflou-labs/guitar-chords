import assert from 'node:assert/strict'
import { test } from 'node:test'
import { positions, position, family, roots, setSpelling } from '../src/data/chords/catalog.ts'
import { chordTones, fingering, midiNumber, sounding, stringAt, stringLabel } from '../src/lib/music/strings.ts'
import { crossing, sequence, strumGap } from '../src/lib/music/performance.ts'

// Independent transcription from the sixth string to the first. Each row
// gives the frets, left-hand fingers and pitches in standard tuning.
const reference = {
  C:  ['x32010', 'x32010', 'C3 E3 G3 C4 E4'],
  Cm: ['x35543', 'x13421', 'C3 G3 C4 E♭4 G4'],
  C7: ['x32310', 'x32410', 'C3 E3 B♭3 C4 E4'],
  Db:  ['x46664', 'x12341', 'D♭3 A♭3 D♭4 F4 A♭4', 'C♯3 G♯3 C♯4 E♯4 G♯4'],
  Dbm: ['x46654', 'x13421', 'D♭3 A♭3 D♭4 F♭4 A♭4', 'C♯3 G♯3 C♯4 E4 G♯4'],
  Db7: ['x46464', 'x13141', 'D♭3 A♭3 C♭4 F4 A♭4', 'C♯3 G♯3 B3 E♯4 G♯4'],
  D:  ['xx0232', 'xx0132', 'D3 A3 D4 F♯4'],
  Dm: ['xx0231', 'xx0231', 'D3 A3 D4 F4'],
  D7: ['xx0212', 'xx0213', 'D3 A3 C4 F♯4'],
  Eb:  ['x68886', 'x12341', 'E♭3 B♭3 E♭4 G4 B♭4', 'D♯3 A♯3 D♯4 F♯♯4 A♯4'],
  Ebm: ['x68876', 'x13421', 'E♭3 B♭3 E♭4 G♭4 B♭4', 'D♯3 A♯3 D♯4 F♯4 A♯4'],
  Eb7: ['x68686', 'x13141', 'E♭3 B♭3 D♭4 G4 B♭4', 'D♯3 A♯3 C♯4 F♯♯4 A♯4'],
  E:  ['022100', '023100', 'E2 B2 E3 G♯3 B3 E4'],
  Em: ['022000', '023000', 'E2 B2 E3 G3 B3 E4'],
  E7: ['020100', '020100', 'E2 B2 D3 G♯3 B3 E4'],
  F:  ['133211', '134211', 'F2 C3 F3 A3 C4 F4'],
  Fm: ['133111', '134111', 'F2 C3 F3 A♭3 C4 F4'],
  F7: ['131211', '131211', 'F2 C3 E♭3 A3 C4 F4'],
  Gb:  ['244322', '134211', 'G♭2 D♭3 G♭3 B♭3 D♭4 G♭4', 'F♯2 C♯3 F♯3 A♯3 C♯4 F♯4'],
  Gbm: ['244222', '134111', 'G♭2 D♭3 G♭3 B♭♭3 D♭4 G♭4', 'F♯2 C♯3 F♯3 A3 C♯4 F♯4'],
  Gb7: ['242322', '131211', 'G♭2 D♭3 F♭3 B♭3 D♭4 G♭4', 'F♯2 C♯3 E3 A♯3 C♯4 F♯4'],
  G:  ['320003', '210003', 'G2 B2 D3 G3 B3 G4'],
  Gm: ['355333', '134111', 'G2 D3 G3 B♭3 D4 G4'],
  G7: ['320001', '320001', 'G2 B2 D3 G3 B3 F4'],
  Ab:  ['466544', '134211', 'A♭2 E♭3 A♭3 C4 E♭4 A♭4', 'G♯2 D♯3 G♯3 B♯3 D♯4 G♯4'],
  Abm: ['466444', '134111', 'A♭2 E♭3 A♭3 C♭4 E♭4 A♭4', 'G♯2 D♯3 G♯3 B3 D♯4 G♯4'],
  Ab7: ['464544', '131211', 'A♭2 E♭3 G♭3 C4 E♭4 A♭4', 'G♯2 D♯3 F♯3 B♯3 D♯4 G♯4'],
  A:  ['x02220', 'x01230', 'A2 E3 A3 C♯4 E4'],
  Am: ['x02210', 'x02310', 'A2 E3 A3 C4 E4'],
  A7: ['x02020', 'x01020', 'A2 E3 G3 C♯4 E4'],
  Bb:  ['x13331', 'x12341', 'B♭2 F3 B♭3 D4 F4', 'A♯2 E♯3 A♯3 C♯♯4 E♯4'],
  Bbm: ['x13321', 'x13421', 'B♭2 F3 B♭3 D♭4 F4', 'A♯2 E♯3 A♯3 C♯4 E♯4'],
  Bb7: ['x13131', 'x13141', 'B♭2 F3 A♭3 D4 F4', 'A♯2 E♯3 G♯3 C♯♯4 E♯4'],
  B:  ['x24442', 'x12341', 'B2 F♯3 B3 D♯4 F♯4'],
  Bm: ['x24432', 'x13421', 'B2 F♯3 B3 D4 F♯4'],
  B7: ['x24242', 'x13141', 'B2 F♯3 A3 D♯4 F♯4'],
}

test('each of the twelve chromatic roots offers major, minor and dominant seventh', () => {
  assert.deepEqual(roots, ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'])
  for (const root of roots) {
    const label = root.replace('b', '♭')
    assert.deepEqual(family(root).map(item => item.symbol), [label, label + 'm', label + '7'])
  }
  assert.deepEqual(positions.map(item => item.id), Object.keys(reference))
})

test('each barre spans precisely the sounding strings at the specified fret', () => {
  const barres = {
    Cm: [3, 5], F: [1, 6], Fm: [1, 6], F7: [1, 6], Gm: [3, 6],
    Db: [4, 5], Dbm: [4, 5], Db7: [4, 5], Eb: [6, 5], Ebm: [6, 5], Eb7: [6, 5],
    Gb: [2, 6], Gbm: [2, 6], Gb7: [2, 6], Ab: [4, 6], Abm: [4, 6], Ab7: [4, 6],
    Bb: [1, 5], Bbm: [1, 5], Bb7: [1, 5],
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
    assert.equal(played[0].pitch, chord.root.replace('b', '♭'))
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

test('enharmonic spellings preserve ids, MIDI, fingering and recordings, including octave boundaries', t => {
  const flat = positions
  t.after(() => setSpelling('flat'))
  setSpelling('sharp')
  assert.equal(position('Gb7').name, 'Fa♯ séptima')
  assert.equal(position('Gb7', 'flat').name, 'Sol♭ séptima')
  assert.deepEqual(family('Db').map(item => item.symbol), ['C♯', 'C♯m', 'C♯7'])
  assert.deepEqual(positions.map(item => item.id), flat.map(item => item.id))
  for (const [i, chord] of positions.entries()) {
    const notes = sounding(chord)
    const original = sounding(flat[i])
    const [, , pitches, aliases = pitches] = reference[chord.id]
    assert.equal(notes.map(n => n.pitch + n.octave).join(' '), aliases)
    assert.equal(notes[0].pitch, chord.symbol.replace(/[m7]$/, ''))
    assert.deepEqual(notes.map(midiNumber), original.map(midiNumber))
    assert.deepEqual(notes.map(n => n.sample), original.map(n => n.sample))
    assert.deepEqual(chord.shape, flat[i].shape)
  }
  assert.equal(midiNumber(stringAt(position('Ab'), 3)), 60)
  assert.equal(midiNumber(stringAt(position('Db7'), 3)), 59)
})

test('the lesson spells tones in thirds, including the fifth omitted from C7', () => {
  assert.deepEqual(chordTones(position('C7')), ['C', 'E', 'G', 'B♭'])
  assert.deepEqual(chordTones(position('Gbm')), ['G♭', 'B♭♭', 'D♭'])
  assert.deepEqual(chordTones(position('Gbm', 'sharp')), ['F♯', 'A', 'C♯'])
  assert.deepEqual(chordTones(position('Bb7', 'sharp')), ['A♯', 'C♯♯', 'E♯', 'G♯'])
  for (const chord of positions) {
    const tones = new Set(chordTones(chord))
    if (chord.id === 'C7') tones.delete('G')
    assert.deepEqual(tones, new Set(sounding(chord).map(n => n.pitch)))
  }
})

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
