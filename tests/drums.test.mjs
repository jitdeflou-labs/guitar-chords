import { test } from 'node:test'
import { registerHooks } from 'node:module'
import assert from 'node:assert/strict'
import { bindComposer } from '../src/components/composer.ts'
import { audioContext } from '../src/lib/audio/samples.ts'
import { startDrumLoop } from '../src/lib/audio/drum-loop.ts'
import { drumBuffer } from '../src/lib/audio/drums.ts'
import { captureHit, drumHits, newPattern, percussion, setHit } from '../src/lib/music/drums.ts'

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
  const events = [], phases = [], passes = [], commits = [], results = []
  globalThis.AudioContext = class {
    state = 'running'
    get currentTime() { return Date.now() / 1000 }
    createBuffer = createBuffer
    createGain() { return { ...node, context: this, gain: { setTargetAtTime() {} } } }
  }
  audioContext().createBufferSource = () => ({
    ...node, start(at) { events.push([this.buffer, at]) },
  })
  const launch = (pattern, mode = 'take', click = false, bpm = 120) => startDrumLoop(pattern, mode, bpm, {
    click: () => click,
    paint(phase, step, pass) {
      phases.push([phase, step])
      if (step === 0 && phase === 'record') passes.push(pass)
    },
    commit: () => commits.push(pattern), finish: message => results.push(message),
  })
  async function advance(ms) {
    await new Promise(resolve => setImmediate(resolve))
    for (let i = 0; i < ms; i += 10) t.mock.timers.tick(10)
  }
  return { events, phases, passes, commits, results, launch, advance }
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

for (const [state, ms] of [['scheduled', 480], ['playing', 560]]) {
  test(`stopping a ${state} count-in click releases it even without ended`, async t => {
    const { events, launch, advance, results } = clock(t)
    const context = audioContext()
    const sources = t.mock.method(context, 'createBufferSource')
    const gains = t.mock.method(context, 'createGain')
    const session = launch(newPattern(2))
    await advance(150)
    const first = sources.mock.calls[0].result
    const stopFirst = t.mock.method(first, 'stop')
    first.onended()
    await advance(ms - 150)
    assert.equal(events.length, 2)
    assert.equal(events[1][1] > context.currentTime, state === 'scheduled')
    const click = sources.mock.calls[1].result
    const bus = gains.mock.calls[0].result
    const level = gains.mock.calls[2].result
    const fade = t.mock.method(bus.gain, 'setTargetAtTime')
    const stop = t.mock.method(click, 'stop')
    const releases = [click, level, bus].map(node => t.mock.method(node, 'disconnect'))
    const lateEnd = click.onended
    session.stop()
    session.stop()
    assert.deepEqual(fade.mock.calls.map(c => c.arguments), [[0, ms / 1000, 0.003]])
    assert.equal(stopFirst.mock.callCount(), 0)
    assert.deepEqual(stop.mock.calls.map(c => c.arguments), [[ms / 1000 + 0.018]])
    await advance(20)
    assert.deepEqual(releases.map(f => f.mock.callCount()), [0, 0, 0])
    await advance(30)
    assert.equal(click.onended, null)
    assert.deepEqual(releases.map(f => f.mock.callCount()), [1, 1, 1])
    lateEnd()
    await advance(1000)
    assert.deepEqual(releases.map(f => f.mock.callCount()), [1, 1, 1])
    assert.equal(events.length, 2)
    assert.deepEqual(results, [''])
  })
}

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
  const partial = launch(pattern, 'take', true, 180)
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
    const session = launch(pattern, 'take', true, bpm)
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
    const playback = launch(pattern, 'loop', false, bpm)
    await advance(90)
    assert.equal(phases.at(-1)[0], 'loop')
    assert.equal(events.length, 1)
    assert.equal(events[0][0], drumBuffer({}, 'kick'))
    playback.stop()
    events.length = 0
  }
})

// Exercise the actual editor callbacks, including the focus generated by
// Clear. Use the same audio clock as the scheduler tests above.
function editorFixture(t) {
  const { events, advance } = clock(t)
  audioContext().destination = { context: audioContext() }
  const node = () => Object.assign(new EventTarget(), {
    children: [], dataset: {}, value: '', classList: { add() {}, remove() {}, toggle() {}, contains() {} },
    append(...children) { this.children.push(...children) },
    replaceChildren() { this.children = [] },
    attributes: {},
    setAttribute(name, value) { this.attributes[name] = value },
    removeAttribute(name) { delete this.attributes[name] },
    setSelectionRange() {}, querySelector() { return null },
    focus() { this.onfocus() },
    querySelectorAll: () => [], style: { setProperty() {} }, canPlayType: () => '',
    showModal() { this.open = true },
    close() { this.open = false; this.dispatchEvent(new Event('close')) },
  })
  const elements = new Map()
  function get(selector) {
    if (!elements.has(selector)) elements.set(selector, node())
    return elements.get(selector)
  }
  const sheet = get('#measures')
  const fields = () => sheet.children.map(line => line.querySelector('textarea'))
  sheet.querySelectorAll = fields
  get('#system-template').content = {
    firstElementChild: {
      cloneNode() {
        const line = node(), field = node(), staff = node()
        line.querySelector = selector => selector === 'textarea' ? field : staff
        field.parentElement = line
        return line
      },
    },
  }
  get('#clear-score').querySelector = () => get('#clear-score span')
  Object.assign(get('#song-bpm'), { valueAsNumber: 120, disabled: false, validity: { valid: true } })
  const buttons = { '[data-drum]': Object.keys(percussion), '.take-settings [data-bars]': [1, 2, 4],
    '#formats button': ['wav', 'pdf', 'mid'] }
  Object.assign(document, {
    createElement: node, querySelector: get,
    querySelectorAll(selector) {
      return (buttons[selector] ?? []).map(id => {
        const button = get(id)
        button.dataset[selector === '#formats button' ? 'format' : typeof id === 'number' ? 'bars' : 'drum'] = String(id)
        return button
      })
    },
  })
  function tap(id) {
    const button = get(id)
    assert.ok(!button.disabled, String(id))
    button.onclick({ detail: 0 })
  }
  const phase = () => get('.drums').dataset.phase
  async function record(bars, hit) {
    tap(bars)
    tap('#record-loop')
    await advance(2070)
    assert.equal(phase(), 'record')
    if (hit) tap(hit)
  }
  async function checkLoop(expected) {
    assert.equal(phase(), undefined)
    assert.equal(get('#song-bpm').disabled, false)
    assert.equal(get('#record-loop').disabled, false)
    assert.equal(get('#stop-drums').disabled, true)
    assert.equal(get('#play-drums').disabled, !expected.length)
    const end = events.length
    await advance(8500)
    assert.equal(events.length, end)
    if (!expected.length) return
    tap('#play-drums')
    await advance(800)
    assert.equal(events.length - end, expected.length)
    expected.forEach((id, i) => assert.equal(events[end + i][0], drumBuffer({}, id)))
    tap('#stop-drums')
  }
  function cell(drum, step) {
    return get('#step-grid').children.flatMap(half => half.children)
      .find(node => node.dataset.track === drum && node.dataset.step === String(step))
  }
  return { get, tap, fields, phase, record, advance, checkLoop, cell }
}

function editor(t, layered = false) {
  const fixture = editorFixture(t)
  bindComposer()
  fixture.tap('#song-click')
  if (!layered) fixture.tap('#single-take')
  return fixture
}

for (const bars of [1, 2, 4]) {
  for (const prior of [false, true]) {
    const description = `${bars} ${bars === 1 ? 'bar' : 'bars'}, ${prior ? 'with' : 'without'} previous take`
    for (const actions of [['#arp-mode', '#strum-mode'], ['#clear-score', '#clear-score']]) {
      test(`${actions[0]} keeps the take running (${description})`, async t => {
        const { tap, phase, fields, record, advance, checkLoop } = editor(t)
        if (prior) { await record(1, 'snare'); tap('#stop-drums') }
        await record(bars, 'kick')
        for (const action of actions) {
          tap(action)
          assert.equal(phase(), 'record', action)
        }
        assert.deepEqual(fields().map(field => field.value), ['Am | F | C | G |', 'Am | F | Dm E7 | Am |'])
        await advance(500)
        tap('hat')
        await advance(bars * 2000 - 500)
        assert.equal(phase(), 'loop')
        tap('#stop-drums')
        await checkLoop(['kick', 'hat'])
      })
    }

    test(`editing commits partial takes and preserves the previous loop on empty takes (${description})`, async t => {
      const { tap, fields, record, advance, checkLoop } = editor(t)
      if (prior) { await record(1, 'snare'); tap('#stop-drums') }
      tap(bars)
      tap('#record-loop')
      await advance(100)
      fields()[0].focus()
      await checkLoop(prior ? ['snare'] : [])
      await record(bars)
      fields()[0].focus()
      await checkLoop(prior ? ['snare'] : [])
      await record(bars, 'kick')
      fields()[0].focus()
      await checkLoop(['kick'])
    })
  }
}

test('typing after Clear finishes the take with all hits on either side of Clear', async t => {
  const { record, tap, fields, advance, checkLoop } = editor(t)
  await record(2, 'kick')
  tap('#clear-score')
  const [field] = fields()
  assert.equal(field.value, '')
  await advance(500)
  tap('hat')
  field.value = 'C |'
  field.oninput()
  await checkLoop(['kick', 'hat'])
})

// Boot the real entry point so each click exercises its production listener.
// The tab module also caches DOM references at import time. Give each
// fresh document its own bindings, just like a real page load.
async function app(t) {
  const fixture = editorFixture(t)
  const { get, tap } = fixture
  globalThis.window = Object.assign(new EventTarget(), { setTimeout, clearTimeout })
  globalThis.document = Object.assign(new EventTarget(), document)
  globalThis.location = { hash: '#crear' }
  globalThis.ResizeObserver = class { observe() {} }
  t.after(() => {
    delete globalThis.location
    delete globalThis.ResizeObserver
  })
  get('#arpeggio').querySelector = () => get('#arpeggio span')
  const hooks = registerHooks({
    resolve(specifier, context, nextResolve) {
      if (specifier.endsWith('/tab.ts')) return nextResolve(`${specifier}?test=${encodeURIComponent(t.name)}`, context)
      if (specifier.endsWith('.css') || specifier.endsWith('?raw')) {
        return nextResolve('data:text/javascript,export default ""', context)
      }
      return nextResolve(specifier, context)
    },
  })
  try {
    await import(`../src/main.ts?test=${encodeURIComponent(t.name)}`)
  } finally {
    hooks.deregister()
  }
  tap('#song-click')
  tap('#single-take')
  return fixture
}

for (const tool of ['guide', 'tuner']) {
  for (const bars of [1, 2, 4]) {
    for (const prior of [false, true]) {
      test(`${tool} preserves drum takes of length ${bars} with prior loop = ${prior}`, async t => {
        const { get, tap, advance, record, phase, checkLoop } = await app(t)
        async function openAndClose(expected) {
          get('#open-' + tool).dispatchEvent(new Event('click'))
          const dialog = get('#' + tool)
          assert.ok(dialog.open)
          assert.equal(phase(), undefined)
          dialog.close()
          await checkLoop(expected)
        }
        if (prior) { await record(1, 'snare'); tap('#stop-drums') }
        tap(bars)
        tap('#record-loop')
        await advance(100)
        assert.equal(phase(), 'count')
        await openAndClose(prior ? ['snare'] : [])
        await record(bars)
        await openAndClose(prior ? ['snare'] : [])
        await record(bars, 'kick')
        await advance(500)
        tap('hat')
        await openAndClose(['kick', 'hat'])
      })
    }
  }
}

for (const bars of [1, 2, 4]) {
  test(`overdub adds layers every ${bars} bar(s) after a single count-in`, async t => {
    const { events, phases, passes, commits, results, launch, advance } = clock(t)
    const pattern = newPattern(bars)
    const session = launch(pattern, 'overdub')
    const period = bars * 2000
    await advance(1750)
    assert.equal(session.capture('tom2'), undefined)
    await advance(310 + period) // leave the first pass completely silent
    assert.equal(events.length, 4)
    assert.equal(session.capture('kick'), 0)
    await advance(period + 500)
    assert.equal(session.capture('snare'), 4)
    assert.equal(session.capture('hat'), 4)
    assert.equal(session.capture('snare'), 4)
    await advance(period - 640)
    assert.equal(session.capture('crashL'), bars * 16 - 1)
    await advance(700)
    assert.deepEqual(passes, [1, 2, 3, 4])
    assert.equal(phases.filter(([phase]) => phase === 'count').length, 16)
    assert.equal(phases.some(([phase]) => phase === 'loop'), false)
    assert.deepEqual(commits, [])
    assert.deepEqual(events.slice(4).map(([, time]) => Math.round(time * 1000) - 2045),
      [2 * period, 3 * period, 3 * period + 500, 3 * period + 500])
    for (const [i, id] of ['kick', 'kick', 'snare', 'hat'].entries()) {
      assert.equal(events[i + 4][0], drumBuffer({}, id))
    }
    session.stop(true)
    session.stop(true)
    assert.deepEqual(commits, [pattern])
    assert.equal(session.capture('tom1'), undefined)
    assert.deepEqual([...drumHits(pattern, bars)].map(hit => hit.drum), ['kick', 'snare', 'hat', 'crashL'])
    await advance(period * 2)
    assert.equal(events.length, 8)
    assert.deepEqual(results, [''])
  })
}

test('live monitoring does not echo a forward-rounded hit, including across the loop boundary', async t => {
  const { events, launch, advance } = clock(t)
  const pattern = newPattern(1)
  const session = launch(pattern, 'overdub', false, 40)
  await advance(6280) // 140 ms before step 2, outside look-ahead
  assert.equal(session.capture('hat'), 1)
  await advance(5600) // 165 ms before the downbeat
  assert.equal(session.capture('kick'), 0)
  await advance(650)
  assert.deepEqual(events.slice(4).map(([, when]) => Math.round(when * 1000)), [12420])
  await advance(5600)
  assert.deepEqual(events.slice(4).map(([, when]) => Math.round(when * 1000)), [12420, 18045])
  session.stop(true)
})

test('live edits cancel only the requested queued voice and add a new hit on time', async t => {
  const { events, launch, advance } = clock(t)
  const pattern = newPattern(1)
  pattern[4].push('kick', 'hat')
  const nodes = t.mock.method(audioContext(), 'createBufferSource')
  const loop = launch(pattern, 'loop')
  await advance(490)
  const kick = nodes.mock.calls[0].result
  const stop = t.mock.method(kick, 'stop')
  const disconnect = t.mock.method(kick, 'disconnect')
  const keep = t.mock.method(nodes.mock.calls[1].result, 'stop')
  for (const [id, on] of [['kick', false], ['snare', true], ['snare', true]]) {
    setHit(pattern, id, 4, on)
    loop.update(4, id, on)
  }
  assert.equal(stop.mock.callCount(), 1)
  assert.equal(disconnect.mock.callCount(), 1)
  assert.equal(keep.mock.callCount(), 0)
  assert.equal(kick.onended, null)
  assert.deepEqual(events.map(([, when]) => Math.round(when * 1000)), [545, 545, 545])
  await advance(2100)
  assert.equal(events.length, 5)
  assert.equal(events[3][0], drumBuffer({}, 'hat'))
  assert.equal(events[4][0], drumBuffer({}, 'snare'))
  loop.stop()
})

test('overdub plays a previous pattern on the first pass and preserves silent passes', async t => {
  const { events, passes, launch, advance } = clock(t)
  const pattern = newPattern(2)
  pattern[0].push('kick')
  pattern[31].push('tom1')
  const loop = launch(pattern, 'overdub')
  await advance(10100)
  assert.deepEqual(passes, [1, 2, 3])
  assert.deepEqual(events.slice(4).map(([, when]) => Math.round(when * 1000)), [2045, 5920, 6045, 9920, 10045])
  loop.stop(true)
})

test('compose from silence, keep the hidden bars, erase and restore all four', async t => {
  const { get, tap, cell, checkLoop } = editor(t, true)
  const pressed = node => node.attributes['aria-pressed']
  assert.equal(pressed(get('#overdub')), 'true')
  assert.equal(get('#play-drums').disabled, true)
  tap(4)
  const pages = get('#step-pages').children
  cell('kick', 1).onclick()
  cell('snare', 1).onclick()
  cell('kick', 1).onclick()
  assert.equal(pressed(cell('kick', 1)), 'false')
  assert.equal(pressed(cell('snare', 1)), 'true')
  assert.equal(get('#drum-mix').attributes['aria-checked'], 'true')
  pages[3].onclick()
  assert.equal(pressed(cell('snare', 1)), 'false')
  cell('crashR', 16).onclick()
  tap(1)
  assert.equal(get('#step-bars').hidden, true)
  assert.equal(pressed(cell('snare', 1)), 'true')
  tap(4)
  pages[3].onclick()
  assert.equal(pressed(cell('crashR', 16)), 'true')
  tap('#erase-loop')
  assert.equal(pressed(cell('crashR', 16)), 'false')
  await checkLoop([])
  tap('#erase-loop')
  assert.equal(pressed(cell('crashR', 16)), 'true')
  await checkLoop(['snare'])
})

test('grid and pads update the same rhythm during overdub, stop, resume and playback', async t => {
  const { get, tap, phase, record, cell, advance, checkLoop } = editor(t, true)
  await record(1, 'kick')
  await advance(2500)
  tap('snare')
  assert.equal(phase(), 'record')
  assert.match(get('#drum-status').textContent, /Vuelta 2/)
  assert.equal(get('#record-loop').attributes['aria-pressed'], 'true')
  assert.equal(cell('kick', 1).attributes['aria-pressed'], 'true')
  assert.equal(cell('snare', 5).attributes['aria-pressed'], 'true')
  cell('hat', 5).onclick()
  tap('#step-play')
  await checkLoop(['kick', 'snare', 'hat'])
  await record(1, 'tom1')
  tap('#stop-drums')
  tap('#step-play')
  await advance(100)
  cell('snare', 5).onclick()
  assert.equal(phase(), 'loop')
  tap('#stop-drums')
  await checkLoop(['kick', 'tom1', 'hat'])
  tap('#single-take')
  await record(1)
  await advance(2100)
  await checkLoop(['kick', 'tom1', 'hat'])
})

test('ten passes keep the metronome and both ends of a two-bar overdub on the audio clock', async t => {
  const { events, launch, advance, passes } = clock(t)
  for (const bpm of [40, 83, 180]) {
    const pattern = newPattern(2)
    pattern[0].push('kick')
    pattern[31].push('hat')
    const beat = 60 / bpm
    const start = audioContext().currentTime + 0.045
    const loop = launch(pattern, 'overdub', true, bpm)
    await advance(Math.ceil(1000 * (84 * beat + 0.085)))
    const hits = events.filter(([buffer]) => buffer.duration !== 0.05)
    const clicks = events.filter(([buffer]) => buffer.duration === 0.05)
    assert.deepEqual(passes, Array.from({ length: 11 }, (_, index) => index + 1))
    assert.equal(clicks.length, 85)
    assert.equal(hits.length, 21)
    for (const [i, [, time]] of clicks.entries()) assert.ok(Math.abs(time - start - i * beat) < 1e-8)
    for (const [i, [, time]] of hits.entries()) {
      const quarter = 4 + Math.floor(i / 2) * 8 + (i % 2 ? 7.75 : 0)
      assert.ok(Math.abs(time - start - quarter * beat) < 1e-8)
    }
    loop.stop(true)
    events.length = passes.length = 0
  }
})

test('overdub keeps the latest layer when the page is hidden, with no restart on return', async t => {
  const { get, tap, record, advance, checkLoop, cell } = await app(t)
  tap('#overdub')
  cell('kick', 1).onclick()
  await record(2)
  await advance(4500)
  tap('snare')
  document.hidden = true
  document.dispatchEvent(new Event('visibilitychange'))
  document.hidden = false
  document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(get('#record-loop').attributes['aria-pressed'], 'false')
  await checkLoop(['kick', 'snare'])
})

test('an empty single pass leaves the original notes and the next edit clears its warning', async t => {
  const { get, cell, record, advance, checkLoop } = editor(t)
  cell('snare', 1).onclick()
  await record(1)
  await advance(2200)
  assert.match(get('#drum-status').textContent, /No se grabaron/)
  cell('kick', 5).onclick()
  assert.doesNotMatch(get('#drum-status').textContent, /No se grabaron/)
  await checkLoop(['snare', 'kick'])
})

test('the lab shares bar selection, retains hidden gestures and never hides intermediate hits', t => {
  const { get, tap, cell } = editor(t, true)
  const pressed = node => node.attributes['aria-pressed']
  const stroke = step => cell('guitar', step).dataset.stroke
  const pages = get('#step-pages').children
  tap(4)
  pages[3].onclick()
  cell('hat', 16).onclick()
  tap('#pattern-mode')
  assert.equal(pressed(get('#sixteenths')), 'true')
  assert.equal(get('#eighths').disabled, true)
  cell('guitar', 2).onclick()
  cell('hat', 16).onclick()
  assert.equal(stroke(2), 'up')
  assert.equal(get('#eighths').disabled, true)
  tap(1)
  assert.equal(get('#eighths').disabled, false)
  tap('#eighths')
  tap(4)
  assert.equal(get('#eighths').disabled, true)
  pages[3].onclick()
  assert.equal(stroke(2), 'up')
  const preset = get('#strum-preset')
  preset.value = 'empty'
  preset.onchange()
  assert.equal(get('#eighths').disabled, false)
  tap('#eighths')
  assert.equal(stroke(1), 'air')
  cell('guitar', 1).onclick()
  cell('kick', 1).onclick()
  tap('#erase-loop')
  assert.equal(stroke(1), 'down')
  tap('#erase-loop')
  assert.equal(pressed(cell('kick', 1)), 'true')
  pages[0].onclick()
  assert.equal(preset.value, 'syncopation')
  tap('#arp-mode')
  assert.equal(get('#strum-lab').hidden, true)
  tap('#toggle-lab')
  pages[3].onclick()
  assert.equal(preset.value, 'custom')
  assert.equal(stroke(1), 'down')
  assert.equal(stroke(5), 'air')
  assert.equal(pressed(cell('kick', 1)), 'true')
})

test('eighth-note keyboard navigation skips hidden cells and preserves adjacent drum rows', t => {
  const { tap, cell } = editor(t, true)
  tap('#pattern-mode')
  let active = cell('kick', 1)
  active.focus()
  for (const [key, track, n] of [
    ['ArrowUp', 'guitar', 1], ['ArrowRight', 'guitar', 3], ['End', 'guitar', 15],
    ['ArrowLeft', 'guitar', 13], ['ArrowDown', 'kick', 13], ['Home', 'kick', 1],
  ]) {
    active.onkeydown({ key, preventDefault() {} })
    assert.equal(active.tabIndex, -1)
    active = cell(track, n)
    assert.equal(active.tabIndex, 0)
  }
  tap('#sixteenths')
  active.onkeydown({ key: 'End', preventDefault() {} })
  assert.equal(cell('kick', 16).tabIndex, 0)
  tap('#eighths')
  assert.equal(cell('kick', 16).tabIndex, -1)
  assert.equal(cell('guitar', 1).tabIndex, 0)
  tap('#strum-mode')
  assert.equal(cell('kick', 1).tabIndex, 0)
})

test('mute controls share the accompaniment switch and protect silent downloads without losing edits', t => {
  const { get, tap, cell } = editor(t, true)
  tap('#pattern-mode')
  tap('#guitar-mix')
  assert.ok(get('wav').disabled && get('mid').disabled)
  assert.equal(get('pdf').disabled, false)
  assert.ok(!get('#lab-play').disabled)
  cell('kick', 1).onclick()
  assert.equal(get('wav').disabled, false)
  assert.equal(get('mid').disabled, false)
  tap('#kit-mix')
  assert.equal(get('#drum-mix').attributes['aria-checked'], 'false')
  assert.ok(get('mid').disabled)
  tap('#drum-mix')
  assert.equal(get('#kit-mix').attributes['aria-pressed'], 'true')
  assert.equal(get('mid').disabled, false)
  tap('#lab-repeat')
  assert.equal(get('#loop-song').attributes['aria-pressed'], 'true')
  tap('#loop-song')
  assert.equal(get('#lab-repeat').attributes['aria-pressed'], 'false')
  tap('#clear-score')
  assert.equal(cell('guitar', 1).dataset.stroke, 'down')
  assert.equal(cell('kick', 1).attributes['aria-pressed'], 'true')
  assert.ok(get('pdf').disabled)
})

for (const bars of [1, 2, 4]) {
  test(`switching into the lab and editing guitar during a ${bars}-bar overdub preserves the take`, async t => {
    const { get, tap, cell, record, phase, checkLoop } = editor(t, true)
    await record(bars, 'snare')
    tap('#pattern-mode')
    assert.equal(get('#lab-play').disabled, true)
    cell('guitar', 1).onclick({ detail: 0 })
    assert.equal(phase(), 'record')
    tap('#arp-mode')
    assert.equal(phase(), 'record')
    tap('#stop-drums')
    tap('#pattern-mode')
    assert.equal(cell('guitar', 1).dataset.stroke, 'up')
    await checkLoop(['snare'])
  })
}

test('a short chart ignores unplayed bars when protecting exports and shares one metronome', t => {
  const { get, tap, cell, fields } = editor(t, true)
  tap('#clear-score')
  fields()[0].value = 'D |'
  fields()[0].oninput()
  tap(2)
  tap('#arp-mode')
  tap('#toggle-lab')
  assert.equal(get('#lab-click').attributes['aria-pressed'], 'false')
  tap('#lab-click')
  assert.equal(get('#song-click').attributes['aria-pressed'], 'true')
  get('#strum-preset').value = 'empty'
  get('#strum-preset').onchange()
  get('#step-pages').children[1].onclick()
  cell('kick', 1).onclick()
  assert.equal(get('wav').disabled, true)
  assert.equal(get('mid').disabled, true)
  assert.equal(get('pdf').disabled, false)
  get('#step-pages').children[0].onclick()
  cell('guitar', 1).onclick()
  assert.equal(get('wav').disabled, false)
  tap('#toggle-lab')
  assert.equal(get('#arp-mode').attributes['aria-pressed'], 'true')
})
