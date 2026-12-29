import { test } from 'node:test'
import assert from 'node:assert/strict'
import { audioContext } from '../src/lib/audio/samples.ts'
import { startDrumLoop } from '../src/lib/audio/drum-loop.ts'
import { drumBuffer } from '../src/lib/audio/drums.ts'
import { captureHit, drumHits, newPattern, percussion } from '../src/lib/music/drums.ts'

test('quantize within a take, merge only unisons and wrap a slightly early downbeat', () => {
  for (const bpm of [40, 83, 120, 180]) {
    for (const bars of [1, 2, 4]) {
      const pattern = newPattern(bars)
      const unit = 15 / bpm
      assert.equal(pattern.length, 16 * bars)
      assert.equal(captureHit(pattern, 'crashR', -0.001, bpm), undefined)
      assert.equal(captureHit(pattern, 'kick', 0.14 * unit, bpm), 0)
      assert.equal(captureHit(pattern, 'hat', 0.18 * unit, bpm), 0)
      assert.equal(captureHit(pattern, 'kick', 0.43 * unit, bpm), 0)
      assert.equal(captureHit(pattern, 'snare', 3.51 * unit, bpm), 4)
      assert.equal(captureHit(pattern, 'tom2', (16 * bars - 0.49) * unit, bpm), 0)
      assert.equal(captureHit(pattern, 'crashR', 240 * bars / bpm, bpm), undefined)
      assert.deepEqual(pattern[0], ['kick', 'hat', 'tom2'])
      assert.deepEqual(pattern[4], ['snare'])
      assert.equal([...drumHits(pattern, bars)].length, 4)
    }
  }
})

test('a two-bar take wraps and truncates at the chart ending', () => {
  const pattern = newPattern(2)
  pattern[0].push('kick')
  pattern[31].push('hat')
  assert.deepEqual([...drumHits(pattern, 3)], [
    { step: 0, drum: 'kick' }, { step: 31, drum: 'hat' }, { step: 32, drum: 'kick' },
  ])
})

function createBuffer(channels, frames, sampleRate) {
  assert.equal(channels, 1)
  const samples = new Float32Array(frames)
  return { duration: frames / sampleRate, getChannelData: () => samples }
}

test('seven distinct, cached one-shots leave headroom for simultaneous hits', () => {
  const instruments = Object.keys(percussion)
  assert.equal(new Set(Object.values(percussion)).size, 7)
  const buffers = instruments.map(id => drumBuffer({ createBuffer }, id))
  const mix = new Float32Array(64000)
  for (const [i, buffer] of buffers.entries()) {
    assert.equal(drumBuffer({}, instruments[i]), buffer)
    const data = buffer.getChannelData(0)
    assert.equal(Math.abs(data.at(-1)), 0)
    assert.ok(data.every(Number.isFinite) && data.some(x => Math.abs(x) > 0.1))
    data.forEach((value, index) => { mix[index] += value })
  }
  assert.equal(new Set(buffers.map(b => b.getChannelData(0)[25])).size, 7)
  assert.ok(mix.every(x => Math.abs(x) < 1))
})

function clock(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 0 })
  globalThis.window = globalThis
  globalThis.document = { hidden: false, hasFocus: () => false, baseURI: 'https://example.org/' }
  t.mock.method(globalThis, 'fetch', async () => ({ ok: false }))
  t.after(() => {
    delete globalThis.window
    delete globalThis.document
    delete globalThis.AudioContext
  })
  // Unavailable metronome file exercises the local count-in fallback.
  const node = { connect: next => next, disconnect() {}, stop() {} }
  const events = [], phases = [], commits = [], results = []
  globalThis.AudioContext = class {
    state = 'running'
    get currentTime() { return Date.now() / 1000 }
    createBuffer = createBuffer
    createGain() { return { ...node, context: this, gain: { setTargetAtTime() {} } } }
  }
  audioContext().createBufferSource = () => ({
    ...node, start(at) { events.push([this.buffer, at]) },
  })
  const launch = (pattern, record = true, click = false, bpm = 120) => startDrumLoop(pattern, record, bpm, {
    click: () => click, paint: (phase, step) => phases.push([phase, step]),
    commit: () => commits.push(pattern), finish: message => results.push(message),
  })
  async function advance(ms) {
    await new Promise(resolve => setImmediate(resolve))
    for (let i = 0; i < ms; i += 10) t.mock.timers.tick(10)
  }
  return { events, phases, commits, results, launch, advance }
}

test('four clicks even when muted, auto-play on the downbeat and no drift or callbacks after stop', async t => {
  const { events, phases, commits, results, launch, advance } = clock(t)
  const pattern = newPattern(1)
  const session = launch(pattern)
  await advance(1900)
  assert.equal(session.capture('crashR'), undefined)
  assert.deepEqual(events.map(([, time]) => Math.round(time * 1000)), [45, 545, 1045, 1545])
  await advance(160)
  assert.equal(session.capture('kick'), 0)
  assert.equal(session.capture('hat'), 0)
  await advance(460)
  assert.equal(session.capture('snare'), 4)
  await advance(18000)
  assert.deepEqual(commits, [pattern])
  assert.equal(session.capture('tom2'), undefined)
  assert.deepEqual(phases.slice(0, 33), [
    ...Array.from({ length: 16 }, (_, i) => ['count', i]),
    ...Array.from({ length: 16 }, (_, i) => ['record', i]), ['loop', 0],
  ])
  const hits = events.slice(4)
  for (let i = 0; i < 9; i++) {
    const start = 4.045 + i * 2
    const expected = [start, start, start + 0.5]
    assert.equal(hits.slice(3 * i, 3 * i + 3).length, 3)
    expected.forEach((time, k) => assert.ok(Math.abs(hits[3 * i + k][1] - time) < 1e-8))
  }
  session.stop()
  session.stop()
  const count = phases.length
  await advance(3000)
  assert.deepEqual(results, [''])
  assert.equal(events.length, 4 + hits.length)
  assert.equal(phases.length, count)
})

test('cancel, empty take and leaving preserve the last loop, deliberate stop retains a partial take', async t => {
  const { events, commits, results, launch, advance } = clock(t)
  const count = launch(newPattern(1))
  count.stop(true)
  await advance(200)
  assert.equal(events.length, 0)
  launch(newPattern(1))
  await advance(4200)
  assert.match(results.at(-1), /No se grabaron/)
  assert.equal(events.length, 4)
  assert.equal(commits.length, 0)
  const pattern = newPattern(4)
  const partial = launch(pattern, true, true, 180)
  await advance(1450)
  partial.capture('tom1')
  partial.stop(true)
  assert.deepEqual(commits, [pattern])
  const draft = launch(newPattern(2))
  await advance(2100)
  draft.capture('kick')
  document.hidden = true
  await advance(200)
  assert.deepEqual(commits, [pattern])
  assert.equal(results.length, 4)
})

test('a last-moment hit joins the first pass even after the other downbeat hits are scheduled', async t => {
  const { events, launch, advance } = clock(t)
  const session = launch(newPattern(1))
  await advance(2050)
  session.capture('kick')
  await advance(1970)
  assert.equal(events.length, 5)
  assert.equal(session.capture('hat'), 0)
  session.capture('kick')
  await advance(100)
  assert.equal(events.length, 6)
  assert.equal(events[4][1], events[5][1])
  session.stop()
})

test('four count-in beats at every tempo, one click per quarter thereafter, no pre-roll for Play', async t => {
  const { events, phases, launch, advance } = clock(t)
  for (const bpm of [40, 77, 180]) {
    const pattern = newPattern(4)
    const step = 60 / bpm
    const session = launch(pattern, true, true, bpm)
    await advance(Math.round(step * 4000) + 80)
    assert.equal(events.length, 5)
    assert.equal(phases.at(-1)[0], 'record')
    for (let i = 1; i < 5; i++) assert.ok(Math.abs(events[i][1] - events[0][1] - i * step) < 1e-7)
    session.capture('kick')
    await advance(Math.round(step * 16000))
    assert.equal(phases.at(-1)[0], 'loop')
    assert.equal(events.length, 22)
    session.stop()
    events.length = 0
    const playback = launch(pattern, false, false, bpm)
    await advance(90)
    assert.equal(phases.at(-1)[0], 'loop')
    assert.equal(events.length, 1)
    assert.equal(events[0][0], drumBuffer({}, 'kick'))
    playback.stop()
    events.length = 0
  }
})
