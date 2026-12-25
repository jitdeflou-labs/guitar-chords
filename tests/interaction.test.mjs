import assert from 'node:assert/strict'
import { readFileSync } from 'node:fs'
import { test } from 'node:test'
import { bindStrings } from '../src/components/gestures.ts'
import { positionPicker } from '../src/components/selector.ts'
import { position, setSpelling } from '../src/data/chords/catalog.ts'
import { bindPageSilence, isInBackground } from '../src/lib/audio/page.ts'
import { sounding } from '../src/lib/music/strings.ts'

test('the guide starts the D family on the first sounding string', () => {
  const html = readFileSync(new URL('../index.html', import.meta.url), 'utf8')
  const guide = html.match(/<dialog id="guide"[^>]*>([\s\S]*?)<\/dialog>/)[1]
  assert.match(guide, /D, Dm y D7[^.]*cuarta/)
  assert.doesNotMatch(guide, /× en la sexta, empieza en la quinta/)
  for (const id of ['D', 'Dm', 'D7']) {
    assert.equal(sounding(position(id))[0].number, 4)
  }
})

test('the same variant button chooses its new chord after a root change', t => {
  const children = []
  const container = { append: button => children.push(button), setAttribute() {} }
  globalThis.document = { createElement: () => ({ dataset: {}, setAttribute() {} }) }
  t.after(() => { delete globalThis.document })
  const chosen = []
  const render = positionPicker(container, id => chosen.push(id))
  render('A', ['Am'])
  const minor = children[1]
  render('D', ['D'])
  assert.equal(children.length, 3)
  assert.equal(children[1], minor)
  assert.equal(minor.dataset.position, 'Dm')
  minor.onclick()
  assert.deepEqual(chosen, ['Dm'])
  render('D', ['Dm'], true)
  assert.equal(minor.disabled, true)
  render('A', ['Dm'], true)
  assert.equal(minor.disabled, false)
  render('Gb', ['Gbm'])
  assert.match(minor.innerHTML, /G♭m/)
  t.after(() => setSpelling('flat'))
  setSpelling('sharp')
  render('Gb', ['Gbm'])
  assert.match(minor.innerHTML, /F♯m/)
  minor.onclick()
  assert.deepEqual(chosen, ['Dm', 'Gbm'])
})

test('scrolls, pinches and cancelled touches stay silent, taps and sweeps play strings', () => {
  const box = Object.assign(new EventTarget(), {
    getBoundingClientRect: () => ({ left: 0, width: 300 }),
    setPointerCapture() {},
    querySelectorAll: () => [],
  })
  const played = []
  bindStrings(box, () => {}, touches => played.push(touches.map(touch => touch.number)))
  function touch(type, x, y, pointerId = 1) {
    box.dispatchEvent(Object.assign(new Event(type), {
      pointerType: 'touch', pointerId, isPrimary: pointerId === 1, button: 0, clientX: x, clientY: y,
    }))
  }
  touch('pointerdown', 25, 5)
  touch('pointermove', 31, 13)
  touch('pointermove', 33, 40)
  touch('pointerup', 33, 55)
  touch('pointerdown', 25, 5)
  touch('pointercancel', 25, 5)
  touch('pointerup', 25, 5)
  touch('pointerdown', 75, 5)
  touch('pointerdown', 125, 5, 2)
  touch('pointermove', 25, 5)
  touch('pointerup', 175, 5, 2)
  touch('pointerup', 25, 5)
  assert.deepEqual(played, [])
  touch('pointerdown', 25, 5)
  assert.deepEqual(played, [])
  touch('pointerup', 25, 5)
  touch('pointerdown', 25, 5)
  touch('pointermove', 130, 7)
  touch('pointerup', 130, 7)
  assert.deepEqual(played, [[6], [6, 5, 4]])
})

test('leaving an already hidden tab silences playback, visible blur does not', t => {
  let focused = true
  globalThis.document = Object.assign(new EventTarget(), { hidden: false, hasFocus: () => focused })
  globalThis.window = new EventTarget()
  t.after(() => { delete globalThis.document; delete globalThis.window })
  let stops = 0
  bindPageSilence(() => { stops++ })
  window.dispatchEvent(new Event('blur'))
  assert.equal(stops, 0)
  document.hidden = true
  assert.equal(isInBackground(), false)
  focused = false
  window.dispatchEvent(new Event('blur'))
  assert.equal(isInBackground(), true)
  assert.equal(stops, 1)
  document.hidden = false
  document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(stops, 1)
  document.hidden = true
  document.dispatchEvent(new Event('visibilitychange'))
  assert.equal(stops, 2)
  document.hidden = false
  window.dispatchEvent(new Event('pagehide'))
  assert.equal(stops, 3)
})
