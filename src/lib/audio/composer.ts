import type { Song } from '../music/song.ts'
import { drumHits, stepsPerBeat } from '../music/drums.ts'
import { createDrumQueue, strike, type UpdateDrum } from './drums.ts'
import { audioContext, sampleBank, type Sample } from './samples.ts'
import { planSong } from './song-plan.ts'
import { beatsPerBar, clickSample, prepareClick } from './practice-loop.ts'
import { isInBackground } from './page.ts'

export { renderMidi } from './midi.ts'

type Attack = { sample: Sample, delay: number, release: number }

async function prepare(song: Song) {
  const bank = sampleBank()
  const { steps, duration } = planSong(song)
  const loaded = await Promise.all(steps.map(async ({ start, attacks }) => ({
    start,
    attacks: await Promise.all(attacks.map(async ({ note, delay, release }) => ({
      sample: await bank.load(note), delay, release,
    }))),
  })))
  return { steps: loaded, duration }
}

// Use the same sound graph and string releases for listening and exporting.
function sound(output: AudioNode, attacks: Attack[], start: number, voices?: Set<AudioBufferSourceNode>) {
  for (const { sample, delay, release } of attacks) {
    const when = start + delay
    const end = start + release
    const source = output.context.createBufferSource()
    const level = output.context.createGain()
    // Each take is peak-limited to 0.24. Leave headroom for up to six strings.
    const gain = sample.gain * 0.65
    source.buffer = sample.buffer
    source.playbackRate.value = sample.playbackRate
    level.gain.setValueAtTime(0, when)
    level.gain.linearRampToValueAtTime(gain, when + 0.002)
    level.gain.setValueAtTime(gain, end - 0.016)
    level.gain.linearRampToValueAtTime(0, end)
    source.connect(level).connect(output)
    if (voices) {
      voices.add(source)
      source.onended = () => {
        voices.delete(source)
        source.disconnect()
        level.disconnect()
      }
    }
    source.start(when, sample.offset)
    source.stop(end)
  }
}

export function playSong(
  song: Song, loop: boolean | (() => boolean), onStep: (index: number) => void,
  onEnd: () => void, onError: () => void,
  metronome?: () => boolean, onClickUnavailable?: () => void,
  onDrumStep?: (step: number, update: UpdateDrum) => void,
): () => void {
  let stopped = false
  let timer: number | undefined
  let paint: number | undefined
  let output: GainNode | undefined
  let queue: ReturnType<typeof createDrumQueue> | undefined
  const voices = new Set<AudioBufferSourceNode>()

  function stop() {
    if (stopped) return
    stopped = true
    window.clearTimeout(timer)
    window.clearTimeout(paint)
    queue?.clear()
    if (output) {
      const now = output.context.currentTime
      output.gain.setTargetAtTime(0, now, 0.003)
      for (const voice of voices) voice.stop(now + 0.018)
      window.setTimeout(() => output?.disconnect(), 50)
    }
  }

  function finish(callback: () => void) {
    if (stopped) return
    stop()
    callback()
  }

  async function start() {
    // Unlock on the original gesture, before waiting for any sample requests.
    const context = audioContext()
    if (context.state !== 'running') {
      timer = window.setTimeout(() => finish(onError), 1800)
      await context.resume()
      if (stopped) return
      window.clearTimeout(timer)
    }
    let tick: AudioBuffer | undefined
    const click = metronome && prepareClick(context, metronome(), buffer => { tick = buffer }, () => {
      if (!stopped) onClickUnavailable?.()
    })
    const [{ steps, duration }] = await Promise.all([prepare(song), click])
    if (stopped) return
    if (!steps.length || context.state !== 'running') return finish(onError)
    const bus = context.createGain()
    if (song.drums) {
      bus.gain.value = 0.72
      queue = createDrumQueue(bus, voices)
    }
    output = bus
    bus.connect(context.destination)
    const clicks = metronome && context.createGain()
    clicks?.connect(bus)
    const period = 60 / song.bpm
    const beatCount = song.bars.length * beatsPerBar
    let beat = 0
    let subdivision = 0
    let origin = context.currentTime + 0.035
    let index = 0
    function schedule() {
      if (stopped) return
      if (isInBackground() || context.state !== 'running') return finish(onEnd)
      const now = context.currentTime
      // Read Repeat at the last scheduling boundary, after the last chord has
      // sounded. The user can still change their mind during that chord.
      if (index === steps.length && now + 0.1 >= origin + duration) {
        if (typeof loop === 'function' ? loop() : loop) {
          origin += duration
          index = 0
          beat = 0
          subdivision = 0
        } else if (now >= origin + duration) return finish(onEnd)
      }
      const step = steps[index]
      if (step && origin + step.start <= now + 0.1) {
        // A busy main thread may miss a deadline. Resume without a burst of old attacks.
        if (origin + step.start < now) origin = now + 0.012 - step.start
        const when = origin + step.start
        sound(bus, step.attacks, when, voices)
        const current = index++
        paint = window.setTimeout(() => { if (!stopped) onStep(current) }, (when - now) * 1000)
      }
      // Share the chord origin even if the metronome is muted or unavailable.
      if (song.drums && queue) {
        const { schedule: scheduleDrums, update } = queue
        const interval = period / stepsPerBeat
        subdivision = Math.max(subdivision, Math.floor((now - origin) / interval))
        while (subdivision < beatCount * stepsPerBeat && origin + subdivision * interval <= now + 0.1) {
          const when = origin + subdivision * interval
          const slot = subdivision++ % song.drums.length
          scheduleDrums(slot, when, song.drums[slot]!)
          if (onDrumStep) window.setTimeout(() => { if (!stopped) onDrumStep(slot, update) }, (when - now) * 1000)
        }
      }
      // Count quarter notes from the same origin as the chords, even for
      // three-chord bars. Skip missed beats instead of playing a catch-up burst.
      if (tick && clicks && metronome) {
        const enabled = metronome()
        clicks.gain.value = Number(enabled)
        beat = Math.max(beat, Math.ceil((now - origin) / period))
        const when = origin + beat * period
        if (enabled && beat < beatCount && when <= now + 0.1) {
          const sample = clickSample(tick, beat % beatsPerBar)
          sound(clicks, [{ sample, delay: 0, release: tick.duration }], when, voices)
          beat++
        }
      }
      timer = window.setTimeout(schedule, 25)
    }
    schedule()
  }

  void start().catch(() => finish(onError))
  return stop
}

const rate = 48000

function wavHeader(frames: number) {
  const header = new DataView(new ArrayBuffer(44))
  header.setUint32(0, 0x52494646) // RIFF
  header.setUint32(4, 36 + frames * 2, true)
  header.setUint32(8, 0x57415645) // WAVE
  header.setUint32(12, 0x666d7420) // fmt
  header.setUint32(16, 16, true)
  header.setUint16(20, 1, true) // PCM
  header.setUint16(22, 1, true) // mono
  header.setUint32(24, rate, true)
  header.setUint32(28, rate * 2, true)
  header.setUint16(32, 2, true)
  header.setUint16(34, 16, true)
  header.setUint32(36, 0x64617461) // data
  header.setUint32(40, frames * 2, true)
  return header.buffer
}

export async function renderWav(song: Song, isCurrent = () => true): Promise<Blob> {
  const { steps, duration } = await prepare(song)
  const parts: BlobPart[] = [wavHeader(Math.round(duration * rate))]
  // Bound the temporary float buffer on mobile. Cut only between chords and
  // round cumulative times to preserve exactly the requested number of frames.
  let first = 0
  while (first < steps.length) {
    if (!isCurrent()) throw new DOMException('Chart changed', 'AbortError')
    const start = steps[first]!.start
    let next = first + 1
    while (next < steps.length && steps[next]!.start - start < 12) next++
    const end = steps[next]?.start ?? duration
    const frames = Math.round(end * rate) - Math.round(start * rate)
    const context = new OfflineAudioContext(1, frames, rate)
    let bus: AudioNode = context.destination
    if (song.drums) {
      const mix = context.createGain()
      mix.gain.value = 0.72
      mix.connect(context.destination)
      bus = mix
      for (const { drum, step } of drumHits(song.drums, song.bars.length)) {
        const time = step * 60 / song.bpm / stepsPerBeat
        if (time >= end) break
        strike(bus, drum, time - start)
      }
    }
    for (const step of steps.slice(first, next)) sound(bus, step.attacks, step.start - start)
    const samples = (await context.startRendering()).getChannelData(0)
    const pcm = new DataView(new ArrayBuffer(frames * 2))
    for (let i = 0; i < frames; i++) {
      const value = Math.min(1, Math.max(-1, samples[i]!))
      pcm.setInt16(i * 2, Math.round(value * 32767), true)
    }
    parts.push(new Blob([pcm.buffer]))
    first = next
  }
  return new Blob(parts, { type: 'audio/wav' })
}
