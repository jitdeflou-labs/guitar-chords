import { position, positions, type Position, type Spelling } from '../../data/chords/catalog.ts'

export type Song = {
  title: string
  author: string
  bpm: number
  mode: 'strum' | 'arpeggio'
  bars: Position[][]
}

// The same fingering can have two written names. Retain the writer's choice,
// even for mixed spellings within a single bar.
const chords = new Map<string, Position>()
for (const { id } of positions) {
  for (const mode of ['flat', 'sharp'] as const) {
    const chord = position(id, mode)
    chords.set(chord.symbol, chord)
  }
}

function readChord(token: string) {
  const normalized = token.charAt(0).toUpperCase() + token.slice(1).replace('b', '♭').replace('#', '♯')
  return chords.get(normalized)
}

export function respell(text: string, mode: Spelling) {
  return text.replace(/[^\s|]+/gu, token => {
    const chord = readChord(token)
    return chord ? position(chord.id, mode).symbol : token
  })
}

type ChartResult = { bars: Position[][] } | { error: string }

export function parseChart(text: string): ChartResult {
  const bars: Position[][] = []
  for (const line of text.split(/\r?\n/)) {
    if (!line.trim()) continue
    // One optional barline at either edge, as in a printed chart.
    const measures = line.trim().replace(/^\||\|$/g, '').split('|')
    for (const measure of measures) {
      if (bars.length === 64) return { error: 'Puedes escribir hasta 64 compases.' }
      const label = `Compás ${bars.length + 1}`
      if (!measure.trim()) return { error: `${label} vacío. Añade un acorde o quita una barra.` }
      const tokens = measure.trim().split(/\s+/u)
      if (tokens.length > 4) return { error: `${label} con más de cuatro acordes. Divídelo con |.` }
      const bar: Position[] = []
      for (const token of tokens) {
        const chord = readChord(token)
        if (!chord) {
          const shown = token.length > 16 ? token.slice(0, 16) + '…' : token
          return { error: `${label}. «${shown}» no está en el catálogo. Prueba C, Cm o C7.` }
        }
        bar.push(chord)
      }
      bars.push(bar)
    }
  }
  return bars.length ? { bars } : { error: 'Escribe un acorde para empezar.' }
}
