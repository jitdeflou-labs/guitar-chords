// The chart uses lines and the PDF standard fonts. Keeping streams in
// ASCII makes string offsets identical to byte offsets, even for accented text.
const fonts = ['Helvetica', 'Helvetica-Bold', 'Times-Bold'] as const

function unicode(text: string) {
  const units = text.split('').map(c => c.charCodeAt(0).toString(16).padStart(4, '0'))
  return '<FEFF' + units.join('') + '>'
}

function literal(text: string) {
  return text.replace(/[^\x20-\x7e]|[()\\]/gu, c => {
    const n = c.charCodeAt(0)
    return n <= 255 ? '\\' + n.toString(8).padStart(3, '0') : '?'
  })
}

export const ink = '.09 .18 .21'
export const green = '.06 .34 .29'
export const muted = '.31 .38 .36'

export class Page {
  commands = '1 0 0 -1 0 792 cm\n'

  line(x: number, y: number, x2: number, y2: number, width: number, color: string, round = false) {
    this.commands += `${color} RG ${round ? 1 : 0} J ${width} w ${x} ${y} m ${x2} ${y2} l S\n`
  }

  text(text: string, x: number, y: number, size: number, font: 1 | 2 | 3 = 1, color = ink) {
    this.commands += `BT /${font} ${size} Tf ${color} rg 1 0 0 -1 ${x} ${y} Tm (${literal(text)}) Tj ET\n`
  }

  // If a name needs glyphs outside WinAnsi, use the local browser font for
  // just that line. Keep the rest of the score in searchable vector form.
  heading(name: string, x: number, y: number, size: number, title: boolean) {
    const text = name.normalize('NFC')
    if (!/[^\x20-\x7e\xa0-\xff]/u.test(text) || typeof document === 'undefined') {
      this.text(text, x, y, size, title ? 3 : 1, title ? ink : muted)
      return
    }
    const canvas = document.createElement('canvas')
    const width = 528
    const height = Math.ceil(size * 1.4)
    canvas.width = width * 4
    canvas.height = height * 4
    const ctx = canvas.getContext('2d')!
    ctx.scale(4, 4)
    ctx.fillStyle = '#fff'
    ctx.fillRect(0, 0, width, height)
    ctx.font = title ? `bold ${size}px Georgia, serif` : `${size}px sans-serif`
    ctx.fillStyle = title ? '#182f36' : '#50605d'
    ctx.fillText(text, 1, size, width - 2)
    const bytes = atob(canvas.toDataURL('image/jpeg', .95).split(',')[1]!)
    const hex = Array.from(bytes, c => c.charCodeAt(0).toString(16).padStart(2, '0')).join('')
    this.commands += `q ${width} 0 0 -${height} ${x} ${y + height - size} cm
BI /W ${canvas.width} /H ${canvas.height} /CS /RGB /BPC 8 /F [/AHx /DCT] ID
${hex}>
EI Q\n`
  }

  // Preserve a searchable Unicode equivalent for a chord drawn with accidentals.
  label(text: string, draw: () => void) {
    this.commands += `/Span << /ActualText ${unicode(text)} >> BDC\n`
    draw()
    this.commands += 'EMC\n'
  }
}

export function makePdf(pages: Page[], title: string, author: string) {
  const objects = [
    '<< /Type /Catalog /Pages 2 0 R /Lang (es-MX) >>',
    '', // Page tree, filled once all page references are known.
    `<< /Title ${unicode(title)} /Author ${unicode(author)} >>`,
  ]
  function add(body: string) {
    return objects.push(body) + ' 0 R'
  }
  const fontRefs = fonts.map((font, i) => {
    const ref = add(`<< /Type /Font /Subtype /Type1 /BaseFont /${font} /Encoding /WinAnsiEncoding >>`)
    return `/${i + 1} ${ref}`
  })
  const refs = pages.map(({ commands }) => {
    const content = add(`<< /Length ${commands.length} >>\nstream\n${commands}endstream`)
    return add(`<< /Type /Page /Parent 2 0 R /Contents ${content} >>`)
  })
  objects[1] = `<< /Type /Pages /Count ${refs.length} /Kids [${refs.join(' ')}] /MediaBox [0 0 612 792]
/Resources << /Font << ${fontRefs.join(' ')} >> >> >>`

  let output = '%PDF-1.5\n'
  const count = objects.length + 1
  let table = `xref\n0 ${count}\n0000000000 65535 f \n`
  objects.forEach((body, i) => {
    table += String(output.length).padStart(10, '0') + ' 00000 n \n'
    output += `${i + 1} 0 obj\n${body}\nendobj\n`
  })
  const trailer = `trailer\n<< /Size ${count} /Root 1 0 R /Info 3 0 R >>\nstartxref\n${output.length}\n%%EOF\n`
  return new Blob([output, table, trailer], { type: 'application/pdf' })
}
