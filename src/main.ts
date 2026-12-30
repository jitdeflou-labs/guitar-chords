import './styles/base.css'
import './styles/guitar.css'
import './styles/study.css'
import './styles/tuner.css'
import './styles/practice.css'
import './styles/composer.css'
import './styles/drums.css'
import './styles/sequencer.css'
import { bindComposer } from './components/composer.ts'
import license from '../LICENSE?raw'
import { family, position, roots, setSpelling, type PositionId, type Root } from './data/chords/catalog.ts'
import { Practice } from './lib/practice.ts'
import { Player } from './lib/audio/player.ts'
import { bindPageSilence } from './lib/audio/page.ts'
import { sounding, stringAt, type GuitarString } from './lib/music/strings.ts'
import { sequence, type PerformanceMode, type Stroke } from './lib/music/performance.ts'
import { element } from './components/ui.ts'
import { rootPicker, positionPicker } from './components/selector.ts'
import { clearPulses, drawGuitar, markString, pulse, showNote } from './components/guitar.ts'
import { bindStrings } from './components/gestures.ts'
import { drawLesson } from './components/lesson.ts'
import { bindPractice } from './components/practice.ts'
import { bindTab, drawTab, highlightColumn, revealColumn } from './components/tab.ts'
import { bindTuner } from './components/tuner.ts'

const state = new Practice()
const current = () => position(state.active)
const guide = element<HTMLDialogElement>('#guide')
const chooser = element<HTMLDialogElement>('#chooser')
const arpeggio = element('#arpeggio')
const automatic = element<HTMLInputElement>('#automatic')
const tabToggle = element('#tab-toggle')
const tabPanel = element('#tab-panel')
const audioStatus = element('#audio-status')
const chordName = element('#chord-name')

let detail: GuitarString | undefined
let arpeggioNote: GuitarString | undefined
let playing: PerformanceMode | undefined

function inspect(note?: GuitarString) {
  detail = note
  markString(note?.number)
  showNote(note)
  drawLesson(current(), note)
}

function setTransport(mode?: PerformanceMode) {
  playing = mode
  const running = mode === 'arpeggio'
  arpeggio.classList.toggle('playing', running)
  arpeggio.querySelector('span')!.textContent = running ? 'Detener' : 'Arpegio'
}

const player = new Player({
  interrupted: silencePage,
  strike(note, mode) {
    if (mode === 'reference') return tuner.strike(note.number)
    pulse(note.number)
    if (mode === 'manual') inspect(stringAt(current(), note.number))
    else if (mode === 'arpeggio') {
      arpeggioNote = stringAt(current(), note.number)
      markString(note.number)
      showNote(arpeggioNote)
    }
  },
  finish() {
    if (tuner.dialog.open) return
    arpeggioNote = undefined
    setTransport()
    clearPulses()
    inspect()
  },
  status(message, failed) {
    if (tuner.dialog.open) tuner.status(message, failed)
    else audioStatus.textContent = message
  },
})
const tuner = bindTuner(player)
element('#license').textContent = license

function perform(mode: PerformanceMode, strokes: Stroke[]) {
  if (player.play(strokes, mode)) setTransport(mode)
}

function playChord(mode: 'strum' | 'arpeggio') {
  perform(mode, sequence(current(), mode))
}

const cancelGesture = bindStrings(element('#body'), () => player.unlock(), (touches, sweeping) => {
  const strokes: Stroke[] = []
  for (const { number, delay } of touches) {
    const note = stringAt(current(), number)
    if (note.fret !== null) strokes.push({ note, delay })
    else if (!sweeping) {
      player.stop()
      inspect(note)
    }
  }
  if (strokes.length) perform('manual', strokes)
})

function drawInstrument() {
  const chord = current()
  chordName.innerHTML = `<b>${chord.symbol}</b><span>${chord.name}</span>${chord.variant ? `<small>${chord.variant}</small>` : ''}`
  drawGuitar(chord)
  inspect()
  player.prepare(chord)
}

const showRoots = rootPicker(element('#roots'), root => {
  changeSelection(() => state.browse(root))
})
const showPositions = positionPicker(element('#options'), select)

function drawSelection() {
  showRoots(state.root)
  showPositions(state.root, [state.active])
}

function stopPractice() {
  if (player.loop) player.stop()
}

function changeSelection(change: () => void) {
  stopPractice()
  const previous = state.active
  const size = state.columns.length
  change()
  drawSelection()
  const changed = previous !== state.active
  if (changed) {
    cancelGesture()
    player.stop()
    drawInstrument()
  }
  if (changed || state.columns.length !== size) {
    drawTab(state)
    markString((detail ?? arpeggioNote)?.number)
  }
  if (changed && state.automatic) playChord('strum')
}

function select(id: PositionId) {
  changeSelection(() => state.select(id))
}

// Follow the comparison without triggering the automatic strum a second time.
const refreshBarStatus = bindPractice(player, state, id => {
  state.select(id)
  drawSelection()
  drawInstrument()
  highlightColumn(id)
  for (const note of sounding(current())) pulse(note.number)
}, () => drawTab(state))

bindTab(select, id => changeSelection(() => state.remove(id)))

tabToggle.addEventListener('click', () => {
  stopPractice()
  state.tabVisible = !state.tabVisible
  tabToggle.setAttribute('aria-expanded', String(state.tabVisible))
  tabPanel.hidden = !state.tabVisible
  if (state.tabVisible) revealColumn()
})

element('#compare').addEventListener('click', () => {
  stopPractice()
  state.toggleComparison()
  if (!state.tabVisible) tabToggle.click()
  drawTab(state)
  markString((detail ?? arpeggioNote)?.number)
})

const addRoots = rootPicker(element('#add-roots'), showFamilyToAdd)
const addOptions = positionPicker(element('#add-options'), id => {
  chooser.close()
  select(id)
  element('#tab [aria-pressed="true"]').focus({ preventScroll: true })
})

function showFamilyToAdd(root: Root) {
  addRoots(root)
  addOptions(root, state.columns, true)
}

element('#add-chord').addEventListener('click', () => {
  stopPractice()
  const available = roots.find(root => family(root).some(item => !state.columns.includes(item.id)))
  if (!available) return
  showFamilyToAdd(available)
  chooser.showModal()
})

element('#open-guide').addEventListener('click', () => {
  stopPractice()
  composer.stop(true)
  guide.showModal()
  guide.scrollTop = 0
})

element('#open-tuner').addEventListener('click', () => {
  cancelGesture()
  composer.stop(true)
  tuner.open()
})

for (const dialog of [guide, chooser, tuner.dialog]) {
  dialog.addEventListener('click', event => {
    if (event.target !== dialog) return
    const rect = dialog.getBoundingClientRect()
    if (event.clientX < rect.left || event.clientX > rect.right ||
      event.clientY < rect.top || event.clientY > rect.bottom) dialog.close()
  })
}

automatic.checked = state.automatic
automatic.addEventListener('change', () => {
  state.automatic = automatic.checked
})
element('#listen').addEventListener('click', () => playChord('strum'))
arpeggio.addEventListener('click', () => {
  if (playing === 'arpeggio') player.stop()
  else playChord('arpeggio')
})
element('#lesson').addEventListener('click', event => {
  if (event.target instanceof HTMLButtonElement) {
    const number = detail?.number
    inspect()
    if (number) element(`#body [data-string="${number}"]`).focus({ preventScroll: true })
  }
})

function silencePage() {
  composer.stop()
  cancelGesture()
  if (tuner.dialog.open) tuner.silence()
  else player.stop()
}

bindPageSilence(silencePage)

drawSelection()
drawInstrument()
drawTab(state)

const composer = bindComposer()
const workspace = element('.workspace')
const composing = element('#composer')
const skip = element<HTMLAnchorElement>('.skip-link')
const pages = document.querySelectorAll<HTMLAnchorElement>('.topbar nav a')
const spellingButtons = [...document.querySelectorAll<HTMLButtonElement>('#spelling button')]

for (const [index, button] of spellingButtons.entries()) {
  button.onclick = () => {
    const mode = index === 0 ? 'flat' : 'sharp'
    for (const option of spellingButtons) option.setAttribute('aria-pressed', String(button === option))
    setSpelling(mode)
    composer.spell(mode)
    // Re-label the selected voicing without retriggering the strings.
    const number = detail?.number
    drawSelection()
    drawInstrument()
    drawTab(state)
    refreshBarStatus()
    if (number) inspect(stringAt(current(), number))
    else if (arpeggioNote) {
      arpeggioNote = stringAt(current(), arpeggioNote.number)
      markString(arpeggioNote.number)
      showNote(arpeggioNote)
    }
  }
}

function showPage() {
  const create = location.hash === '#crear' || location.hash === '#composer'
  if (workspace.hidden !== create) {
    cancelGesture()
    player.stop()
    composer.leave()
  }
  workspace.hidden = create
  composing.hidden = !create
  skip.href = create ? '#composer' : '#instrument'
  skip.textContent = create ? 'Ir al editor' : 'Ir a la guitarra'
  for (const page of pages) {
    if (page.hash === (create ? '#crear' : '#explorar')) page.setAttribute('aria-current', 'page')
    else page.removeAttribute('aria-current')
  }
  if (!create && state.tabVisible) revealColumn()
  document.title = create ? 'Crear · Guitar Chords' : 'Guitar Chords'
}
window.addEventListener('hashchange', showPage)
showPage()
