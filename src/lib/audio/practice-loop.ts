import { position, type PositionId } from '../../data/chords/catalog.ts'
import { sequence } from '../music/performance.ts'
import type { Sample, Samples } from './samples.ts'
import { isInBackground } from './page.ts'

export const beatsPerBar = 4
const lookAhead = 0.095

export type LoopControls = {
  bpm: number
  click: boolean
  beat: (column: number, pulse: number) => void
  clickUnavailable: () => void
  finish: (failed: boolean) => void
}

// The audio clock sets the tempo. A late UI frame never queues a burst of strums.
export class BeatClock {
  private index = 0
  private next: number
  private period: number

  constructor(bpm: number, start: number) {
    this.next = start
    this.period = 60 / bpm
  }

  setTempo(bpm: number, now: number) {
    if (this.index > 0) {
      const remaining = Math.max(0, Math.min(1, (this.next - now) / this.period))
      this.next = Math.max(now, this.next - this.period) + remaining * 60 / bpm
    }
    this.period = 60 / bpm
  }

  take(now: number, count: number) {
    if (this.next > now + lookAhead) return
    const when = this.next < now ? now + 0.012 : this.next
    const column = Math.floor(this.index / beatsPerBar) % count
    const pulse = this.index % beatsPerBar
    this.index++
    this.next = when + this.period
    return { when, column, pulse }
  }
}

let clickBuffer: Promise<AudioBuffer> | undefined

async function fetchClick(context: AudioContext) {
  const controller = new AbortController()
  const timer = window.setTimeout(() => controller.abort(), 6500)
  try {
    const url = new URL('assets/audio/click.wav', document.baseURI)
    const response = await fetch(url, { signal: controller.signal })
    if (!response.ok) throw new Error('Click unavailable')
    return await context.decodeAudioData(await response.arrayBuffer())
  } finally {
    window.clearTimeout(timer)
  }
}

// Live players share the recording. A slow click can join later without
// blocking the guitar, including when enabled after playback has started.
export function prepareClick(
  context: AudioContext, enabled: boolean, loaded: (buffer: AudioBuffer) => void, unavailable: () => void,
) {
  clickBuffer ??= fetchClick(context).catch(error => {
    clickBuffer = undefined
    throw error
  })
  const click = clickBuffer.then(loaded, unavailable)
  if (!enabled) return
  let timer: number
  const limit = new Promise<void>(resolve => { timer = window.setTimeout(resolve, 650) })
  return Promise.race([click, limit]).finally(() => window.clearTimeout(timer))
}

export function clickSample(buffer: AudioBuffer, pulse: number): Sample {
  return { buffer, playbackRate: 1, offset: 0, gain: pulse === 0 ? 0.58 : 0.41 }
}

type Bar = { sample: Sample, delay: number }[]

// Each run owns its nodes and pending callbacks, including while samples load.
export class PracticeLoop {
  private context: AudioContext
  private controls: LoopControls
  private output: GainNode
  private clicks: GainNode
  private tick: AudioBuffer | undefined
  private clock: BeatClock | undefined
  private bars: Bar[] = []
  private voices = new Set<AudioBufferSourceNode>()
  private strings = new Set<GainNode>()
  private timer: number | undefined
  private paint: number | undefined
  private stopped = false

  constructor(context: AudioContext, destination: AudioNode, controls: LoopControls) {
    this.context = context
    this.controls = controls
    this.output = context.createGain()
    this.output.connect(destination)
    this.clicks = context.createGain()
    this.clicks.connect(this.output)
    this.setClick(controls.click)
  }

  setTempo(bpm: number) {
    this.controls.bpm = bpm
    this.clock?.setTempo(bpm, this.context.currentTime)
  }

  setClick(enabled: boolean) {
    this.clicks.gain.value = Number(enabled)
  }

  async start(columns: readonly PositionId[], samples: Samples, ready: Promise<void>) {
    const context = this.context
    const click = prepareClick(context, this.controls.click, buffer => { this.tick = buffer }, () => {
      if (!this.stopped) this.controls.clickUnavailable()
    })
    const bars = columns.map(id => Promise.all(sequence(position(id), 'strum').map(async stroke => ({
      sample: await samples.load(stroke.note), delay: stroke.delay,
    }))))
    const [loaded] = await Promise.all([Promise.all(bars), ready, click])
    if (this.stopped) return
    if (context.state !== 'running') throw new Error('Audio suspended')
    this.bars = loaded
    context.addEventListener('statechange', this.interrupted)
    this.clock = new BeatClock(this.controls.bpm, context.currentTime + 0.035)
    this.schedule()
  }

  private interrupted = () => {
    if (this.context.state !== 'running') this.stop()
  }

  private schedule = () => {
    if (this.stopped) return
    const beat = this.clock!.take(this.context.currentTime, this.bars.length)
    if (beat) {
      if (isInBackground()) return this.stop()
      const { when, column, pulse } = beat
      if (pulse === 0) {
        // Damp even the strings omitted by the incoming chord.
        for (const level of this.strings) level.gain.setTargetAtTime(0, when, 0.006)
        this.strings.clear()
        for (const { sample, delay } of this.bars[column]!) {
          const level = this.sound(sample, when + delay, 0.92, this.output)
          this.strings.add(level)
        }
      }
      if (this.tick) this.sound(clickSample(this.tick, pulse), when, 1, this.clicks)
      this.paint = window.setTimeout(() => {
        if (!this.stopped) this.controls.beat(column, pulse)
      }, (when - this.context.currentTime) * 1000)
    }
    this.timer = window.setTimeout(this.schedule, 25)
  }

  private sound(sample: Sample, when: number, volume: number, bus: AudioNode) {
    const source = this.context.createBufferSource()
    const level = this.context.createGain()
    source.buffer = sample.buffer
    source.playbackRate.value = sample.playbackRate
    level.gain.setValueAtTime(0, when)
    level.gain.linearRampToValueAtTime(sample.gain * volume, when + 0.002)
    source.connect(level).connect(bus)
    this.voices.add(source)
    source.onended = () => {
      this.voices.delete(source)
      this.strings.delete(level)
      source.disconnect()
      level.disconnect()
    }
    source.start(when, sample.offset)
    return level
  }

  stop(failed = false) {
    if (this.stopped) return
    this.stopped = true
    window.clearTimeout(this.timer)
    window.clearTimeout(this.paint)
    this.context.removeEventListener('statechange', this.interrupted)
    const now = this.context.currentTime
    this.output.gain.setTargetAtTime(0, now, 0.004)
    for (const voice of this.voices) voice.stop(now + 0.022)
    window.setTimeout(() => {
      this.output.disconnect()
      this.clicks.disconnect()
    }, 60)
    this.controls.finish(failed)
  }
}
