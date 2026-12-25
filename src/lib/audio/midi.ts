import type { Song } from '../music/song.ts'
import { midiNumber } from '../music/strings.ts'
import { planSong } from './song-plan.ts'

const resolution = 960

// MIDI encodes delta times and meta-event lengths as big-endian groups of 7 bits.
function variableLength(value: number) {
  const parts = [value & 127]
  while ((value >>>= 7) !== 0) parts.unshift((value & 127) | 128)
  return parts
}

// Single track (SMF 0), channel 1, General MIDI nylon guitar.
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
  for (const { start, length, attacks } of planSong(song).steps) {
    for (const { note, delay } of attacks) event(ticks(start + delay), 0x90, midiNumber(note), 88)
    // Release even strings omitted by the next chord, before its first attack.
    for (const { note } of attacks) event(ticks(start + length), 0x80, midiNumber(note), 0)
  }
  event(last, 0xff, 0x2f, 0)
  const header = new Uint8Array([
    77, 84, 104, 100, 0, 0, 0, 6, 0, 0, 0, 1, resolution >> 8, resolution & 255,
    77, 84, 114, 107, 0, 0, 0, 0,
  ])
  new DataView(header.buffer).setUint32(18, track.length)
  return new Blob([header, new Uint8Array(track)], { type: 'audio/midi' })
}
