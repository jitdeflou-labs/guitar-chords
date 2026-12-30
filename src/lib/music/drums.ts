// General MIDI percussion, channel 10. Pad identifiers stay independent of
// their translated names and the order in which fingers reach the screen.
export const percussion = {
  kick: 36, snare: 38, hat: 42, tom1: 50, tom2: 47, crashL: 49, crashR: 57,
}
export type Drum = keyof typeof percussion
export type DrumPattern = readonly Drum[][]
export const stepsPerBeat = 4
export const stepsPerBar = 4 * stepsPerBeat

export function newPattern(bars: number): DrumPattern {
  return Array.from({ length: bars * stepsPerBar }, () => [])
}

export function hasHits(pattern: DrumPattern) {
  return pattern.some(slot => slot.length > 0)
}

// A pad adds a voice. Only the sequencer can remove one, without changing
// the other instruments on that subdivision.
export function setHit(pattern: DrumPattern, drum: Drum, step: number, enabled: boolean) {
  const slot = pattern[step]!
  const index = slot.indexOf(drum)
  if (enabled && index < 0) slot.push(drum)
  if (!enabled && index >= 0) slot.splice(index, 1)
}

// Store subdivisions, not timestamps. Hits just before the next downbeat
// wrap to step zero. Only unisons on the *same* instrument are merged.
export function captureHit(pattern: DrumPattern, drum: Drum, elapsed: number, bpm: number, repeat = false) {
  const step = elapsed * bpm * stepsPerBeat / 60
  if (step < 0 || !Number.isFinite(step) || (!repeat && step >= pattern.length)) return
  const index = Math.round(step) % pattern.length
  setHit(pattern, drum, index, true)
  return index
}

export function* drumHits(pattern: DrumPattern, bars: number) {
  for (let step = 0; step < bars * stepsPerBar; step++) {
    for (const drum of pattern[step % pattern.length]!) yield { drum, step }
  }
}
