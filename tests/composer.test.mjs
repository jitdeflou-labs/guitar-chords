import { test } from 'node:test'
import assert from 'node:assert/strict'
import { positions } from '../src/data/chords/catalog.ts'
import { captureHit, newPattern, setHit } from '../src/lib/music/drums.ts'
import { strumBar, nextStrum } from '../src/lib/music/strums.ts'
import { parseChart } from '../src/lib/music/song.ts'
import { midiNumber, sounding } from '../src/lib/music/strings.ts'
import { audioContext, sampleBank } from '../src/lib/audio/samples.ts'
import { drumBuffer } from '../src/lib/audio/drums.ts'
import { planSong } from '../src/lib/audio/song-plan.ts'
import { playSong, renderMidi, renderWav } from '../src/lib/audio/composer.ts'

function song(chart, mode = 'strum', bpm = 120) {
  const { bars } = parseChart(chart)
  return { title: 'Canción', author: '', bpm, mode, bars }
}

test('downstrokes still split the bar evenly with 7 ms between adjacent strings', () => {
  for (const bpm of [40, 83, 180]) {
    const { steps, duration } = planSong(song('C | Dm G7 | E Ab7 D | F Fm F7 E7', 'strum', bpm))
    assert.equal(duration, 960 / bpm)
    const counts = [1, 2, 2, 3, 3, 3, 4, 4, 4, 4]
    assert.equal(steps.length, counts.length)
    for (const [index, { start, length, attacks }] of steps.entries()) {
      assert.ok(Math.abs(start + length - (steps[index + 1]?.start ?? duration)) < 1e-10)
      assert.equal(length, 240 / bpm / counts[index])
      for (const [i, { delay, release }] of attacks.entries()) {
        assert.equal(delay, i * 0.007)
        assert.equal(release, length)
      }
    }
  }
})

test('arpeggios keep eight eighth notes per bar and change bass on whole beats', () => {
  for (const bpm of [40, 83, 180]) {
    const { steps, duration } = planSong(song('D | Am E | E7 Ab7 D | F Fm F7 E7', 'arpeggio', bpm))
    assert.equal(duration, 960 / bpm)
    assert.deepEqual(steps.map(s => s.attacks.length), [8, 4, 4, 2, 2, 4, 2, 2, 2, 2])
    const attacks = steps.flatMap(s => s.attacks.map(a => s.start + a.delay))
    for (const [i, time] of attacks.entries()) assert.ok(Math.abs(time - i * 30 / bpm) < 1e-10)
    for (const [i, step] of steps.entries()) {
      assert.ok(Math.abs(step.start + step.length - (steps[i + 1]?.start ?? duration)) < 1e-10)
    }
  }
})

test('all voicings use sounding strings, characteristic tones and clean re-attacks', () => {
  for (const chord of positions) {
    const notes = sounding(chord)
    for (const count of [1, 2, 3, 4]) {
      const { steps } = planSong(song(Array(count).fill(chord.symbol).join(' '), 'arpeggio'))
      for (const { attacks, length } of steps) {
        assert.equal(attacks.length, length * 4)
        assert.equal(attacks[0].note.sample, notes[0].sample)
        const intervals = attacks.map(({ note }) => (midiNumber(note) - midiNumber(notes[0])) % 12)
        assert.ok(intervals.includes(chord.id.endsWith('7') ? 10 : chord.id.endsWith('m') ? 3 : 4))
        for (const [i, { note, delay, release }] of attacks.entries()) {
          assert.ok(notes.some(n => n.sample === note.sample))
          const next = attacks.slice(i + 1).find(a => a.note.number === note.number)
          assert.equal(release, next?.delay ?? length)
          assert.ok(release > delay)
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
  assert.deepEqual(events.slice(12, 16).map(e => e[2]), [49, 61, 65, 68])
  assert.deepEqual(events.at(-1), [7680, 47, Buffer.alloc(0)])
})

test('MIDI releases each repeated key before its next attack on the same tick', async () => {
  const events = await readMidi(renderMidi(song('D | Em C D7 | F Fm F7 E7', 'arpeggio', 83)))
  const active = new Set()
  let count = 0
  for (const [tick, status, note] of events) {
    if (status === 144) {
      assert.equal(tick, 480 * count++)
      assert.ok(!active.has(note))
      active.add(note)
    }
    if (status === 128) assert.ok(active.delete(note))
  }
  assert.equal(count, 24)
  assert.equal(active.size, 0)
  assert.deepEqual(events.filter(e => e[0] === 1920), [[1920, 128, 50, 0], [1920, 144, 50, 88]])
  assert.deepEqual(events.at(-1), [3 * 3840, 47, Buffer.alloc(0)])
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
  const starts = [], offsets = [], stops = [], painted = [], ticks = []
  const node = {
    connect: next => next, disconnect() {},
    gain: { cancelScheduledValues() {}, setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} },
  }
  Object.assign(audioContext(), {
    state: 'running',
    createBuffer(_, frames, sampleRate) {
      const data = new Float32Array(frames)
      return { duration: frames / sampleRate, getChannelData: () => data }
    },
    createGain() {
      const gain = { ...node.gain, linearRampToValueAtTime(value) { if (value) this.peak = value } }
      return { ...node, gain, context: this }
    },
    createBufferSource: () => ({
      ...node, playbackRate: {},
      connect(level) { this.level = level; return level },
      start(time, offset) {
        starts.push([this.buffer, time])
        offsets.push(offset)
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
  return { load, starts, offsets, stops, painted, ticks, run, advance }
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

test('live and WAV arpeggios share attack and release times across chord changes', async t => {
  const { starts, stops, painted, advance } = mockAudio(t)
  const piece = song('D | Em C D7', 'arpeggio')
  playSong(piece, false, i => painted.push(i), () => painted.push('end'), assert.fail)
  await advance(4200)
  assert.deepEqual(painted, [0, 1, 2, 3, 'end'])
  assert.equal(starts.length, 16)
  assert.deepEqual(starts.slice(8).map(([sample]) => sample),
    ['s6-f0', 's3-f0', 's5-f3', 's1-f0', 's4-f0', 's3-f2', 's2-f1', 's1-f2'])
  const liveEnds = stops.slice(0, 16)
  assert.equal(liveEnds[0], starts[4][1])
  globalThis.OfflineAudioContext = class {
    destination = { context: audioContext() }
    async startRendering() { return { getChannelData: () => new Float32Array(48000 * 4) } }
  }
  const before = stops.length
  await renderWav(piece)
  assert.equal(starts.length, 32)
  for (let i = 0; i < 16; i++) {
    assert.equal(starts[16 + i][0], starts[i][0])
    assert.equal(starts[16 + i][1], i / 4)
    assert.ok(Math.abs(starts[i][1] - 0.035 - i / 4) < 1e-10)
    assert.ok(Math.abs(stops[before + i] - (liveEnds[i] - 0.035)) < 1e-10)
  }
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
  assert.equal(starts.length, 40)
  assert.deepEqual(painted, [])
})

test('MIDI repeats percussion on channel 10 and keeps all guitar messages and duration', async () => {
  const piece = song('D G | A7', 'arpeggio', 93)
  const guitar = await readMidi(renderMidi(piece))
  const drums = newPattern(1)
  drums[0].push('kick', 'hat')
  drums[15].push('snare')
  const mix = await readMidi(renderMidi({ ...piece, drums }))
  assert.deepEqual(mix.filter(([, type]) => type !== 0x99 && type !== 0x89), guitar)
  for (const [type, delay] of [[0x99, 0], [0x89, 120]]) {
    assert.deepEqual(mix.filter(([, status]) => status === type).map(([tick, , key]) => [tick - delay, key]),
      [[0, 36], [0, 42], [3600, 38], [3840, 36], [3840, 42], [7440, 38]])
  }
})

test('MIDI follows recorded layers and corrected steps across both bars, including the last sixteenth', async () => {
  const drums = newPattern(2)
  const bpm = 120
  captureHit(drums, 'kick', 0, bpm, true)
  captureHit(drums, 'kick', 4, bpm, true)
  captureHit(drums, 'snare', 4.5, bpm, true)
  captureHit(drums, 'hat', 8, bpm, true)
  setHit(drums, 'snare', 4, false)
  setHit(drums, 'snare', 20, true)
  setHit(drums, 'crashR', 31, true)
  const events = await readMidi(renderMidi({ ...song('C | Am | Dm | G7', 'strum', bpm), drums }))
  const notes = events.filter(([, status]) => status === 0x99)
  assert.deepEqual(notes.map(([tick, , key]) => [tick / 240, key]), [
    [0, 36], [0, 42], [20, 38], [31, 57],
    [32, 36], [32, 42], [52, 38], [63, 57],
  ])
})

test('guitar and kit start together, including the final subdivision at 180 BPM and the next pass', async t => {
  const { starts, advance } = mockAudio(t)
  const drums = newPattern(1)
  drums[0].push('kick', 'hat')
  drums[15].push('snare')
  const slots = []
  const cancel = playSong({ ...song('D E A', 'strum', 180), drums }, true, () => {},
    assert.fail, assert.fail, undefined, undefined, slot => slots.push(slot))
  await advance(2780)
  cancel()
  const hits = starts.filter(([buffer]) => typeof buffer === 'object')
  const expected = [0, 0, 15, 16, 16, 31, 32, 32]
  assert.equal(hits.length, expected.length)
  for (const [i, [, time]] of hits.entries()) assert.ok(Math.abs(time - starts[0][1] - expected[i] / 12) < 1e-8)
  assert.deepEqual(slots.slice(0, 33), Array.from({ length: 33 }, (_, i) => i % 16))
  const before = slots.length
  await advance(1000)
  assert.equal(slots.length, before)
})

test('editing an upcoming step in the mix preserves the other voice and the guitar clock', async t => {
  const { starts, advance, stops } = mockAudio(t)
  const drums = newPattern(1)
  drums[4].push('kick', 'hat')
  let edit
  const chords = []
  const cancel = playSong({ ...song('D | D'), drums }, false, i => chords.push(i),
    assert.fail, assert.fail, undefined, undefined, (_, update) => { edit = update })
  await advance(475)
  const before = stops.length
  for (const [drum, enabled] of [['kick', false], ['snare', true]]) {
    setHit(drums, drum, 4, enabled)
    edit(4, drum, enabled)
  }
  assert.equal(stops.length, before + 1)
  await advance(2200)
  const hits = starts.filter(([buffer]) => typeof buffer === 'object')
  const expected = ['kick', 'hat', 'snare', 'hat', 'snare']
  assert.equal(hits.length, expected.length)
  for (const [i, [buffer, time]] of hits.entries()) {
    assert.equal(buffer, drumBuffer(audioContext(), expected[i]))
    assert.equal(Math.round((time - starts[0][1]) * 1000), i < 3 ? 500 : 2500)
  }
  assert.deepEqual(chords, [0, 1])
  cancel()
})

test('WAV carries the cymbal tail into the following chunk without a fresh attack', async t => {
  const { starts, offsets } = mockAudio(t)
  const drums = newPattern(1)
  drums[15].push('crashR')
  globalThis.OfflineAudioContext = class {
    destination = { context: audioContext() }
    createGain() { return audioContext().createGain() }
    constructor(_, frames) { this.frames = frames }
    async startRendering() { return { getChannelData: () => new Float32Array(this.frames) } }
  }
  const wav = await renderWav({ ...song('D | D | D', 'strum', 40), drums })
  assert.equal(wav.size, 44 + 2 * 18 * 48000)
  const hits = starts.flatMap(([b, time], index) => typeof b === 'object' ? [[time, offsets[index]]] : [])
  assert.deepEqual(hits, [[5.625, 0], [11.625, 0], [0, 0.375], [5.625, 0]])
})

test('the three exercises share the sixteenth grid and every gesture is reachable on each slot', () => {
  for (const [name, hits] of [['pulse', [0, 4, 8, 12]], ['syncopation', [0, 4, 6, 10, 12, 14]],
    ['offbeat', [2, 6, 10, 14]], ['empty', []]]) {
    const pattern = strumBar(name)
    assert.equal(pattern.length, 16)
    assert.deepEqual(pattern.flatMap((stroke, i) => stroke === 'air' ? [] : [i]), hits)
    for (const i of hits) assert.equal(pattern[i], i % 4 ? 'up' : 'down')
  }
  for (let i = 0; i < 16; i++) {
    let stroke = 'air'
    const seen = new Set()
    for (let n = 0; n < 4; n++) seen.add(stroke = nextStrum(stroke, i))
    assert.equal(stroke, 'air')
    assert.deepEqual(seen, new Set(['down', 'up', 'air', 'rest']))
  }
})

test('air sustains, rest cuts and an upstroke uses only the sounding strings in reverse', async () => {
  const strums = strumBar('empty')
  strums[0] = 'down'
  strums[6] = 'up'
  strums[8] = 'rest'
  const piece = { ...song('D'), strums }
  const { attacks } = planSong(piece).steps[0]
  assert.deepEqual(attacks.map(a => a.note.number), [4, 3, 2, 1, 1, 2, 3, 4])
  assert.deepEqual(attacks.map(a => a.release), [.75, .75, .75, .75, 1, 1, 1, 1])
  const events = await readMidi(renderMidi(piece))
  assert.deepEqual(events.filter(e => e[1] === 0x90).map(e => e[2]), [50, 57, 62, 66, 66, 62, 57, 50])
  assert.deepEqual(events.filter(e => e[1] === 0x80).map(e => e[0]), [1440, 1440, 1440, 1440, 1920, 1920, 1920, 1920])
  assert.deepEqual(events.at(-1).slice(0, 2), [3840, 47])
})

test('a single grid respects thirds and every chord boundary at all supported tempos', () => {
  for (const bpm of [40, 83, 180]) {
    const piece = song('E | Am D | E Em E7 | C G Am F', 'strum', bpm)
    const full = strumBar('empty').fill('down')
    const { steps, grid } = planSong({ ...piece, strums: full })
    assert.equal(grid.length, 64)
    const starts = []
    for (const { start, length, attacks } of steps) {
      for (const { delay, release, note } of attacks) {
        assert.ok(delay >= 0 && delay < release && release <= length + 1e-9)
        if (note.number === attacks[0].note.number) starts.push(start + delay)
      }
    }
    assert.equal(starts.length, 64)
    starts.forEach((when, i) => assert.ok(Math.abs(when - i * 15 / bpm) < 1e-9))
    const strums = strumBar('empty')
    strums[0] = 'down'
    const thirds = planSong({ ...song('E G Am', 'strum', bpm), strums }).steps
    assert.ok(thirds[0].attacks.every(a => a.release === 80 / bpm))
    assert.ok(thirds.slice(1).every(step => step.attacks.length === 0))
  }
})

for (const bars of [1, 2, 4]) {
  test(`guitar and percussion repeat together every ${bars} bars and stop at the chart ending`, async () => {
    const strums = Array(bars * 16).fill('air')
    const drums = newPattern(bars)
    strums[strums.length - 1] = 'up'
    drums.at(-1).push('hat')
    const piece = { ...song('D | D | D | D | D | D | D | D | D', 'strum', 83), strums, drums }
    const events = await readMidi(renderMidi(piece))
    const expected = []
    for (let bar = bars; bar <= 9; bar += bars) expected.push(bar * 3840 - 240)
    assert.deepEqual(events.filter(e => e[1] === 0x99).map(e => e[0]), expected)
    assert.deepEqual(events.filter(e => e[1] === 0x90 && e[2] === 66).map(e => e[0]), expected)
    assert.equal(events.at(-1)[0], 3840 * 9)
  })
}

test('live and WAV render identical strums and cuts through chord changes', async t => {
  const { starts, stops, advance, painted } = mockAudio(t)
  const strums = strumBar('syncopation')
  strums[7] = 'rest'
  const piece = { ...song('D Am | E G F', 'strum', 120), strums }
  playSong(piece, false, index => painted.push(index), () => painted.push('end'), assert.fail)
  await advance(4200)
  assert.deepEqual(painted, [0, 1, 2, 3, 4, 'end'])
  const count = starts.length
  const before = stops.length
  assert.ok(count > 40)
  globalThis.OfflineAudioContext = class {
    destination = { context: audioContext() }
    createGain() { return audioContext().createGain() }
    async startRendering() { return { getChannelData: () => new Float32Array(48000 * 4) } }
  }
  await renderWav(piece)
  assert.equal(starts.length, count * 2)
  for (let i = 0; i < count; i++) {
    assert.equal(starts[count + i][0], starts[i][0])
    assert.ok(Math.abs(starts[count + i][1] + .035 - starts[i][1]) < 1e-9)
    assert.ok(Math.abs(stops[before + i] + .035 - stops[i]) < 1e-9)
  }
})

test('edits repair the look-ahead queue and a ringing stroke without retriggering it', async t => {
  const { starts, stops, advance } = mockAudio(t)
  const strums = strumBar('empty')
  strums[0] = 'down'
  let refresh
  const slots = []
  const cancel = playSong({ ...song('D'), strums, drums: newPattern(1) }, true, () => {},
    assert.fail, assert.fail, undefined, undefined, step => slots.push(step), {
      guitar: () => true, drums: () => true, ready(fn) { refresh = fn },
    })
  await advance(100)
  assert.equal(starts.length, 4)
  strums[1] = 'rest'
  refresh()
  assert.deepEqual(stops.slice(-4), Array(4).fill(.16))
  strums[1] = 'up'
  refresh()
  assert.equal(starts.length, 8)
  assert.deepEqual(starts[4], ['s1-f2', .16])
  const before = stops.length
  strums[1] = 'air'
  refresh()
  const changes = stops.slice(before)
  assert.equal(changes.filter(time => time === undefined).length, 4) // cancel future upstroke
  assert.equal(changes.filter(time => time === 2.035).length, 4) // sustain current downstroke
  await advance(300)
  assert.equal(starts.length, 8)
  assert.deepEqual(slots, [0, 1, 2])
  strums[0] = 'air'
  strums[4] = 'rest'
  refresh()
  assert.deepEqual(stops.slice(-4), Array(4).fill(.535))
  cancel()
  refresh()
  await advance(3000)
  assert.deepEqual(slots, [0, 1, 2])
  assert.equal(starts.length, 8)
})
