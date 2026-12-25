import type { Position } from '../data/chords/catalog.ts'
import {
  chordLabel, fingering, fingers, noteLabel, stringLabel, strings,
  type GuitarString, type StringNumber,
} from '../lib/music/strings.ts'
import { element, swipe } from './ui.ts'

const workspace = element('.workspace')
const neck = element('#neck')
const box = element('#body')
const readout = element('#readout')
const targets = strings.map(number => {
  const button = document.createElement('button')
  button.dataset.string = String(number)
  button.innerHTML = `<i class="wire"></i><span class="mute">×</span><span class="string-number">${number}</span>`
  box.append(button)
  return button
})

export function drawGuitar(chord: Position) {
  const notes = fingering(chord)
  const barre = chord.barre
  const barreLabel = barre
    ? `Cejilla con el índice en el traste ${barre.fret}, de la ${barre.from}.ª a la 1.ª cuerda. ` : ''
  // Above the fifth fret, show a window of the neck with the real fret numbers.
  const last = Math.max(4, ...notes.map(note => note.fret ?? 0))
  const fretCount = last === 5 ? 5 : 4
  const offset = last - fretCount
  const frets = Array.from({ length: fretCount }, (_, i) => i + offset + 1)
  neck.classList.toggle('shifted', offset > 0)
  neck.style.setProperty('--offset', String(offset))
  neck.classList.toggle('five-frets', fretCount === 5)
  neck.classList.toggle('partial-barre', barre?.from === 5)
  neck.setAttribute('aria-label', `${chordLabel(chord)}. ${barreLabel}${notes.map(stringLabel).join('. ')}.`)
  neck.innerHTML = `
    <div class="frets" aria-hidden="true">
      ${frets.map(n => `<span class="fret"><b>${n}</b></span>`).join('')}
    </div>
    <div class="neck-strings" aria-hidden="true">
      ${notes.map((note, index) => {
        const target = targets[index]!
        target.setAttribute('aria-label', stringLabel(note))
        target.classList.toggle('omitted', note.fret === null)
        const marker = note.fret === null ? '×' : note.fret === 0 ? '○' : ''
        const finger = note.finger && note.finger !== barre?.finger
          ? `<b class="finger dot" style="--fret:${note.fret}">${note.finger}</b>` : ''
        return `<div class="neck-string" data-string="${note.number}">
          <span class="marker${note.fret === 0 ? ' open' : ''}">${marker}</span><i class="wire"></i>${finger}
        </div>`
      }).join('')}
      ${barre ? `<b class="barre dot" style="--fret:${barre.fret}">${barre.finger} · Índice</b>` : ''}
    </div>`
}

export function showNote(note?: GuitarString) {
  if (!note) {
    readout.innerHTML = `${swipe}<span>Toca una cuerda o desliza para rasguear</span>`
    return
  }
  const number = `${note.number}.ª cuerda`
  if (note.fret === null) {
    readout.innerHTML = `<b>×</b><span>${number} · Se omite en esta posición</span>`
    return
  }
  const details = note.finger
    ? `Traste ${note.fret} · ${fingers[note.finger]} (${note.finger})`
    : 'Al aire · Sin dedo'
  readout.innerHTML = `<b>${noteLabel(note)}</b><span>${number} · ${details}</span>`
}

export function markString(number?: StringNumber) {
  for (const part of workspace.querySelectorAll<HTMLElement>('[data-string]')) {
    part.classList.toggle('current', part.dataset.string === String(number))
  }
}

const fades = new Map<StringNumber, number>()

export function pulse(number: StringNumber) {
  const parts = workspace.querySelectorAll(`[data-string="${number}"]`)
  window.clearTimeout(fades.get(number))
  for (const part of parts) part.classList.add('resonating')
  fades.set(number, window.setTimeout(() => {
    for (const part of parts) part.classList.remove('resonating')
    fades.delete(number)
  }, 330))
}

export function clearPulses() {
  for (const id of fades.values()) window.clearTimeout(id)
  for (const part of workspace.querySelectorAll('.resonating')) part.classList.remove('resonating')
  fades.clear()
}
