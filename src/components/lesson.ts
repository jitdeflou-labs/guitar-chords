import { solfege, type Finger, type Position } from '../data/chords/catalog.ts'
import { chordTones, fingers, noteLabel, sounding, type GuitarString } from '../lib/music/strings.ts'
import { element } from './ui.ts'

const lesson = element('#lesson')
const ordinals = ['', 'Primera', 'Segunda', 'Tercera', 'Cuarta', 'Quinta', 'Sexta']

function row(badge: number | string, title: string, text: string, square = false) {
  return `<li>
    <b class="${square ? 'square' : 'dot'}">${badge}</b>
    <div><strong>${title}</strong><span>${text}</span></div>
  </li>`
}

function positionLesson(chord: Position) {
  const notes = sounding(chord)
  const tones = chordTones(chord).map(solfege).join(' · ')
  const omitted = chord.id === 'C7' ? ' En esta posición se omite el Sol.' : ''
  const instructions = []
  for (const finger of [1, 2, 3, 4] as Finger[]) {
    const note = notes.find(item => item.finger === finger)
    if (!note) continue
    const tip = finger === chord.barre?.finger
      ? `Cejilla de ${chord.barre.from}.ª a 1.ª · Traste ${chord.barre.fret}`
      : `${note.number}.ª cuerda · Traste ${note.fret}`
    instructions.push(row(finger, fingers[finger], tip))
  }
  const advice = notes.length === 6 ? 'Rasguea las seis cuerdas, de la más gruesa a la más delgada.'
    : notes.length === 4 ? 'Empieza en la cuarta cuerda. Deja la quinta y la sexta en silencio.'
    : 'Empieza en la quinta cuerda. Deja la sexta en silencio.'
  return `<h3 id="lesson-title">Cómo tocar <b>${chord.symbol}</b></h3>
    <p class="tones"><strong>Notas</strong> ${tones}</p>
    <ul>${instructions.join('')}</ul>
    <p>${advice}${omitted}</p>`
}

export function drawLesson(chord: Position, note?: GuitarString) {
  if (!note) {
    lesson.innerHTML = positionLesson(chord)
    return
  }
  const name = `${ordinals[note.number]} cuerda`
  const reset = '<button class="quiet reset-lesson">Ver todos los dedos</button>'
  const caption = note.fret === null ? '×' : noteLabel(note)
  const title = `<h3 class="note-title" id="lesson-title">${name}<b>${caption}</b></h3>`
  if (note.fret === null) {
    lesson.innerHTML = `${title}<p>Esta cuerda no se toca en esta posición. Busca la × encima del mástil y la línea sin número en la tablatura.</p>${reset}`
    return
  }
  const finger = note.finger
  const fingerTip = finger === chord.barre?.finger
    ? `Cejilla de la ${chord.barre.from}.ª a la 1.ª cuerda con el índice.`
    : finger ? `Usa el ${fingers[finger].toLowerCase()}.` : 'Toca sin pisar la cuerda.'
  const fretTip = note.fret ? `Pisa el traste ${note.fret}.` : 'El cero indica que suena al aire.'
  lesson.innerHTML = `${title}
    <ul class="detail">
      ${row(finger ?? '○', finger ? 'Dedo en el mástil' : 'Cuerda al aire', fingerTip)}
      ${row(note.fret, 'Traste en la tablatura', fretTip, true)}
    </ul>${reset}`
}
