import { captureHit, stepsPerBar, stepsPerBeat, type Drum, type DrumPattern } from '../music/drums.ts'
import { strike } from './drums.ts'
import { isInBackground } from './page.ts'
import { clickSample, prepareClick } from './practice-loop.ts'
import { audioContext } from './samples.ts'

export type Phase = 'count' | 'record' | 'loop'
type Callbacks = {
  click: () => boolean
  paint: (phase: Phase, step: number) => void
  commit: () => void
  finish: (message: string) => void
}

// A local fallback keeps the four count-in clicks audible even if the
// recording of the shared metronome cannot be fetched or decoded.
function fallback(context: AudioContext) {
  const buffer = context.createBuffer(1, 1600, 32000)
  const data = buffer.getChannelData(0)
  for (let i = 0; i < data.length; i++) data[i] = Math.sin(i * 0.27) * Math.exp(-i / 300) * 0.65
  return buffer
}

export function startDrumLoop(pattern: DrumPattern, record: boolean, bpm: number, callbacks: Callbacks) {
  const context = audioContext()
  const bus = context.createGain()
  bus.connect(context.destination)
  const voices = new Set<AudioBufferSourceNode>()
  const clickLevels = new Map<AudioBufferSourceNode, GainNode>()
  const interval = 60 / bpm / stepsPerBeat
  const first = record ? -stepsPerBar : 0
  const playback = record ? pattern.length : 0
  let next = first
  let painted = first - 1
  let origin = Infinity
  let timer: number | undefined
  let stopped = false
  let taking = record
  const hasHits = () => pattern.some(slot => slot.length > 0)

  function release(voice: AudioBufferSourceNode) {
    if (!voices.delete(voice)) return
    voice.onended = null
    voice.disconnect()
    clickLevels.get(voice)?.disconnect()
    clickLevels.delete(voice)
  }

  function stop(keep = false, message = '') {
    if (stopped) return
    stopped = true
    window.clearTimeout(timer)
    const now = context.currentTime
    bus.gain.setTargetAtTime(0, now, 0.003)
    for (const voice of voices) voice.stop(now + 0.018)
    window.setTimeout(() => {
      // A cancelled future click may never dispatch ended. Allow the bus to fade first.
      for (const voice of voices) release(voice)
      bus.disconnect()
    }, 50)
    if (taking && keep && hasHits()) callbacks.commit()
    callbacks.finish(message)
  }

  async function start() {
    if (context.state !== 'running') {
      timer = window.setTimeout(() => stop(false, 'Activa el sonido e inténtalo de nuevo.'), 1800)
      await context.resume()
      if (stopped) return
      window.clearTimeout(timer)
    }
    let tick: AudioBuffer | undefined
    await prepareClick(context, true, buffer => { tick = buffer }, () => {})
    if (stopped) return
    const sound = tick ?? fallback(context)

    function pulse(when: number, step: number) {
      const sample = clickSample(sound, step % stepsPerBar === 0 ? 0 : 1)
      const node = context.createBufferSource()
      const level = context.createGain()
      level.gain.value = sample.gain * 0.65
      node.buffer = sample.buffer
      node.connect(level).connect(bus)
      voices.add(node)
      clickLevels.set(node, level)
      node.onended = () => release(node)
      node.start(when)
    }

    // Negative steps are the count-in. The input window and every subsequent
    // pass are measured from the audio clock, never from timer callbacks.
    origin = context.currentTime + 0.045 - first * interval
    function schedule() {
      if (stopped) return
      if (isInBackground() || context.state !== 'running') return stop()
      const now = context.currentTime
      const current = Math.floor((now - origin) / interval)
      if (taking && current >= playback) {
        if (!hasHits()) return stop(false, 'No se grabaron golpes. Vuelve a intentarlo.')
        taking = false
        callbacks.commit()
      }
      if (current >= first && current !== painted) {
        painted = current
        if (current < 0) callbacks.paint('count', current + stepsPerBar)
        else callbacks.paint(taking ? 'record' : 'loop', current % pattern.length)
      }
      // Skip missed steps instead of replaying a burst after a stalled frame.
      next = Math.max(next, current)
      while (origin + next * interval <= now + 0.1) {
        const when = origin + next * interval
        if (next >= playback && !hasHits()) break
        if (next % stepsPerBeat === 0 && (next < 0 || callbacks.click())) pulse(when, next)
        if (next >= playback) {
          for (const drum of pattern[next % pattern.length]!) strike(bus, drum, when, voices)
        }
        next++
      }
      timer = window.setTimeout(schedule, 20)
    }
    schedule()
  }

  void start().catch(() => stop(false, 'No se pudo iniciar la batería. Vuelve a intentarlo.'))
  return {
    stop,
    capture(drum: Drum) {
      if (stopped || !taking) return
      const scheduled = next > playback && !pattern[0]!.includes(drum)
      const slot = captureHit(pattern, drum, context.currentTime - origin, bpm)
      // An early downbeat can arrive inside the look-ahead window, after
      // the first pass has already queued the other voices on step zero.
      if (slot === 0 && scheduled) strike(bus, drum, origin + playback * interval, voices)
      return slot
    },
  }
}
