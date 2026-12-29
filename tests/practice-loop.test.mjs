import assert from 'node:assert/strict'
import { test } from 'node:test'
import { BeatClock } from '../src/lib/audio/practice-loop.ts'

for (const bpm of [40, 72, 180]) {
  test(`four pulses per column at ${bpm} BPM, with no drift at wraparound`, () => {
    const clock = new BeatClock(bpm, 1)
    for (let i = 0; i < 240; i++) {
      const time = 1 + i * 60 / bpm
      assert.equal(clock.take(time - 0.2, 3), undefined)
      const beat = clock.take(time - 0.05, 3)
      assert.ok(Math.abs(beat.when - time) < 1e-9)
      assert.equal(beat.column, Math.floor(i / 4) % 3)
      assert.equal(beat.pulse, i % 4)
    }
  })
}

test('tempo changes preserve the remaining fraction of the beat, even before playback starts', () => {
  const clock = new BeatClock(72, 1)
  clock.setTempo(60, 0)
  assert.equal(clock.take(1, 1).when, 1)
  clock.setTempo(120, 1.5)
  assert.equal(clock.take(1.7, 1).when, 1.75)
  assert.equal(clock.take(2.2, 1).when, 2.25)
  assert.equal(clock.take(2.7, 1).when, 2.75)
  assert.deepEqual(clock.take(3.2, 1), { when: 3.25, column: 0, pulse: 0 })
})

test('a delayed scheduler does not fire missed beats in a burst', () => {
  const clock = new BeatClock(72, 0)
  clock.take(0, 2)
  assert.ok(clock.take(10, 2).when >= 10)
  assert.equal(clock.take(10, 2), undefined)
})

async function clickFixture(t) {
  const { prepareClick } = await import(`../src/lib/audio/practice-loop.ts?case=${encodeURIComponent(t.name)}`)
  t.mock.timers.enable({ apis: ['setTimeout'] })
  const fired = [], samples = []
  globalThis.window = {
    setTimeout: (fn, ms) => setTimeout(() => { fired.push(ms); fn() }, ms),
    clearTimeout,
  }
  globalThis.document = { baseURI: 'https://example.org/' }
  t.after(() => { delete globalThis.window; delete globalThis.document })
  const request = t.mock.method(globalThis, 'fetch', async () => ({
    ok: true, arrayBuffer: async () => new ArrayBuffer(0),
  }))
  const context = { decodeAudioData: async () => 'click' }
  const load = enabled => prepareClick(context, enabled, buffer => { samples.push(buffer) }, () => { samples.push('missing') })
  return { load, request, samples, fired }
}

for (const fail of [false, true]) {
  test(`a fast click ${fail ? 'failure and retry' : 'load and cache hit'} leaves no timeout`, async t => {
    const { load, request, samples, fired } = await clickFixture(t)
    if (fail) request.mock.mockImplementationOnce(async () => ({ ok: false }))
    await load(true)
    await load(true)
    t.mock.timers.tick(6500)
    assert.deepEqual(samples, [fail ? 'missing' : 'click', 'click'])
    assert.equal(request.mock.callCount(), fail ? 2 : 1)
    assert.deepEqual(fired, [])
  })
}

test('a slow click unblocks at 650 ms, then reaches both the waiting and muted players', async t => {
  const { load, request, samples, fired } = await clickFixture(t)
  const response = Promise.withResolvers()
  request.mock.mockImplementationOnce(() => response.promise)
  assert.equal(load(false), undefined)
  let ready = false
  const waiting = load(true).then(() => { ready = true })
  t.mock.timers.tick(649)
  await new Promise(resolve => setImmediate(resolve))
  assert.equal(ready, false)
  t.mock.timers.tick(1)
  await waiting
  assert.deepEqual(samples, [])
  response.resolve({ ok: true, arrayBuffer: async () => new ArrayBuffer(0) })
  await new Promise(resolve => setImmediate(resolve))
  t.mock.timers.tick(6500)
  assert.equal(request.mock.callCount(), 1)
  assert.deepEqual(samples, ['click', 'click'])
  assert.deepEqual(fired, [650])
})

// Record when Web Audio would start each voice. No audio hardware or network.
async function session(t, clickAvailable) {
  // Each simulated page needs its own module-level click buffer, regardless of test order.
  const { PracticeLoop } = await import(`../src/lib/audio/practice-loop.ts?case=${encodeURIComponent(t.name)}`)
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 0 })
  globalThis.window = globalThis
  globalThis.document = { baseURI: 'https://example.org/guitar/', hidden: false, hasFocus: () => false }
  t.after(() => { delete globalThis.window; delete globalThis.document })
  t.mock.method(globalThis, 'fetch', async url => {
    assert.equal(url.pathname, '/guitar/assets/audio/click.wav')
    return { ok: clickAvailable, arrayBuffer: async () => new ArrayBuffer(0) }
  })
  const attacks = [], stops = [], pulses = [], finished = []
  let missing = false
  const node = {
    connect: destination => destination, disconnect() {},
    gain: { setValueAtTime() {}, linearRampToValueAtTime() {}, setTargetAtTime() {} },
  }
  const context = {
    state: 'running',
    get currentTime() { return Date.now() / 1000 },
    createGain: () => ({ ...node, gain: { ...node.gain } }),
    createBufferSource: () => ({
      ...node, playbackRate: {},
      stop(when) { stops.push({ buffer: this.buffer, when }) },
      start(when) { attacks.push({ buffer: this.buffer, when }) },
    }),
    decodeAudioData: async () => 'click',
    addEventListener() {}, removeEventListener() {},
  }
  const loop = new PracticeLoop(context, node, {
    bpm: 120, click: true,
    beat: (column, beat) => pulses.push([column, beat]),
    clickUnavailable: () => { missing = true },
    finish: failed => finished.push(failed),
  })
  const samples = { load: async note => ({ buffer: note.number, gain: 1, playbackRate: 1, offset: 0 }) }
  function advance(ms) {
    for (let i = 0; i < ms; i += 25) t.mock.timers.tick(25)
  }
  return { loop, samples, attacks, stops, pulses, finished, advance, missing: () => missing }
}

test('a load that finishes in an unfocused hidden page cannot start the loop', async t => {
  const { loop, samples, attacks, pulses, finished, advance } = await session(t, true)
  const ready = Promise.withResolvers()
  const pending = loop.start(['Am'], samples, ready.promise)
  document.hidden = true
  ready.resolve()
  await pending
  advance(2000)
  assert.deepEqual([attacks, pulses, finished], [[], [], [false]])
})

test('a hidden but focused tab can play until focus leaves, even without a visibility event', async t => {
  const { loop, samples, attacks, pulses, finished, advance } = await session(t, true)
  document.hidden = true
  document.hasFocus = () => true
  await loop.start(['Am', 'D'], samples, Promise.resolve())
  advance(200)
  document.hasFocus = () => false
  advance(3000)
  assert.deepEqual(attacks.map(attack => attack.buffer), [5, 4, 3, 2, 1, 'click'])
  assert.deepEqual(pulses, [[0, 0]])
  assert.deepEqual(finished, [false])
})

test('stopping before the first pulse cancels already scheduled notes and click', async t => {
  const { loop, samples, attacks, stops, pulses, finished, advance } = await session(t, true)
  await loop.start(['Am'], samples, Promise.resolve())
  loop.stop()
  advance(2000)
  assert.deepEqual(attacks.map(attack => attack.buffer), [5, 4, 3, 2, 1, 'click'])
  assert.deepEqual(stops.map(stop => stop.buffer), attacks.map(attack => attack.buffer))
  assert.ok(stops.every((stop, i) => stop.when <= attacks[i].when))
  assert.deepEqual([pulses, finished], [[], [false]])
})

test('a failed click leaves the guitar and visual count available', async t => {
  const { loop, samples, attacks, pulses, missing, advance } = await session(t, false)
  await loop.start(['Cm'], samples, Promise.resolve())
  advance(1600)
  assert.ok(missing())
  assert.deepEqual(attacks.map(a => a.buffer), [5, 4, 3, 2, 1])
  assert.deepEqual(pulses, [[0, 0], [0, 1], [0, 2], [0, 3]])
  loop.stop()
})

test('only the downbeat triggers a strum and stopping cancels future beats', async t => {
  const { loop, samples, attacks, pulses, finished, advance } = await session(t, true)
  await loop.start(['B', 'Bm'], samples, Promise.resolve())
  advance(4200)
  const clicks = attacks.filter(a => a.buffer === 'click')
  const strings = attacks.filter(a => a.buffer !== 'click')
  assert.equal(clicks.length, 9)
  assert.equal(strings.length, 15)
  assert.deepEqual(pulses.filter(([, beat]) => beat === 0), [[0, 0], [1, 0], [0, 0]])
  for (const [i, attack] of strings.entries()) {
    const expected = clicks[Math.floor(i / 5) * 4].when + (i % 5) * 0.007
    assert.ok(Math.abs(attack.when - expected) < 1e-9)
  }
  loop.stop()
  advance(5000)
  assert.equal(attacks.length, 24)
  assert.equal(pulses.length, 9)
  assert.deepEqual(finished, [false])
})

test('a cancelled load cannot restart playback or update the active column', async t => {
  const { loop, samples, attacks, pulses, finished, advance } = await session(t, true)
  const ready = Promise.withResolvers()
  const pending = loop.start(['Gm'], samples, ready.promise)
  loop.stop()
  ready.resolve()
  await pending
  advance(5000)
  assert.deepEqual([attacks, pulses, finished], [[], [], [false]])
})
