// IDs are stable in both spellings. This chromatic order also gives the
// pitch class of each root (C = 0).
export const roots = ['C', 'Db', 'D', 'Eb', 'E', 'F', 'Gb', 'G', 'Ab', 'A', 'Bb', 'B'] as const
export type Root = (typeof roots)[number]
export type Spelling = 'flat' | 'sharp'
export type Finger = 1 | 2 | 3 | 4
const qualities = ['', 'm', '7'] as const
type Quality = (typeof qualities)[number]
export type PositionId = `${Root}${Quality}`

// Read from string 6 (low E) to string 1 (high E).
// null = omit, 0 = open, [fret, finger] = stopped.
type Stop = null | 0 | readonly [number, Finger]
type Voicing = {
  shape: readonly [Stop, Stop, Stop, Stop, Stop, Stop]
  barre?: { fret: number, finger: 1, from: 5 | 6 }
}
export type Position = Readonly<Voicing & {
  id: PositionId
  root: Root
  symbol: string
  name: string
  variant?: string
}>

type Family = Record<Quality, Voicing>

// Movable A and E shapes keep each finger on its string as the barre slides.
function fifthString(fret: 1 | 2 | 3 | 4 | 6): Family {
  const barre = { fret, finger: 1, from: 5 } as const
  const high = fret + 2
  return {
    '': { barre, shape: [null, [fret, 1], [high, 2], [high, 3], [high, 4], [fret, 1]] },
    m: { barre, shape: [null, [fret, 1], [high, 3], [high, 4], [fret + 1, 2], [fret, 1]] },
    '7': { barre, shape: [null, [fret, 1], [high, 3], [fret, 1], [high, 4], [fret, 1]] },
  }
}

function sixthString(fret: 1 | 2 | 3 | 4): Family {
  const barre = { fret, finger: 1, from: 6 } as const
  const high = fret + 2
  return {
    '': { barre, shape: [[fret, 1], [high, 3], [high, 4], [fret + 1, 2], [fret, 1], [fret, 1]] },
    m: { barre, shape: [[fret, 1], [high, 3], [high, 4], [fret, 1], [fret, 1], [fret, 1]] },
    '7': { barre, shape: [[fret, 1], [high, 3], [fret, 1], [fret + 1, 2], [fret, 1], [fret, 1]] },
  }
}

const catalog: Record<Root, Family> = {
  C: {
    '': { shape: [null, [3, 3], [2, 2], 0, [1, 1], 0] },
    m: fifthString(3).m,
    '7': { shape: [null, [3, 3], [2, 2], [3, 4], [1, 1], 0] },
  },
  Db: fifthString(4),
  D: {
    '': { shape: [null, null, 0, [2, 1], [3, 3], [2, 2]] },
    m: { shape: [null, null, 0, [2, 2], [3, 3], [1, 1]] },
    '7': { shape: [null, null, 0, [2, 2], [1, 1], [2, 3]] },
  },
  Eb: fifthString(6),
  E: {
    '': { shape: [0, [2, 2], [2, 3], [1, 1], 0, 0] },
    m: { shape: [0, [2, 2], [2, 3], 0, 0, 0] },
    '7': { shape: [0, [2, 2], 0, [1, 1], 0, 0] },
  },
  F: sixthString(1),
  Gb: sixthString(2),
  G: {
    '': { shape: [[3, 2], [2, 1], 0, 0, 0, [3, 3]] },
    m: sixthString(3).m,
    '7': { shape: [[3, 3], [2, 2], 0, 0, 0, [1, 1]] },
  },
  Ab: sixthString(4),
  A: {
    '': { shape: [null, 0, [2, 1], [2, 2], [2, 3], 0] },
    m: { shape: [null, 0, [2, 2], [2, 3], [1, 1], 0] },
    '7': { shape: [null, 0, [2, 1], 0, [2, 2], 0] },
  },
  Bb: fifthString(1),
  B: fifthString(2),
}

const sharps: Partial<Record<Root, string>> = { Db: 'C♯', Eb: 'D♯', Gb: 'F♯', Ab: 'G♯', Bb: 'A♯' }
const names = { C: 'Do', D: 'Re', E: 'Mi', F: 'Fa', G: 'Sol', A: 'La', B: 'Si' }
const qualityNames = { '': 'mayor', m: 'menor', '7': 'séptima' }
export let spelling: Spelling = 'flat'

export function solfege(pitch: string) {
  return names[pitch[0] as keyof typeof names] + pitch.slice(1)
}

export function rootSymbol(root: Root, mode: Spelling = spelling) {
  return mode === 'sharp' ? sharps[root] ?? root : root.replace('b', '♭')
}

export function position(id: PositionId, mode: Spelling = spelling): Position {
  const quality = id.endsWith('m') ? 'm' : id.endsWith('7') ? '7' : ''
  const root = id.slice(0, id.length - quality.length) as Root
  const symbol = rootSymbol(root, mode)
  return {
    id, root, ...catalog[root][quality],
    symbol: symbol + quality,
    name: `${solfege(symbol)} ${qualityNames[quality]}`,
  }
}

export function family(root: Root) {
  return qualities.map(quality => position(`${root}${quality}`))
}

export let positions = roots.flatMap(family)

export function setSpelling(mode: Spelling) {
  spelling = mode
  positions = roots.flatMap(family)
}
