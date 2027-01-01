import type { Strum } from './strums.ts'
import type { DrumPattern } from './drums.ts'
import { position, positions, type Position, type Spelling } from '../../data/chords/catalog.ts'

export type Song = {
  title: string
  author: string
  bpm: number
  mode: 'strum' | 'arpeggio'
  bars: Position[][]
  drums?: DrumPattern
  strums?: readonly Strum[]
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

export type ScoreIssue = {
  error: string
  system: number
  measure: number
  from: number
  to: number
  missingBar?: boolean
}

// Retain exact character offsets so a tap or a correction can select the
// original chord, including mixed ASCII and Unicode accidentals.
export function splitSystem(line: string) {
  const first = /^\s*\|/.exec(line)?.[0].length ?? 0
  const end = line.trimEnd().length
  const closed = end > first && line[end - 1] === '|'
  let offset = first
  const measures = line.slice(first, closed ? end - 1 : end).split('|').map(text => {
    const start = offset
    offset += text.length + 1
    const tokens = Array.from(text.matchAll(/\S+/gu), match => ({
      text: match[0], from: start + match.index!, to: start + match.index! + match[0].length,
      chord: readChord(match[0]),
    }))
    return { start, tokens }
  })
  return { measures, closed, end }
}

type ChartResult = { bars: Position[][], systemEnds: number[] } | ScoreIssue

export function parseChart(text: string, requireClosing = false): ChartResult {
  const bars: Position[][] = []
  const systemEnds: number[] = []
  for (const [index, line] of text.split(/\r?\n/).entries()) {
    if (!line.trim() && !requireClosing) continue
    const { measures, closed, end } = splitSystem(line)
    const system = index + 1
    for (const { start, tokens } of measures) {
      const measure = bars.length + 1
      const issue = (message: string, from = start, to = from): ScoreIssue => ({
        error: `Compás ${measure}. ${message}`, system, measure, from, to,
      })
      if (measure > 64) return issue('El máximo es de 64 compases. Quita los que sobren.', start, line.length)
      if (!tokens.length) return issue('Falta un acorde. Escribe uno o quita el compás vacío.')
      const bar: Position[] = []
      for (const { chord, text: token, from, to } of tokens) {
        if (bar.length === 4) return issue('Hay más de cuatro acordes. Inserta | antes del quinto.', from)
        if (!chord) {
          const shown = token.length > 16 ? token.slice(0, 16) + '…' : token
          if (!/^[A-G]/i.test(token)) return issue(`«${shown}» debe empezar con una nota de A a G.`, from, to)
          for (let i = 1; i <= 3 && i < token.length; i++) {
            if (readChord(token.slice(0, i)) && readChord(token.slice(i))) {
              return issue(`Revisa «${shown}». Separa los acordes con un espacio.`, from, to)
            }
          }
          return issue(`«${shown}» no está en el catálogo. Prueba un acorde mayor, menor o de séptima dominante.`, from, to)
        }
        bar.push(chord)
      }
      bars.push(bar)
    }
    if (requireClosing && !closed) {
      return {
        error: `Compás ${bars.length}. Falta la barra de compás al final del sistema. Añade | después del último acorde.`,
        system, measure: bars.length, from: end, to: end, missingBar: true,
      }
    }
    systemEnds.push(bars.length)
  }
  return bars.length ? { bars, systemEnds }
    : { error: 'Escribe un acorde para empezar.', system: 1, measure: 1, from: 0, to: 0 }
}
