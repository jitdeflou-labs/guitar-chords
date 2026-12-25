import { strumGap } from '../music/performance.ts'
import type { Song } from '../music/song.ts'
import { sounding } from '../music/strings.ts'

// Live playback, WAV and MIDI use identical chord boundaries and attacks.
// Derive time from the bar index so rounding never accumulates across bars.
export function planSong(song: Song) {
  const barLength = 4 * 60 / song.bpm
  const steps = song.bars.flatMap((bar, barIndex) => bar.map((chord, index) => {
    const length = barLength / bar.length
    const notes = sounding(chord)
    const gap = song.mode === 'strum' ? strumGap : length / notes.length
    return {
      start: barIndex * barLength + index * length,
      length,
      attacks: notes.map((note, i) => ({ note, delay: i * gap })),
    }
  }))
  return { steps, duration: song.bars.length * barLength }
}
