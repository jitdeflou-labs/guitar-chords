import type { Position } from '../../data/chords/catalog.ts'
import { sounding, type PlayedString, type StringNumber } from './strings.ts'

type ChordMode = 'strum' | 'arpeggio'
export type PerformanceMode = ChordMode | 'manual' | 'reference'
export type Stroke = { note: PlayedString, delay: number }

// A six-string downstroke takes 35 ms from the first attack to the last.
export const strumGap = 0.007

export function sequence(chord: Position, mode: ChordMode): Stroke[] {
  const interval = mode === 'strum' ? strumGap : 0.46
  return sounding(chord).map((note, index) => ({ note, delay: index * interval }))
}

// Pointer events can skip entire strings. Restore them in the direction of the hand.
export function crossing(from: StringNumber, to: StringNumber, elapsedMs: number) {
  const count = Math.abs(to - from)
  if (!count) return []
  const step = Math.sign(to - from)
  const interval = Math.max(0.004, Math.min(0.04, elapsedMs / count / 1000))
  return Array.from({ length: count }, (_, i) => ({
    number: (from + (i + 1) * step) as StringNumber,
    delay: i * interval,
  }))
}
