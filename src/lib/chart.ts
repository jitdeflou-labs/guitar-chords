import type { Position } from '../data/chords/catalog.ts'
import type { Song } from './music/song.ts'
import { Page, green, ink, muted, makePdf } from './chart/pdf.ts'

const margin = 42
const width = 528
const rule = '.73 .77 .73'

// Letter widths in Helvetica Bold. Draw the musical signs as paths, since
// neither is in WinAnsi and installed fonts differ between devices.
function symbol(page: Page, name: string, center: number, y: number, size: number) {
  const letter = name.charAt(0)
  const accidental = name.match(/[♭♯]/)?.[0]
  const suffix = name.slice(accidental ? 2 : 1)
  const rootWidth = letter === 'G' ? .778 : letter === 'E' ? .667 : letter === 'F' ? .611 : .722
  const total = rootWidth + (accidental ? .52 : 0) + (suffix === 'm' ? .889 : suffix ? .556 : 0)
  const x = center - total * size / 2
  if (!accidental) return page.text(name, x, y, size, 2)
  const left = x + rootWidth * size
  page.label(name, () => {
    // Widen the standard .278 em space to reserve .52 em for the sign.
    page.commands += `q BT ${.242 * size} Tw ET\n`
    page.text(letter + ' ' + suffix, x, y, size, 2)
    const flat = '.12 -.81 m .12 -.02 l .66 -.3 .41 -.66 .12 -.36 c'
    const sharp = '.16 -.7 m .16 .04 l .36 -.76 m .36 -.02 l .04 -.43 m .48 -.55 l .04 -.16 m .48 -.28 l'
    page.commands += `${size} 0 0 ${size} ${left} ${y} cm ${ink} RG 0 J .065 w ${accidental === '♭' ? flat : sharp} S Q\n`
  })
}

type Diagram = { chord: Position, labels: Set<string> }

function diagram(page: Page, { chord, labels }: Diagram, center: number, y: number, scale: number) {
  page.commands += `q ${scale} 0 0 ${scale} ${center} ${y} cm\n`
  if (labels.size > 1) {
    const [a, b] = labels
    symbol(page, a!, -17, 12, 11)
    page.text('/', -1.5, 12, 11, 1, muted)
    symbol(page, b!, 17, 12, 11)
  } else symbol(page, chord.symbol, 0, 12, 13)
  const first = chord.barre?.fret ?? 1
  for (let i = 0; i <= 4; i++) {
    page.line(-25, 30 + 13 * i, 25, 30 + 13 * i, !i && first === 1 ? 2 : .6, muted)
  }
  for (let i = -25; i <= 25; i += 10) page.line(i, 30, i, 82, .6, muted)
  if (first > 1) page.text(String(first), -38, 39, 8, 2, muted)
  if (chord.barre) {
    const start = 25 - 10 * (chord.barre.from - 1)
    page.line(start, 36.5, 25, 36.5, 9.5, green, true)
    page.text('1', start - 2, 39, 7.5, 2, '1 1 1')
  }
  chord.shape.forEach((stop, i) => {
    const x = i * 10 - 25
    if (!stop) {
      page.text(stop === null ? '×' : 'o', x - 2.6, 25, 9, 2)
    } else if (stop[0] !== chord.barre?.fret) {
      const cy = 36.5 + (stop[0] - first) * 13
      page.line(x, cy, x, cy, 9.5, green, true)
      page.text(String(stop[1]), x - 2, cy + 2.5, 7.5, 2, '1 1 1')
    }
  })
  page.commands += 'Q\n'
}

// Bound long names conservatively, also when all 60 characters are capitals.
function fit(text: string, maxSize: number) {
  const units = Array.from(text, c => /[a-záéíóúñü .]/.test(c) && c !== 'm' && c !== 'w' ? .56 : 1.02)
  return Math.min(maxSize, Math.floor(width / units.reduce((a, b) => a + b, 0)))
}

function header(song: Song, page: Page) {
  page.text('Mi La Re', margin, 42, 16, 3, green)
  const count = song.bars.length
  const mode = song.strums ? 'Patrón' : song.mode === 'strum' ? 'Rasgueo' : 'Arpegio'
  page.text(`${count} ${count === 1 ? 'compás' : 'compases'}    ·    4/4    ·    ${song.bpm} BPM    ·    ${mode}`, 342, 41, 10, 2, green)
  page.line(margin, 54, 570, 54, 1, green)
  const title = song.title.trim() || 'Mi progresión'
  page.heading(title, margin, 90, fit(title, 31), true)
  if (song.author) page.heading(song.author, margin, 111, fit(song.author, 11), false)
  return song.author ? 132 : 114
}

export function renderChart(song: Song, repeat = false, systemEnds: readonly number[] = []): Blob {
  const pages: Page[] = []
  let page = new Page()
  let y = 0
  function nextPage() {
    page = new Page()
    pages.push(page)
    y = header(song, page)
  }

  // Never split a row or a diagram over a page break.
  // Reserve the meter column on every system to keep the bars aligned.
  const systemLeft = margin + 24
  const barsPerSystem = 4
  const barWidth = (width - 24) / barsPerSystem
  let column = 0
  song.bars.forEach((bar, index) => {
    if (column === 0) {
      if (!index || y + 54 > 738) nextPage()
      if (!index) {
        page.label('4/4', () => {
          page.text('4', margin + 5, y + 20, 23, 3, green)
          page.text('4', margin + 5, y + 38, 23, 3, green)
        })
      } else {
        page.line(systemLeft, y, systemLeft, y + 44, 1, green)
      }
    }
    const left = systemLeft + column * barWidth
    const right = left + barWidth
    const last = index === song.bars.length - 1
    const ending = last ? (repeat ? 15 : 5) : 0
    const slot = (barWidth - ending) / bar.length
    // Leave space around even four G♯m symbols beside the repeat dots.
    const size = Math.min(24 - 3 * bar.length, Math.floor((slot - 3) / 2.19))
    page.text(String(index + 1), left + 6, y + 10, 8, 1, muted)
    bar.forEach((chord, i) => {
      symbol(page, chord.symbol, left + (i + .5) * slot, y + 32, size)
    })
    page.line(right, y, right, y + 44, last ? 3 : 1, green)
    if (last) page.line(right - 4, y, right - 4, y + 44, 1, green)
    if (last && repeat) {
      for (const cy of [y + 16, y + 28]) page.line(right - 10, cy, right - 10, cy, 4, green, true)
    }
    column++
    if (last || column === barsPerSystem || systemEnds.includes(index + 1)) {
      column = 0
      y += 54
    }
  })

  // Keep both written names if the same shape occurs as e.g. C♯ and D♭.
  const diagrams = new Map<string, Diagram>()
  for (const chord of song.bars.flat()) {
    if (!diagrams.has(chord.id)) diagrams.set(chord.id, { chord, labels: new Set() })
    diagrams.get(chord.id)!.labels.add(chord.symbol)
  }
  let columns = diagrams.size <= 12 ? 4 : 6
  if (diagrams.size === 5 || diagrams.size === 10) columns = 5
  const fits = () => y + 46 + Math.ceil(diagrams.size / columns) * 94 * 6 / columns <= 748
  if (!fits()) columns = 6
  if (!fits()) nextPage()
  const scale = 6 / columns
  page.line(margin, y + 8, 570, y + 8, .7, rule)
  page.text('Posiciones', margin, y + 30, 16, 3, green)
  page.text('De izquierda a derecha, de la sexta cuerda a la primera.', 346, y + 29, 9, 1, muted)
  const perRow = Math.ceil(diagrams.size / Math.ceil(diagrams.size / columns))
  Array.from(diagrams.values()).forEach((item, i) => {
    const center = margin + (i % perRow + .5) * width / perRow
    diagram(page, item, center, y + 46 + Math.floor(i / perRow) * 94 * scale, scale)
  })

  pages.forEach((p, i) => {
    p.line(margin, 749, 570, 749, .7, rule)
    p.text('×  Omitir cuerda      o  Al aire      Número en verde = dedo      Número a la izquierda = traste inicial', margin, 765, 9, 1, muted)
    p.text(`${i + 1} / ${pages.length}`, 546, 765, 9, 2, green)
  })
  return makePdf(pages, song.title, song.author)
}
