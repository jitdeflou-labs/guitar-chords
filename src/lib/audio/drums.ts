import type { Drum } from '../music/drums.ts'

// Short, original one-shots generated once per instrument. The same PCM
// buffers are used for touch, loop playback and offline rendering.
const rate = 32000
const tau = 2 * Math.PI
const heads = {
  kick:  { hz: 57, drop: 115, decay: 8, peak: 0.30 },
  snare: { hz: 190, drop: 58, decay: 19, peak: 0.25 },
  tom1:  { hz: 152, drop: 42, decay: 10, peak: 0.22 },
  tom2:  { hz: 105, drop: 37, decay: 8, peak: 0.23 },
}
const cymbals = {
  hat:    { duration: 0.14, decay: 45, pitch: 1.45, peak: 0.14 },
  crashL: { duration: 1.3, decay: 4.6, pitch: 1.08, peak: 0.17 },
  crashR: { duration: 1.7, decay: 3.6, pitch: 0.85, peak: 0.17 },
}
const bank = new Map<Drum, AudioBuffer>()

function noiseSource(seed: number) {
  return () => {
    seed = (Math.imul(1664525, seed) + 1013904223) >>> 0
    return seed / 2147483648 - 1
  }
}

function head(data: Float32Array, id: keyof typeof heads) {
  const { hz, drop, decay } = heads[id]
  const noise = noiseSource(hz)
  let previous = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / rate
    // Integrate an exponentially falling pitch, with quieter membrane modes.
    const phase = tau * (hz * t + drop * 0.026 * (1 - Math.exp(-t / 0.026)))
    const body = Math.sin(phase) + 0.34 * Math.sin(1.59 * phase) * Math.exp(-t * 16)
      + 0.23 * Math.sin(2.14 * phase) * Math.exp(-t * 12)
    const white = noise()
    const stick = white * 0.5 * Math.exp(-t * 270)
    const wires = id === 'snare' ? (white - 0.55 * previous) * 1.1 * Math.exp(-t * 15) : 0
    data[i] = body * Math.exp(-t * decay) + stick + wires
    previous = white
  }
}

function cymbal(data: Float32Array, id: keyof typeof cymbals) {
  const { decay, pitch } = cymbals[id]
  const noise = noiseSource(Math.round(100 * pitch))
  // Excite several inharmonic resonances with the stick attack. Two
  // high-pass stages keep the noise above the guitar and drum heads.
  const modes = [914, 1273, 2062, 3177, 4811, 6529, 8362].map(hz => {
    const radius = 1 - hz / (rate * 19)
    return { a: 2 * radius * Math.cos(tau * hz * pitch / rate), b: radius ** 2, y: 0, z: 0 }
  })
  let last = 0
  let high = 0
  for (let i = 0; i < data.length; i++) {
    const t = i / rate
    const white = noise()
    const edge = white - last
    let tone = 0
    for (const mode of modes) {
      const y = edge + mode.a * mode.y - mode.b * mode.z
      mode.z = mode.y
      mode.y = y
      tone += y
    }
    const wash = 0.29 * edge + 0.22 * (edge - high) + 0.033 * tone
    data[i] = wash * (1 + 0.55 * Math.exp(-t * 92)) * Math.exp(-t * decay)
    last = white
    high = edge
  }
}

export function drumBuffer(context: BaseAudioContext, id: Drum) {
  const cached = bank.get(id)
  if (cached) return cached
  const spec = { ...heads, ...cymbals }[id]
  const duration = 'duration' in spec ? spec.duration : 7 / spec.decay
  const buffer = context.createBuffer(1, Math.ceil(rate * duration), rate)
  const data = buffer.getChannelData(0)
  if (id === 'hat' || id === 'crashL' || id === 'crashR') cymbal(data, id)
  else head(data, id)
  let peak = 0
  for (let i = 0; i < data.length; i++) {
    data[i] = data[i]! * Math.min(1, i / 12, (data.length - 1 - i) / 160)
    peak = Math.max(peak, Math.abs(data[i]!))
  }
  for (let i = 0; i < data.length; i++) data[i] = data[i]! * spec.peak / peak
  bank.set(id, buffer)
  return buffer
}

export function strike(output: AudioNode, drum: Drum, when: number, voices?: Set<AudioBufferSourceNode>) {
  const buffer = drumBuffer(output.context, drum)
  // A cymbal tail can span two offline WAV chunks.
  if (when <= -buffer.duration) return
  const source = output.context.createBufferSource()
  source.buffer = buffer
  source.connect(output)
  if (voices) {
    voices.add(source)
    source.onended = () => { voices.delete(source); source.disconnect() }
  }
  source.start(Math.max(0, when), Math.max(0, -when))
  return source
}

export type UpdateDrum = (step: number, drum: Drum, enabled: boolean) => void

// Both players schedule up to 100 ms ahead. Keep individual sources only
// until their attack so a step edit never has to restart either player.
export function createDrumQueue(output: AudioNode, voices: Set<AudioBufferSourceNode>) {
  const pending = new Map<number, { when: number, notes: Map<Drum, AudioBufferSourceNode> }>()

  function schedule(step: number, when: number, drums: readonly Drum[], skip?: (drum: Drum) => boolean) {
    const now = output.context.currentTime
    for (const [id, beat] of pending) if (beat.when <= now) pending.delete(id)
    const notes = new Map<Drum, AudioBufferSourceNode>()
    for (const drum of drums) {
      if (skip?.(drum)) continue
      const source = strike(output, drum, when, voices)
      if (source) notes.set(drum, source)
    }
    if (when > now) pending.set(step, { when, notes })
  }

  const update: UpdateDrum = (step, drum, enabled) => {
    const beat = pending.get(step)
    if (!beat || beat.when <= output.context.currentTime) return
    const voice = beat.notes.get(drum)
    if (voice && !enabled) {
      voice.stop()
      voice.onended = null
      voice.disconnect()
      voices.delete(voice)
      beat.notes.delete(drum)
    } else if (!voice && enabled) {
      const source = strike(output, drum, beat.when, voices)
      if (source) beat.notes.set(drum, source)
    }
  }

  return { schedule, update, clear: () => pending.clear() }
}
