import assert from 'node:assert/strict'
import { createHash } from 'node:crypto'
import { readdirSync, readFileSync } from 'node:fs'
import { test } from 'node:test'
import { positions, position } from '../src/data/chords/catalog.ts'
import { sounding, stringAt } from '../src/lib/music/strings.ts'
import { prepareSample, recordedSample, Samples } from '../src/lib/audio/samples.ts'

test('43 string and fret combinations map to the nearest nylon recordings', () => {
  const shifts = {
    's6-f2': ['s6-f1', 1],
    's6-f4': ['s6-f3', 1],
    's5-f1': ['s5-f0', 1],
    's5-f4': ['s5-f3', 1],
    's5-f5': ['s5-f3', 2],
    's5-f6': ['s5-f3', 3],
    's4-f1': ['s4-f0', 1],
    's4-f4': ['s4-f3', 1],
    's4-f5': ['s4-f3', 2],
    's4-f6': ['s4-f3', 3],
    's4-f8': ['s4-f3', 5],
    's3-f3': ['s3-f2', 1],
    's3-f4': ['s3-f2', 2],
    's3-f5': ['s3-f2', 3],
    's3-f6': ['s3-f2', 4],
    's3-f8': ['s3-f2', 6],
    's2-f4': ['s2-f3', 1],
    's2-f5': ['s2-f3', 2],
    's2-f6': ['s2-f3', 3],
    's2-f7': ['s2-f3', 4],
    's2-f8': ['s2-f3', 5],
    's1-f4': ['s1-f3', 1],
    's1-f6': ['s1-f3', 3],
  }
  const notes = positions.flatMap(sounding)
  assert.equal(new Set(notes.map(note => note.sample)).size, 43)
  for (const note of notes) {
    const [key, semitones] = shifts[note.sample] ?? [note.sample, 0]
    assert.deepEqual(recordedSample(note), { key, ratio: 2 ** (semitones / 12) }, note.sample)
  }
})

function sampleBank(t) {
  globalThis.document = { createElement: () => ({ canPlayType: () => 'probably' }) }
  t.after(() => { delete globalThis.document })
  return new Samples()
}

test('simultaneous notes share one tuned take without changing its cached rate', async t => {
  const samples = sampleBank(t)
  const take = Object.freeze({ buffer: {}, offset: 0.02, gain: 0.12, playbackRate: 2 ** (-4 / 1200) })
  const fetchNote = t.mock.method(samples, 'fetchNote', async key => {
    assert.equal(key, 's3-f2')
    return take
  })
  const [high, original, middle] = await Promise.all([
    samples.load(stringAt(position('Cm'), 3)),
    samples.load(stringAt(position('A'), 3)),
    samples.load(stringAt(position('Gm'), 3)),
  ])
  assert.equal(original, take)
  assert.deepEqual(high, { ...take, playbackRate: take.playbackRate * 2 ** (3 / 12) })
  assert.deepEqual(middle, { ...take, playbackRate: take.playbackRate * 2 ** (1 / 12) })
  assert.equal(await samples.load(stringAt(position('A'), 3)), take)
  assert.equal(fetchNote.mock.callCount(), 1)
})

test('a failed request for a transposed note can retry the same recording', async t => {
  const samples = sampleBank(t)
  const fetchNote = t.mock.method(samples, 'fetchNote', async () => ({ playbackRate: 1 }))
  fetchNote.mock.mockImplementationOnce(async () => { throw new Error('Offline') })
  const note = stringAt(position('B'), 4)
  await assert.rejects(samples.load(note), /Offline/)
  assert.equal((await samples.load(note)).playbackRate, 2 ** (1 / 12))
  assert.equal(fetchNote.mock.callCount(), 2)
})

test('all and only the twenty required recordings are present in both formats', () => {
  const base = new URL('../public/assets/audio/nylon/', import.meta.url)
  const keys = new Set(positions.flatMap(chord => sounding(chord).map(note => recordedSample(note).key)))
  assert.equal(keys.size, 20)
  const files = [...keys].flatMap(key => [key + '.ogg', key + '.m4a'])
  assert.deepEqual(readdirSync(base).sort(), files.sort())
  for (const file of files) {
    const bytes = readFileSync(new URL(file, base))
    assert.ok(bytes.length > 10000, file)
    const ogg = file.endsWith('.ogg')
    assert.equal(ogg ? bytes.toString('ascii', 0, 4) : bytes.toString('ascii', 4, 8), ogg ? 'OggS' : 'ftyp')
  }
})

test('sample preparation skips silence, bounds gain and adjusts measured pitch', () => {
  const data = new Float32Array(48000)
  const audio = { sampleRate: 48000, getChannelData: () => data }
  assert.throws(() => prepareSample(audio, 's6-f3'), /Silent/)
  data.fill(0.1, 2400)
  const note = prepareSample(audio, 's6-f3')
  assert.ok(Math.abs(note.offset - 0.048) < 1e-5)
  assert.ok(Math.abs(note.gain * 0.1 - 0.064) < 1e-5)
  assert.ok(note.playbackRate < 1)
  assert.ok(prepareSample(audio, 's2-f1').playbackRate > 1)
})

test('audio matches the checked inventory, including the fallback set', () => {
  const root = new URL('../', import.meta.url)
  const listing = readFileSync(new URL('docs/audio.sha256', root), 'utf8').trim().split('\n')
  const files = new Set()
  for (const entry of listing) {
    const [expected, path] = entry.split('  ')
    assert.match(path, /^public\/assets\/audio\/nylon\/s[1-6]-f[0-3]\.(ogg|m4a)$/)
    files.add(path)
    const bytes = readFileSync(new URL(path, root))
    assert.equal(createHash('sha256').update(bytes).digest('hex'), expected, path)
  }
  assert.equal(files.size, 40)
})
