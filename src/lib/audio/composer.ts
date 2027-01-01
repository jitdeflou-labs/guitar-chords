import type { Song } from '../music/song.ts'
import { drumHits, stepsPerBeat } from '../music/drums.ts'
import { createDrumQueue, strike, type UpdateDrum } from './drums.ts'
import { audioContext, sampleBank, type Sample } from './samples.ts'
import { planSong, strumAttacks, strumRelease, type StrumSlot } from './song-plan.ts'
import { beatsPerBar, clickSample, prepareClick } from './practice-loop.ts'
import { isInBackground } from './page.ts'

export { renderMidi } from './midi.ts'

type Attack = { sample: Sample, delay: number, release: number }

async function prepare(song: Song, live = false) {
  const bank = sampleBank()
  const { steps, grid, duration } = planSong(song)
  const samples = new Map<string, Sample>()
  // The next edit can turn any empty cell into a stroke. Load each required
  // string once, even when the current pattern has no attack on that chord.
  if (live && grid.length) {
    const unique = new Map(grid.flatMap(cell => cell.notes.map(note => [note.sample, note] as const)))
    await Promise.all([...unique].map(async ([key, note]) => samples.set(key, await bank.load(note))))
  }
  const loaded = await Promise.all(steps.map(async ({ start, attacks }) => ({
    start,
    attacks: live && grid.length ? [] : await Promise.all(attacks.map(async ({ note, delay, release }) => ({
      sample: await bank.load(note), delay, release,
    }))),
  })))
  return { steps: loaded, duration, grid, samples }
}

// Use the same sound graph and string releases for listening and exporting.
function sound(output: AudioNode, attacks: Attack[], start: number, voices?: Set<AudioBufferSourceNode>) {
  return attacks.map(({ sample, delay, release }) => {
    const when = start + delay
    const source = output.context.createBufferSource()
    const level = output.context.createGain()
    // Each take is peak-limited to 0.24. Leave headroom for up to six strings.
    const gain = sample.gain * 0.65
    source.buffer = sample.buffer
    source.playbackRate.value = sample.playbackRate
    level.gain.setValueAtTime(0, when)
    const peak = when + 0.002
    level.gain.linearRampToValueAtTime(gain, peak)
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
    function endAt(end: number) {
      level.gain.setValueAtTime(gain, Math.max(peak, end - 0.016))
      level.gain.linearRampToValueAtTime(0, end)
      source.stop(end)
    }
    endAt(start + release)
    return {
      cancel() {
        voices?.delete(source)
        source.onended = null
        source.stop()
        source.disconnect()
        level.disconnect()
      },
      retime(end: number) {
        if (!voices?.has(source)) return
        level.gain.cancelScheduledValues(peak + 0.0001)
        endAt(end)
      },
    }
  })
}

type LiveMix = {
  guitar: () => boolean
  drums: () => boolean
  ready: (refresh: () => void) => void
}

// Only the current stroke and the short look-ahead window can need repair.
// A changed cell never retriggers a stroke whose first string already sounded.
function liveStrums(output: GainNode, voices: Set<AudioBufferSourceNode>, samples: Map<string, Sample>,
  pattern: NonNullable<Song['strums']>) {
  const pending = new Set<{ when: number, cell: StrumSlot, direction: string,
    end: number, strings: ReturnType<typeof sound> }>()

  function schedule(cell: StrumSlot, when: number) {
    for (const hit of pending) if (hit.end <= output.context.currentTime) pending.delete(hit)
    const attacks = strumAttacks(cell, pattern)
    const strings = sound(output, attacks.map(({ note, delay, release }) =>
      ({ sample: samples.get(note.sample)!, delay, release })), when, voices)
    pending.add({ when, cell, direction: pattern[cell.index]!, end: when + (attacks[0]?.release ?? 0), strings })
  }

  function refresh() {
    const now = output.context.currentTime
    for (const hit of [...pending]) {
      const { when, cell, direction, strings, end } = hit
      if (end <= now) continue
      if (when > now && direction !== pattern[cell.index]) {
        for (const string of strings) string.cancel()
        pending.delete(hit)
        schedule(cell, when)
      } else if (strings.length) {
        // An edit to the original cell applies on the next pass. A new
        // rest ahead must still cut the strings that are sounding now.
        const nextEnd = when + strumRelease(cell, pattern)
        if (nextEnd !== end && nextEnd > now) {
          hit.end = nextEnd
          for (const string of strings) string.retime(hit.end)
        }
      }
    }
  }
  return { schedule, refresh }
}

export function playSong(
  song: Song, loop: boolean | (() => boolean), onStep: (index: number) => void,
  onEnd: () => void, onError: () => void,
  metronome?: () => boolean, onClickUnavailable?: () => void,
  onDrumStep?: (step: number, update: UpdateDrum) => void,
  mix?: LiveMix,
): () => void {
  let stopped = false
  let timer: number | undefined
  const paints = new Set<number>()
  function paint(callback: () => void, delay: number) {
    const id = window.setTimeout(() => {
      paints.delete(id)
      if (!stopped) callback()
    }, delay)
    paints.add(id)
  }
  let output: GainNode | undefined
  let queue: ReturnType<typeof createDrumQueue> | undefined
  const voices = new Set<AudioBufferSourceNode>()

  function stop() {
    if (stopped) return
    stopped = true
    window.clearTimeout(timer)
    for (const id of paints) window.clearTimeout(id)
    paints.clear()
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
    const [{ steps, duration, grid, samples }] = await Promise.all([prepare(song, true), click])
    if (stopped) return
    if (!steps.length || context.state !== 'running') return finish(onError)
    const bus = context.createGain()
    const guitar = context.createGain()
    const kit = context.createGain()
    guitar.connect(bus)
    kit.connect(bus)
    // Keep headroom constant across track mutes, live and offline.
    if (song.drums || song.strums) bus.gain.value = 0.72
    if (song.drums) queue = createDrumQueue(kit, voices)
    const strums = song.strums && grid.length ? liveStrums(guitar, voices, samples, song.strums) : undefined
    if (mix) {
      guitar.gain.value = Number(mix.guitar())
      kit.gain.value = Number(mix.drums())
      mix.ready(() => {
        if (stopped) return
        guitar.gain.setTargetAtTime(Number(mix.guitar()), context.currentTime, 0.003)
        kit.gain.setTargetAtTime(Number(mix.drums()), context.currentTime, 0.003)
        strums?.refresh()
      })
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
        if (!strums) sound(guitar, step.attacks, when, voices)
        const current = index++
        paint(() => onStep(current), (when - now) * 1000)
      }
      // Share the chord origin even if the metronome is muted or unavailable.
      if (song.drums || strums) {
        const interval = period / stepsPerBeat
        subdivision = Math.max(subdivision, Math.floor((now - origin) / interval))
        while (subdivision < beatCount * stepsPerBeat && origin + subdivision * interval <= now + 0.1) {
          const when = origin + subdivision * interval
          strums?.schedule(grid[subdivision]!, when)
          if (song.drums && queue) {
            const { schedule: scheduleDrums, update } = queue
            const slot = subdivision % song.drums.length
            scheduleDrums(slot, when, song.drums[slot]!)
            if (onDrumStep) paint(() => onDrumStep(slot, update), (when - now) * 1000)
          }
          subdivision++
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
    if (song.drums || song.strums) {
      const mix = context.createGain()
      mix.gain.value = 0.72
      mix.connect(context.destination)
      bus = mix
    }
    if (song.drums) {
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
