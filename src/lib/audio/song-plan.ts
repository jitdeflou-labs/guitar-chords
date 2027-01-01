import { stepsPerBar, stepsPerBeat } from '../music/drums.ts'
import type { Strum } from '../music/strums.ts'
import { strumGap } from '../music/performance.ts'
import type { Song } from '../music/song.ts'
import { midiNumber, sounding, type PlayedString } from '../music/strings.ts'

// One bass note per chord change. For a single beat, pair it with the note
// that distinguishes a major, minor or dominant seventh chord.
function arpeggio(notes: PlayedString[], beats: number) {
  const bass = notes[0]!
  const upper = notes.slice(1).reverse()
  const interval = (note: PlayedString) => (midiNumber(note) - midiNumber(bass)) % 12
  const third = upper.find(note => [3, 4].includes(interval(note)))
  const seventh = upper.find(note => interval(note) === 10)
  if (beats === 1) return [bass, seventh ?? third ?? upper[0]!]

  // Keep the characteristic tones even when they lie below the top three
  // strings (e.g. the D on the fourth string of E7).
  const colour = seventh ?? upper.find(note => interval(note) === 7)
  const priority = [third, colour, ...upper].filter(note => note !== undefined)
  const treble = [...new Set(priority)].slice(0, 3).sort((a, b) => b.number - a.number)
  if (beats === 2) return [bass, ...treble]
  const alternate = notes.find(note => note !== bass && !treble.includes(note)) ?? bass
  return [bass, ...treble, alternate, ...treble.reverse()]
}

export type StrumSlot = {
  index: number
  notes: PlayedString[]
  interval: number
  remaining: number
}

// An air stroke lets the strings ring. An explicit rest releases all of them.
// Always stop at the chord boundary, including the fractional beats of thirds.
export function strumRelease({ index, interval, remaining }: StrumSlot, pattern: readonly Strum[]) {
  let distance = 1
  while (distance * interval < remaining && pattern[index + distance] === 'air') distance++
  return Math.min(remaining, distance * interval)
}

export function strumAttacks(slot: StrumSlot, pattern: readonly Strum[]) {
  const { index, notes } = slot
  const direction = pattern[index]
  if (direction !== 'down' && direction !== 'up') return []
  const release = strumRelease(slot, pattern)
  const order = direction === 'up' ? [...notes].reverse() : notes
  const gap = Math.min(strumGap, release / (order.length + 1))
  return order.map((note, i) => ({ note, delay: i * gap, release }))
}

// Live playback, WAV and MIDI use identical chord boundaries and attacks.
// Derive time from the bar index so rounding never accumulates across bars.
export function planSong(song: Song) {
  const beat = 60 / song.bpm
  const barLength = 4 * beat
  const grid: StrumSlot[] = []
  const picking = song.mode === 'arpeggio'
  const steps = song.bars.flatMap((bar, barIndex) => bar.map((chord, index) => {
    // Three picked chords start on beats 1, 2 and 3. Hold the last for beat 4.
    const three = picking && bar.length === 3
    const slot = three ? beat : barLength / bar.length
    const length = three && index === 2 ? 2 * beat : slot
    const notes = sounding(chord)
    const start = barIndex * barLength + index * slot
    const pattern = song.strums
    if (!picking && pattern) {
      // Assign each sixteenth exactly once. Leave the existing chord timing
      // intact, even when a change falls between two sixteenths.
      const interval = beat / stepsPerBeat
      const first = Math.ceil(index * stepsPerBar / bar.length)
      const end = Math.ceil((index + 1) * stepsPerBar / bar.length)
      const attacks = []
      for (let column = first; column < end; column++) {
        const offset = column * interval - index * slot
        const cell = { index: grid.length % pattern.length, notes, interval, remaining: length - offset }
        grid.push(cell)
        for (const { note, delay, release } of strumAttacks(cell, pattern)) {
          attacks.push({ note, delay: offset + delay, release: offset + release })
        }
      }
      return { start, length, attacks }
    }
    const order = picking ? arpeggio(notes, length / beat) : notes
    const gap = picking ? beat / 2 : strumGap
    return {
      start,
      length,
      attacks: order.map((note, i) => {
        // A string rings until it is picked again or the chord changes.
        const next = order.indexOf(note, i + 1)
        return { note, delay: i * gap, release: next < 0 ? length : next * gap }
      }),
    }
  }))
  return { steps, grid, duration: song.bars.length * barLength }
}
