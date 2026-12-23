import assert from 'node:assert/strict'
import { test } from 'node:test'
import { readFileSync } from 'node:fs'
import { openFrequency, openString, strings } from '../src/lib/music/strings.ts'
import { TuningLoop } from '../src/lib/audio/tuning-loop.ts'

test('the tuner uses all six open strings in standard tuning, A4 = 440 Hz', () => {
  assert.deepEqual(strings.map(n => {
    const note = openString(n)
    assert.equal(note.number, n)
    assert.equal(note.fret, 0)
    assert.equal(note.finger, null)
    assert.equal(note.sample, `s${n}-f0`)
    for (const format of ['ogg', 'm4a']) {
      const file = new URL(`../public/assets/audio/nylon/${note.sample}.${format}`, import.meta.url)
      assert.ok(readFileSync(file).length > 10000)
    }
    return [note.pitch + note.octave, Number(openFrequency(n).toFixed(2))]
  }), [['E2', 82.41], ['A2', 110], ['D3', 146.83], ['G3', 196], ['B3', 246.94], ['E4', 329.63]])
})

function session(t) {
  t.mock.timers.enable({ apis: ['setTimeout', 'Date'], now: 0 })
  const notes = []
  const loop = new TuningLoop(number => notes.push([Date.now(), number]), Date.now)
  return { loop, notes, tick: ms => t.mock.timers.tick(ms) }
}

test('opening is silent and each tap plays once by default', t => {
  const { loop, notes, tick } = session(t)
  assert.equal(loop.repeating, false)
  assert.equal(loop.string, undefined)
  assert.deepEqual(notes, [])
  loop.select(6)
  loop.struck(6)
  tick(4500)
  assert.deepEqual(notes, [[0, 6]])
  loop.select(6)
  assert.deepEqual(notes.at(-1), [4500, 6])
})

test('enabling repeat mid-note keeps the two-second interval from the first attack', t => {
  const { loop, notes, tick } = session(t)
  loop.select(6)
  loop.struck(6)
  tick(600)
  loop.toggle()
  tick(1399)
  assert.equal(notes.length, 1)
  tick(1)
  loop.struck(6)
  tick(2000)
  assert.deepEqual(notes, [[0, 6], [2000, 6], [4000, 6]])
})

test('arming before selection and waiting for a slow recording never starts extra voices', t => {
  const { loop, notes, tick } = session(t)
  loop.toggle()
  tick(4000)
  assert.deepEqual(notes, [])
  loop.select(3)
  tick(3500)
  assert.deepEqual(notes, [[4000, 3]])
  loop.struck(3)
  tick(2000)
  assert.deepEqual(notes.at(-1), [9500, 3])
})

test('changing string replaces the loop and ignores a late attack from the old string', t => {
  const { loop, notes, tick } = session(t)
  loop.toggle()
  loop.select(6)
  loop.struck(6)
  tick(1000)
  loop.select(1)
  loop.struck(1)
  tick(400)
  loop.struck(6)
  tick(600)
  assert.equal(notes.length, 2)
  tick(1000)
  assert.deepEqual(notes, [[0, 6], [1000, 1], [3000, 1]])
})

test('turning repeat off cancels pending attacks and can restart after the note faded', t => {
  const { loop, notes, tick } = session(t)
  loop.select(5)
  loop.struck(5)
  loop.toggle()
  tick(1999)
  loop.toggle()
  tick(3000)
  assert.equal(notes.length, 1)
  loop.toggle()
  assert.deepEqual(notes.at(-1), [4999, 5])
})

test('stopping forgets the reference, cancels the timer and prevents a late restart', t => {
  const { loop, notes, tick } = session(t)
  loop.toggle()
  loop.select(2)
  loop.struck(2)
  tick(1800)
  loop.reset()
  loop.struck(2)
  tick(6000)
  assert.equal(loop.repeating, false)
  assert.equal(loop.string, undefined)
  assert.deepEqual(notes, [[0, 2]])
})
