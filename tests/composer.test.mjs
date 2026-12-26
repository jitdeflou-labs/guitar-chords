import { test } from 'node:test'
import assert from 'node:assert/strict'
import { parseChart } from '../src/lib/music/song.ts'
import { audioContext, sampleBank } from '../src/lib/audio/samples.ts'
import { planSong } from '../src/lib/audio/song-plan.ts'
import { playSong, renderMidi, renderWav } from '../src/lib/audio/composer.ts'

function song(chart, mode = 'strum', bpm = 120) {
  const { bars } = parseChart(chart)
  return { title: 'Canción', author: '', bpm, mode, bars }
}

test('one downstroke or one equal-spaced arpeggio fits each chord, including thirds of a bar', () => {
  for (const bpm of [40, 83, 180]) {
    for (const mode of ['strum', 'arpeggio']) {
      const { steps, duration } = planSong(song('C | Dm G7 | E Ab7 D | F Fm F7 E7', mode, bpm))
      assert.equal(duration, 960 / bpm)
      assert.equal(steps.length, 10)
      for (const [index, { start, length, attacks }] of steps.entries()) {
        assert.ok(Math.abs(start + length - (steps[index + 1]?.start ?? duration)) < 1e-10)
        const gap = mode === 'strum' ? 0.007 : length / attacks.length
        for (const [i, { delay }] of attacks.entries()) {
          assert.equal(delay, i * gap)
          assert.ok(delay < length)
        }
      }
    }
  }
})

// Read back the MIDI stream without sharing the writer's event encoder.
async function readMidi(blob) {
  assert.equal(blob.type, 'audio/midi')
  const data = Buffer.from(await blob.arrayBuffer())
  assert.equal(data.subarray(0, 18).toString('hex'), '4d546864000000060000000103c04d54726b')
  assert.equal(data.readUInt32BE(18), data.length - 22)
  let pos = 22, tick = 0
  const events = []
  function readNumber() {
    let value = 0
    for (;;) {
      const next = data.readUInt8(pos++)
      value = value * 128 + (next & 127)
      if (next < 128) return value
    }
  }
  while (pos < data.length) {
    tick += readNumber()
    const status = data.readUInt8(pos++)
    if (status === 255) {
      const type = data.readUInt8(pos++)
      const size = readNumber()
      events.push([tick, type, data.subarray(pos, pos + size)])
      pos += size
    } else if (status === 192) events.push([tick, status, data.readUInt8(pos++)])
    else events.push([tick, status, data.readUInt8(pos++), data.readUInt8(pos++)])
  }
  assert.equal(pos, data.length)
  return events
}

test('MIDI format 0 carries tempo, meter, instrument, actual guitar voicings and releases', async () => {
  const events = await readMidi(renderMidi(song('D C# | D7', 'arpeggio')))
  assert.equal(events[0][2].toString(), 'Canción')
  assert.deepEqual(events[1], [0, 81, Buffer.from([7, 161, 32])])
  assert.deepEqual(events[2], [0, 88, Buffer.from([4, 2, 24, 8])])
  assert.deepEqual(events[3], [0, 192, 24])
  assert.deepEqual(events.slice(4, 8), [
    [0, 144, 50, 88], [480, 144, 57, 88], [960, 144, 62, 88], [1440, 144, 66, 88],
  ])
  assert.deepEqual(events.slice(8, 12), [50, 57, 62, 66].map(n => [1920, 128, n, 0]))
  assert.deepEqual(events.slice(12, 17).map(e => e[2]), [49, 56, 61, 65, 68])
  assert.deepEqual(events.at(-1), [7680, 47, Buffer.alloc(0)])
})

test('MIDI preserves the strum and 64 exact bars independent of enharmonic spelling', async () => {
  const flat = song(Array(64).fill('Gb Gbm Gb7').join('|'), 'strum', 73)
  const sharp = song(Array(64).fill('F# F#m F#7').join('|'), 'strum', 73)
  const events = await readMidi(renderMidi(flat))
  assert.deepEqual(events, await readMidi(renderMidi(sharp)))
  assert.deepEqual(events.slice(4, 10).map(e => e[0]), [0, 8, 16, 25, 33, 41])
  assert.equal(events.at(-1)[0], 64 * 3840)
})

const click = { duration: 0.05 }

function mockAudio(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 0 })
  globalThis.window = globalThis
  globalThis.document = { hidden: false, hasFocus: () => false, createElement: () => ({ canPlayType: () => '' }) }
  globalThis.AudioContext = class { get currentTime() { return Date.now() / 1000 } }
  t.after(() => {
    delete globalThis.window
    delete globalThis.document
    delete globalThis.AudioContext
    delete globalThis.OfflineAudioContext
  })
  const load = t.mock.method(sampleBank(), 'load', async note => ({
    buffer: note.sample, gain: 0.5, playbackRate: 1, offset: 0,
  }))
  const starts = [], stops = [], painted = [], ticks = []
  const node = {
    connect: next => next, disconnect() {},
    gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} },
  }
  Object.assign(audioContext(), {
    state: 'running',
    createGain() {
      const gain = { ...node.gain, linearRampToValueAtTime(value) { if (value) this.peak = value } }
      return { ...node, gain, context: this }
    },
    createBufferSource: () => ({
      ...node, playbackRate: {},
      connect(level) { this.level = level; return level },
      start(time) {
        starts.push([this.buffer, time])
        if (this.buffer === click) ticks.push({ time, peak: this.level.gain.peak })
      },
      stop(time) { stops.push(time) },
    }),
  })
  function run(loop = false) {
    return playSong(song('D E'), loop, index => painted.push(index),
      () => painted.push('end'), () => painted.push('error'))
  }
  async function advance(ms) {
    await new Promise(resolve => setImmediate(resolve))
    for (let t0 = 0; t0 < ms; t0 += 25) t.mock.timers.tick(25)
  }
  return { load, starts, stops, painted, ticks, run, advance }
}

test('one pass highlights every chord, releases all strings and finishes once', async t => {
  const { starts, stops, painted, run, advance } = mockAudio(t)
  run()
  await advance(4000)
  assert.deepEqual(painted, [0, 1, 'end'])
  assert.equal(starts.length, 10)
  assert.deepEqual(starts[0], ['s4-f0', 0.035])
  assert.deepEqual(starts[4], ['s6-f0', 1.035])
  assert.deepEqual(stops.slice(0, 10), [...Array(4).fill(1.035), ...Array(6).fill(2.035)])
})

test('repeat can be switched on and off during the final chord', async t => {
  const { painted, run, advance } = mockAudio(t)
  let repeat = false
  run(() => repeat)
  await advance(1600)
  repeat = true
  await advance(2000)
  repeat = false
  await advance(1000)
  assert.deepEqual(painted, [0, 1, 0, 1, 'end'])
})

test('loop, tab hiding and explicit cancellation leave no pending steps', async t => {
  const { painted, run, advance } = mockAudio(t)
  const cancel = run(true)
  await advance(2200)
  cancel()
  await advance(2500)
  assert.deepEqual(painted, [0, 1, 0])
  run(true)
  await advance(500)
  document.hidden = true
  await advance(2500)
  assert.deepEqual(painted, [0, 1, 0, 0, 'end'])
})

test('cancel before a slow load and report a later failure only for the active session', async t => {
  const { load, starts, painted, run, advance } = mockAudio(t)
  const sample = Promise.withResolvers()
  load.mock.mockImplementation(() => sample.promise)
  const stop = run()
  stop()
  run()
  sample.reject(new Error('offline'))
  await advance(2500)
  assert.deepEqual(starts, [])
  assert.deepEqual(painted, ['error'])
})

test('live click failure preserves guitar, then retry accents each bar across loops', async t => {
  const { starts, ticks, painted, advance } = mockAudio(t)
  document.baseURI = 'https://example.org/guitar/'
  let available = false
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url.pathname, '/guitar/assets/audio/click.wav')
    return { ok: available, arrayBuffer: async () => new ArrayBuffer(0) }
  })
  audioContext().decodeAudioData = async () => click
  let enabled = true
  const run = loop => playSong(song('D E G | C', 'arpeggio'), loop,
    index => painted.push(index), () => painted.push('end'), assert.fail,
    () => enabled, () => painted.push('missing click'))
  run(false)
  await advance(4100)
  assert.deepEqual(painted, ['missing click', 0, 1, 2, 3, 'end'])
  assert.equal(ticks.length, 0)

  available = true
  const start = audioContext().currentTime + 0.035
  const cancel = run(true)
  await advance(4250)
  assert.equal(ticks.length, 9)
  for (const [i, { time, peak }] of ticks.entries()) {
    assert.ok(Math.abs(time - start - i * 0.5) < 1e-9)
    assert.equal(peak, (i % 4 === 0 ? 0.58 : 0.41) * 0.65)
  }
  cancel()
  await advance(500)
  assert.equal(ticks.length, 9)

  enabled = false
  const restart = audioContext().currentTime + 0.035
  run(false)
  await advance(750)
  enabled = true
  await advance(1000)
  enabled = false
  await advance(2500)
  assert.deepEqual(ticks.slice(9).map(tick => tick.time), [restart + 1, restart + 1.5])
  assert.deepEqual(painted.slice(-5), [0, 1, 2, 3, 'end'])
  assert.ok(starts.some(([sample, when]) => sample === 's4-f0' && when === restart))
})

test('offline WAV chunks join at chord boundaries without losing samples at odd tempos', async t => {
  const { starts, painted } = mockAudio(t)
  let chunks = 0
  globalThis.OfflineAudioContext = class {
    constructor(channels, frames, rate) {
      assert.equal(channels, 1)
      assert.equal(rate, 48000)
      assert.ok(frames <= 18 * rate)
      this.destination = { context: audioContext() }
      this.data = new Float32Array(frames)
      this.data[0] = 0.5
      this.data[frames - 1] = -1.1
      chunks++
    }
    async startRendering() { return { getChannelData: () => this.data } }
  }
  const wav = await renderWav(song('E | E E E | E | E E | E E E E', 'arpeggio', 73))
  const data = Buffer.from(await wav.arrayBuffer())
  assert.equal(wav.type, 'audio/wav')
  assert.equal(data.length, 44 + 2 * Math.round(48000 * 5 * 240 / 73))
  assert.equal(data.toString('ascii', 0, 4), 'RIFF')
  assert.equal(data.readUInt32LE(4), data.length - 8)
  assert.equal(data.toString('ascii', 8, 16), 'WAVEfmt ')
  assert.equal(data.readUInt16LE(20), 1)
  assert.equal(data.readUInt16LE(22), 1)
  assert.equal(data.readUInt32LE(24), 48000)
  assert.equal(data.readUInt16LE(34), 16)
  assert.equal(data.toString('ascii', 36, 40), 'data')
  assert.equal(data.readUInt32LE(40), data.length - 44)
  assert.equal(data.readInt16LE(44), 16384)
  assert.equal(data.readInt16LE(data.length - 2), -32767)
  assert.equal(chunks, 2)
  await assert.rejects(renderWav(song('E'), () => false), { name: 'AbortError' })
  assert.equal(chunks, 2)
  assert.equal(starts.length, 66)
  assert.deepEqual(painted, [])
})
