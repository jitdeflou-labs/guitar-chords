import assert from 'node:assert/strict'
import { spawnSync } from 'node:child_process'
import { mkdirSync, mkdtempSync, rmSync, writeFileSync } from 'node:fs'
import { tmpdir } from 'node:os'
import { join } from 'node:path'
import { test } from 'node:test'
import { fileURLToPath } from 'node:url'

const script = fileURLToPath(new URL('../scripts/distribution-manifest.mjs', import.meta.url))

test('the distribution manifest rejects empty input and lists every file in path order', t => {
  const root = mkdtempSync(join(tmpdir(), 'guitar-chords-test-'))
  t.after(() => rmSync(root, { recursive: true }))
  const run = () => spawnSync(process.execPath, [script, root], { encoding: 'utf8' })
  mkdirSync(join(root, 'assets'))
  const empty = run()
  assert.notEqual(empty.status, 0)
  assert.equal(empty.stdout, '')

  writeFileSync(join(root, 'index.html'), 'abc')
  writeFileSync(join(root, 'assets', 'extra file'), '')
  const manifest = run()
  assert.equal(manifest.status, 0, manifest.stderr)
  assert.equal(manifest.stdout, [
    'e3b0c44298fc1c149afbf4c8996fb92427ae41e4649b934ca495991b7852b855  assets/extra file',
    'ba7816bf8f01cfea414140de5dae2223b00361a396177a9cb410ff61f20015ad  index.html',
    '',
  ].join('\n'))
})
