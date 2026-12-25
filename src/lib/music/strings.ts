import { roots, solfege, type Finger, type Position } from '../../data/chords/catalog.ts'

export const strings = [6, 5, 4, 3, 2, 1] as const
export type StringNumber = (typeof strings)[number]
const tuning = { 6: 40, 5: 45, 4: 50, 3: 55, 2: 59, 1: 64 }
const letters = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const
export const fingers = { 1: 'Índice', 2: 'Medio', 3: 'Anular', 4: 'Meñique' } as const

// Spell by chord degree, not the nearest familiar note. For example the third
// of G♭m is B♭♭ and the third of F♯m is A. Keep MIDI and samples independent.
const degrees: Partial<Record<number, number>> = { 0: 0, 3: 2, 4: 2, 7: 4, 10: 6 }

function chordPitch(chord: Position, midi: number) {
  const interval = (midi - roots.indexOf(chord.root)) % 12
  const degree = degrees[interval]
  if (degree === undefined) throw new Error(`Unexpected note in ${chord.symbol}`)
  const root = letters.findIndex(letter => chord.symbol.startsWith(letter))
  const letter = letters[(root + degree) % 7]!
  const alteration = (midi - roots.indexOf(letter) + 6) % 12 - 6
  const accidental = alteration < 0 ? '♭'.repeat(-alteration) : '♯'.repeat(alteration)
  // Nominal octaves change across B/C. B♯3 sounds at the height of C4.
  return { pitch: letter + accidental, octave: Math.floor((midi - alteration) / 12) - 1 }
}

// Show the complete chord in thirds even when a voicing omits the fifth.
export function chordTones(chord: Position) {
  const root = 60 + roots.indexOf(chord.root)
  const intervals = [0, chord.id.endsWith('m') ? 3 : 4, 7]
  if (chord.id.endsWith('7')) intervals.push(10)
  return intervals.map(interval => chordPitch(chord, root + interval).pitch)
}

export type PlayedString = {
  number: StringNumber
  fret: number
  finger: Finger | null
  pitch: string
  octave: number
  sample: string
}
export type GuitarString = PlayedString | { number: StringNumber, fret: null, finger: null }

export function midiNumber(note: PlayedString) {
  return tuning[note.number] + note.fret
}

export function openString(number: StringNumber): PlayedString {
  const midi = tuning[number]
  return {
    number, fret: 0, finger: null, sample: `s${number}-f0`,
    pitch: roots[midi % 12]!, octave: Math.floor(midi / 12) - 1,
  }
}

export function openFrequency(number: StringNumber) {
  return 440 * 2 ** ((tuning[number] - 69) / 12)
}

export function stringAt(chord: Position, number: StringNumber): GuitarString {
  const stop = chord.shape[6 - number]!
  if (stop === null) return { number, fret: null, finger: null }
  const [fret, finger] = stop || [0, null]
  return {
    number, fret, finger, sample: `s${number}-f${fret}`,
    ...chordPitch(chord, tuning[number] + fret),
  }
}

export function fingering(chord: Position) {
  return strings.map(number => stringAt(chord, number))
}

export function sounding(chord: Position) {
  return fingering(chord).filter((item): item is PlayedString => item.fret !== null)
}

export function chordLabel(chord: Position) {
  return [chord.symbol, chord.name, chord.variant].filter(Boolean).join(' · ')
}

export function noteLabel(item: PlayedString) {
  return `${item.pitch} · ${solfege(item.pitch)}`
}

export function stringLabel(item: GuitarString) {
  const name = `${item.number}.ª cuerda`
  if (item.fret === null) return `${name}, se omite`
  const detail = item.finger ? `traste ${item.fret}, dedo ${item.finger}, ${fingers[item.finger]}` : 'al aire, sin dedo'
  return `${name}, ${noteLabel(item)}, ${detail}`
}
