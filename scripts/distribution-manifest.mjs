import { createHash } from 'node:crypto'
import { lstatSync, readdirSync, readFileSync } from 'node:fs'
import { join, relative, resolve, sep } from 'node:path'

const root = resolve(process.argv[2] ?? 'dist')
if (!lstatSync(root).isDirectory()) throw new Error('Expected a distribution directory')

const files = []
for (const entry of readdirSync(root, { recursive: true, withFileTypes: true })) {
  const path = relative(root, join(entry.parentPath, entry.name)).split(sep).join('/')
  if (!entry.isFile() && !entry.isDirectory()) throw new Error(`Unsupported entry: ${path}`)
  if (/[\\\r\n]/.test(path)) throw new Error(`Ambiguous path: ${path}`)
  if (entry.isFile()) files.push(path)
}
if (!files.length) throw new Error('Empty distribution')

const lines = files.sort().map(path => {
  const hash = createHash('sha256').update(readFileSync(join(root, path))).digest('hex')
  return `${hash}  ${path}\n`
})
process.stdout.write(lines.join(''))
