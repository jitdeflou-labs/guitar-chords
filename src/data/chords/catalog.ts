export const roots = ['C', 'D', 'E', 'F', 'G', 'A', 'B'] as const
export type Root = (typeof roots)[number]
export type Finger = 1 | 2 | 3 | 4

// Read from string 6 (low E) to string 1 (high E).
// null = omit, 0 = open, [fret, finger] = stopped.
type Stop = null | 0 | readonly [1 | 2 | 3 | 4 | 5, Finger]
type Shape = readonly [Stop, Stop, Stop, Stop, Stop, Stop]
type Chord = {
  root: Root
  symbol: string
  name: string
  shape: Shape
  variant?: string
  barre?: { fret: 1 | 2 | 3, finger: 1, from: 5 | 6 }
}

const catalog = {
  C: {
    root: 'C', symbol: 'C', name: 'Do mayor',
    shape: [null, [3, 3], [2, 2], 0, [1, 1], 0],
  },
  Cm: {
    root: 'C', symbol: 'Cm', name: 'Do menor',
    barre: { fret: 3, finger: 1, from: 5 },
    shape: [null, [3, 1], [5, 3], [5, 4], [4, 2], [3, 1]],
  },
  C7: {
    root: 'C', symbol: 'C7', name: 'Do séptima',
    shape: [null, [3, 3], [2, 2], [3, 4], [1, 1], 0],
  },
  D: {
    root: 'D', symbol: 'D', name: 'Re mayor',
    shape: [null, null, 0, [2, 1], [3, 3], [2, 2]],
  },
  Dm: {
    root: 'D', symbol: 'Dm', name: 'Re menor',
    shape: [null, null, 0, [2, 2], [3, 3], [1, 1]],
  },
  D7: {
    root: 'D', symbol: 'D7', name: 'Re séptima',
    shape: [null, null, 0, [2, 2], [1, 1], [2, 3]],
  },
  E: {
    root: 'E', symbol: 'E', name: 'Mi mayor',
    shape: [0, [2, 2], [2, 3], [1, 1], 0, 0],
  },
  Em: {
    root: 'E', symbol: 'Em', name: 'Mi menor',
    shape: [0, [2, 2], [2, 3], 0, 0, 0],
  },
  E7: {
    root: 'E', symbol: 'E7', name: 'Mi séptima',
    shape: [0, [2, 2], 0, [1, 1], 0, 0],
  },
  F: {
    root: 'F', symbol: 'F', name: 'Fa mayor',
    barre: { fret: 1, finger: 1, from: 6 },
    shape: [[1, 1], [3, 3], [3, 4], [2, 2], [1, 1], [1, 1]],
  },
  Fm: {
    root: 'F', symbol: 'Fm', name: 'Fa menor',
    barre: { fret: 1, finger: 1, from: 6 },
    shape: [[1, 1], [3, 3], [3, 4], [1, 1], [1, 1], [1, 1]],
  },
  F7: {
    root: 'F', symbol: 'F7', name: 'Fa séptima',
    barre: { fret: 1, finger: 1, from: 6 },
    shape: [[1, 1], [3, 3], [1, 1], [2, 2], [1, 1], [1, 1]],
  },
  G: {
    root: 'G', symbol: 'G', name: 'Sol mayor',
    shape: [[3, 2], [2, 1], 0, 0, 0, [3, 3]],
  },
  Gm: {
    root: 'G', symbol: 'Gm', name: 'Sol menor',
    barre: { fret: 3, finger: 1, from: 6 },
    shape: [[3, 1], [5, 3], [5, 4], [3, 1], [3, 1], [3, 1]],
  },
  G7: {
    root: 'G', symbol: 'G7', name: 'Sol séptima',
    shape: [[3, 3], [2, 2], 0, 0, 0, [1, 1]],
  },
  A: {
    root: 'A', symbol: 'A', name: 'La mayor',
    shape: [null, 0, [2, 1], [2, 2], [2, 3], 0],
  },
  Am: {
    root: 'A', symbol: 'Am', name: 'La menor',
    shape: [null, 0, [2, 2], [2, 3], [1, 1], 0],
  },
  A7: {
    root: 'A', symbol: 'A7', name: 'La séptima',
    shape: [null, 0, [2, 1], 0, [2, 2], 0],
  },
  B: {
    root: 'B', symbol: 'B', name: 'Si mayor',
    barre: { fret: 2, finger: 1, from: 5 },
    shape: [null, [2, 1], [4, 2], [4, 3], [4, 4], [2, 1]],
  },
  Bm: {
    root: 'B', symbol: 'Bm', name: 'Si menor',
    barre: { fret: 2, finger: 1, from: 5 },
    shape: [null, [2, 1], [4, 3], [4, 4], [3, 2], [2, 1]],
  },
  B7: {
    root: 'B', symbol: 'B7', name: 'Si séptima',
    barre: { fret: 2, finger: 1, from: 5 },
    shape: [null, [2, 1], [4, 3], [2, 1], [4, 4], [2, 1]],
  },
} as const satisfies Record<string, Chord>

export type PositionId = keyof typeof catalog
export type Position = Readonly<Chord & { id: PositionId }>

export const positions = (Object.keys(catalog) as PositionId[]).map(
  (id): Position => ({ id, ...catalog[id] }),
)

export function position(id: PositionId): Position {
  return { ...catalog[id], id }
}

export function family(root: Root) {
  return positions.filter(item => item.root === root)
}
