import type { Song } from '../music/song.ts'
import { midiNumber } from '../music/strings.ts'
import { drumHits, percussion, stepsPerBeat } from '../music/drums.ts'
import { planSong } from './song-plan.ts'

const resolution = 960

// MIDI encodes delta times and meta-event lengths as big-endian groups of 7 bits.
function variableLength(value: number) {
  const parts = [value & 127]
  while ((value >>>= 7) !== 0) parts.unshift((value & 127) | 128)
  return parts
}

// Single track (SMF 0), nylon guitar on channel 1, percussion on channel 10.
export function renderMidi(song: Song): Blob {
  const track: number[] = []
  const tempo = Math.round(60000000 / song.bpm)
  const ticks = (seconds: number) => Math.round(seconds * resolution * song.bpm / 60)
  let last = 0
  function event(tick: number, ...data: number[]) {
    track.push(...variableLength(tick - last), ...data)
    last = tick
  }
  const title = new TextEncoder().encode(song.title.trim() || 'Mi La Re')
  event(0, 0xff, 0x03, ...variableLength(title.length), ...title)
  event(0, 0xff, 0x51, 3, tempo >> 16, tempo >> 8 & 255, tempo & 255)
  event(0, 0xff, 0x58, 4, 4, 2, 24, 8)
  event(0, 0xc0, 24)
  const events = planSong(song).steps.flatMap(({ start, attacks }) =>
    attacks.flatMap(({ note, delay, release }) => [
      { tick: ticks(start + delay), status: 0x90, key: midiNumber(note) },
      { tick: ticks(start + release), status: 0x80, key: midiNumber(note) },
    ]))
  if (song.drums) {
    for (const { drum, step } of drumHits(song.drums, song.bars.length)) {
      const tick = step * resolution / stepsPerBeat
      const key = percussion[drum]
      events.push({ tick, status: 0x99, key }, { tick: tick + resolution / 8, status: 0x89, key })
    }
  }
  // Note Off must precede Note On on a repeated string.
  events.sort((a, b) => a.tick - b.tick || a.status - b.status)
  for (const { tick, status, key } of events) event(tick, status, key, status >= 0x90 ? 88 : 0)
  // Preserve the bar even if the final gesture is a rest or every track is muted.
  event(song.bars.length * 4 * resolution, 0xff, 0x2f, 0)
  const header = new Uint8Array([
    77, 84, 104, 100, 0, 0, 0, 6, 0, 0, 0, 1, resolution >> 8, resolution & 255,
    77, 84, 114, 107, 0, 0, 0, 0,
  ])
  new DataView(header.buffer).setUint32(18, track.length)
  return new Blob([header, new Uint8Array(track)], { type: 'audio/midi' })
}
