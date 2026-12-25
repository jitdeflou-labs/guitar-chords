import type { PlayedString } from '../music/strings.ts'

// Small deviations measured at the fundamental of the original fingerstyle takes.
// Compensate in playback, keeping the recordings intact. See docs/audio.md.
const pitchErrorCents: Record<string, number> = {
  's6-f0': -8.9, 's6-f1': -13, 's6-f3': 19.4,
  's5-f0': 2.9, 's5-f2': -0.8, 's5-f3': -3.4,
  's4-f0': -3.6, 's4-f2': -9.8, 's4-f3': -13.9,
  's3-f0': 7.4, 's3-f1': 3.3, 's3-f2': 4,
  's2-f0': -8.2, 's2-f1': -7.4, 's2-f2': -10.4, 's2-f3': -15.5,
  's1-f0': -4.8, 's1-f1': -4.8, 's1-f2': -7.9, 's1-f3': -11.8,
}

// Keep the timbre of the requested string. If two takes are equally close,
// prefer the lower fret, as in the published instrument.
export function recordedSample(note: PlayedString) {
  if (Object.hasOwn(pitchErrorCents, note.sample)) return { key: note.sample, ratio: 1 }

  const prefix = `s${note.number}-f`
  const [closest] = Object.keys(pitchErrorCents)
    .filter(key => key.startsWith(prefix))
    .map(key => Number(key.slice(prefix.length)))
    .sort((a, b) => Math.abs(a - note.fret) - Math.abs(b - note.fret) || a - b)
  if (closest === undefined) throw new Error(`Missing recording for string ${note.number}`)
  return { key: prefix + closest, ratio: 2 ** ((note.fret - closest) / 12) }
}

export function prepareSample(buffer: AudioBuffer, key: string) {
  const data = buffer.getChannelData(0)
  const rate = buffer.sampleRate
  let peak = 0
  for (let i = 0; i < Math.min(rate, data.length); i++) {
    peak = Math.max(peak, Math.abs(data[i]!))
  }
  if (!peak) throw new Error('Silent recording')

  // Keep 2 ms of lead-in and compensate for different attacks and codec padding.
  const attack = data.findIndex(value => Math.abs(value) >= peak * 0.05)
  const offset = Math.max(0, attack / rate - 0.002)
  const end = Math.min(data.length, attack + Math.round(rate * 0.3))
  let energy = 0
  for (let i = attack; i < end; i++) energy += data[i]! ** 2
  const rms = Math.sqrt(energy / (end - attack))
  const gain = Math.min(0.064 / rms, 0.24 / peak)
  const playbackRate = 2 ** (-(pitchErrorCents[key] ?? 0) / 1200)
  return { buffer, offset, gain, playbackRate }
}

export type Sample = ReturnType<typeof prepareSample>

export class Samples {
  private cache = new Map<string, Promise<Sample>>()
  private decoder?: OfflineAudioContext
  private formats = document.createElement('audio').canPlayType('audio/ogg; codecs="vorbis"')
    ? ['ogg', 'm4a'] : ['m4a', 'ogg']

  load(note: PlayedString) {
    const { key, ratio } = recordedSample(note)
    const original = this.recording(key)
    // Apply the fret interval after tuning the take, without altering the cache.
    return ratio === 1 ? original : original.then(sample => ({
      ...sample, playbackRate: sample.playbackRate * ratio,
    }))
  }

  private recording(key: string) {
    const cached = this.cache.get(key)
    if (cached) return cached

    const pending = this.fetchNote(key).catch(error => {
      this.cache.delete(key)
      throw error
    })
    this.cache.set(key, pending)
    return pending
  }

  private async fetchNote(key: string) {
    this.decoder ??= new OfflineAudioContext(1, 1, 48000)
    for (const format of this.formats) {
      const cancel = new AbortController()
      const timer = window.setTimeout(() => cancel.abort(), 6500)
      try {
        const path = `assets/audio/nylon/${key}.${format}`
        const response = await fetch(new URL(path, document.baseURI), { signal: cancel.signal })
        if (!response.ok) continue
        const buffer = await this.decoder.decodeAudioData(await response.arrayBuffer())
        return prepareSample(buffer, key)
      } catch {
        // A browser may report support but fail at decoding. Try the other format.
      } finally {
        window.clearTimeout(timer)
      }
    }
    throw new Error(`Cannot load ${key}`)
  }
}

// Explorar and Crear live on the same page. Keep a single decoder cache and
// unlock one playback context from the first user gesture in either view.
let bank: Samples | undefined
let context: AudioContext | undefined

export function sampleBank() {
  return bank ??= new Samples()
}

export function audioContext() {
  return context ??= new AudioContext({ latencyHint: 'interactive' })
}
