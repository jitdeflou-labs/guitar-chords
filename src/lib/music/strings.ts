import type { Finger, Position } from '../../data/chords/catalog.ts'

export const strings = [6, 5, 4, 3, 2, 1] as const
export type StringNumber = (typeof strings)[number]
const tuning = { 6: 40, 5: 45, 4: 50, 3: 55, 2: 59, 1: 64 }
const pitchNames = ['C', 'C♯', 'D', 'D♯', 'E', 'F', 'F♯', 'G', 'G♯', 'A', 'A♯', 'B'] as const
export const solfege = {
  C: 'Do', 'C♯': 'Do♯', D: 'Re', 'D♯': 'Re♯', E: 'Mi', F: 'Fa',
  'F♯': 'Fa♯', G: 'Sol', 'G♯': 'Sol♯', A: 'La', 'A♯': 'La♯', B: 'Si',
}
export const fingers = { 1: 'Índice', 2: 'Medio', 3: 'Anular', 4: 'Meñique' } as const

export type PlayedString = {
  number: StringNumber
  fret: number
  finger: Finger | null
  pitch: (typeof pitchNames)[number]
  octave: number
  sample: string
}
export type GuitarString = PlayedString | { number: StringNumber, fret: null, finger: null }

function playedString(number: StringNumber, fret: number, finger: Finger | null): PlayedString {
  const midi = tuning[number] + fret
  const pitch = pitchNames[midi % 12]!
  return { number, fret, finger, pitch, octave: Math.floor(midi / 12) - 1, sample: `s${number}-f${fret}` }
}

export function openString(number: StringNumber) {
  return playedString(number, 0, null)
}

export function openFrequency(number: StringNumber) {
  return 440 * 2 ** ((tuning[number] - 69) / 12)
}

export function stringAt(chord: Position, number: StringNumber): GuitarString {
  const stop = chord.shape[6 - number]!
  if (stop === null) return { number, fret: null, finger: null }
  return stop === 0 ? openString(number) : playedString(number, stop[0], stop[1])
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
  return `${item.pitch} · ${solfege[item.pitch]}`
}

export function stringLabel(item: GuitarString) {
  const name = `${item.number}.ª cuerda`
  if (item.fret === null) return `${name}, se omite`
  const detail = item.finger ? `traste ${item.fret}, dedo ${item.finger}, ${fingers[item.finger]}` : 'al aire, sin dedo'
  return `${name}, ${noteLabel(item)}, ${detail}`
}
