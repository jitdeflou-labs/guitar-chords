import type { Position, PositionId } from '../../data/chords/catalog.ts'
import { sounding, type PlayedString, type StringNumber } from '../music/strings.ts'
import type { PerformanceMode, Stroke } from '../music/performance.ts'
import { Samples, type Sample } from './samples.ts'
import { PracticeLoop, type LoopControls } from './practice-loop.ts'
import { isInBackground } from './page.ts'

type Voice = { source: AudioBufferSourceNode, level: GainNode }
type PlayerEvents = {
  interrupted: () => void
  strike: (note: PlayedString, mode: PerformanceMode) => void
  status: (message: string, failed?: boolean) => void
  finish: () => void
}

export class Player {
  private events: PlayerEvents
  private samples = new Samples()
  private context?: AudioContext
  private output?: DynamicsCompressorNode
  private voices = new Map<StringNumber, Voice>()
  private generation = 0
  private timerIds = new Set<number>()
  private queued = Promise.resolve()
  private manual = false
  private lastStroke = 0
  private currentLoop: PracticeLoop | undefined

  get loop() { return this.currentLoop }

  constructor(events: PlayerEvents) {
    this.events = events
  }

  prepare(chord: Position) {
    // No live audio context until a gesture. A failed prefetch is retried on demand.
    for (const note of sounding(chord)) void this.samples.load(note).catch(() => {})
  }

  unlock() {
    try {
      if (!this.context) {
        this.context = new AudioContext({ latencyHint: 'interactive' })
        const limiter = this.context.createDynamicsCompressor()
        limiter.threshold.value = -5
        limiter.knee.value = 4
        limiter.ratio.value = 12
        limiter.attack.value = 0.002
        limiter.release.value = 0.15
        limiter.connect(this.context.destination)
        this.output = limiter
      }
      if (this.context.state !== 'running') void this.context.resume().catch(() => {})
      return this.context
    } catch {
      this.events.status('El audio no está disponible en este navegador. Puedes seguir consultando acordes.', true)
      return undefined
    }
  }

  play(strokes: Stroke[], mode: PerformanceMode) {
    if (strokes.length === 0) return false
    if (mode !== 'manual' || !this.manual) this.stop()
    this.manual = mode === 'manual'
    const context = this.unlock()
    if (!context) return false

    const generation = this.generation
    const loading = this.later(250, () => this.events.status('Preparando el sonido…'))
    const ready = Promise.all(strokes.map(stroke => this.samples.load(stroke.note)))
    // Start loading in parallel but commit gestures in order, even on a slow network.
    const result = ready.catch(() => null)
    this.queued = this.queued.then(async () => {
      if (generation !== this.generation) return
      const samples = await result
      if (generation !== this.generation) return
      if (context.state !== 'running') await this.waitUntilRunning(context)
      if (generation !== this.generation) return
      if (isInBackground()) return this.events.interrupted()
      this.clearTimer(loading)
      if (!samples || context.state !== 'running') {
        this.stop()
        const problem = samples ? 'El navegador pausó el audio.' : 'No se pudo cargar el sonido.'
        const retry = mode === 'reference' ? 'Toca la cuerda de nuevo.' : 'Pulsa Escuchar para reintentar.'
        this.events.status(`${problem} ${retry}`, true)
        return
      }
      this.events.status('')
      const start = Math.max(context.currentTime + 0.006, this.lastStroke + 0.005)
      for (const [i, { note, delay }] of strokes.entries()) {
        const when = start + delay
        this.sound(context, samples[i]!, note.number, when)
        this.lastStroke = when
        this.later((when - context.currentTime) * 1000, () => this.events.strike(note, mode))
      }
      if (mode === 'strum' || mode === 'arpeggio') {
        this.later((this.lastStroke - context.currentTime) * 1000 + 500, this.events.finish)
      }
    }).catch(() => {
      if (generation !== this.generation) return
      this.stop()
      this.events.status('No se pudo iniciar el sonido. Vuelve a intentarlo.', true)
    })
    return true
  }

  startLoop(columns: readonly PositionId[], controls: LoopControls) {
    this.stop()
    // iOS requires the context to be unlocked by the original user gesture.
    const context = this.unlock()
    if (!context || !columns.length) return controls.finish(true)
    const loop = new PracticeLoop(context, this.output!, {
      ...controls,
      finish: failed => {
        this.currentLoop = undefined
        controls.finish(failed)
      },
    })
    this.currentLoop = loop
    const ready = context.state === 'running' ? Promise.resolve() : this.waitUntilRunning(context)
    void loop.start(columns, this.samples, ready).catch(() => loop.stop(true))
  }

  stop() {
    this.currentLoop?.stop()
    this.generation++
    this.manual = false
    this.queued = Promise.resolve()
    this.lastStroke = 0
    for (const id of this.timerIds) this.clearTimer(id)
    for (const voice of this.voices.values()) this.release(voice, this.context!.currentTime)
    this.voices.clear()
    this.events.status('')
    this.events.finish()
  }

  private waitUntilRunning(context: AudioContext) {
    return new Promise<void>(resolve => {
      const done = () => {
        context.removeEventListener('statechange', done)
        window.clearTimeout(timer)
        resolve()
      }
      const timer = window.setTimeout(done, 1800)
      context.addEventListener('statechange', done)
    })
  }

  private later(ms: number, action: () => void) {
    const id = window.setTimeout(() => {
      this.timerIds.delete(id)
      action()
    }, ms)
    this.timerIds.add(id)
    return id
  }

  private clearTimer(id: number) {
    window.clearTimeout(id)
    this.timerIds.delete(id)
  }

  private release(voice: Voice, when: number) {
    voice.level.gain.cancelScheduledValues(when)
    voice.level.gain.setTargetAtTime(0, when, 0.005)
    voice.source.stop(when + 0.03)
  }

  private sound(context: AudioContext, sample: Sample, number: StringNumber, when: number) {
    const previous = this.voices.get(number)
    if (previous) this.release(previous, when)
    const source = context.createBufferSource()
    const level = context.createGain()
    source.buffer = sample.buffer
    source.playbackRate.value = sample.playbackRate
    level.gain.value = 0
    level.gain.setValueAtTime(0, when)
    level.gain.linearRampToValueAtTime(sample.gain, when + 0.002)
    source.connect(level).connect(this.output!)
    const voice = { source, level }
    this.voices.set(number, voice)
    source.onended = () => {
      if (this.voices.get(number) === voice) this.voices.delete(number)
      source.disconnect()
      level.disconnect()
    }
    source.start(when, sample.offset)
  }
}
