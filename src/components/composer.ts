import type { Spelling } from '../data/chords/catalog.ts'
import { playSong, renderMidi, renderWav } from '../lib/audio/composer.ts'
import { renderChart } from '../lib/chart.ts'
import { stepsPerBar } from '../lib/music/drums.ts'
import { parseChart, type Song } from '../lib/music/song.ts'
import { bindDrums } from './drums.ts'
import { bindScore } from './score.ts'
import { element } from './ui.ts'

const input = (id: string) => element<HTMLInputElement>(id)
const button = (id: string) => element<HTMLButtonElement>(id)

export function bindComposer() {
  const title = input('#song-title')
  const author = input('#song-author')
  const tempo = input('#song-bpm')
  const slower = button('#song-slower')
  const faster = button('#song-faster')
  const strum = button('#strum-mode')
  const arp = button('#arp-mode')
  const patternMode = button('#pattern-mode')
  const toggleLab = button('#toggle-lab')
  const labPlay = button('#lab-play')
  const labClick = button('#lab-click')
  const labRepeat = button('#lab-repeat')
  const labChord = element('#lab-chord')
  const play = button('#play-song')
  const repeat = button('#loop-song')
  const click = button('#song-click')
  const warning = element('#song-click-warning')
  const info = element('#song-info')
  const problem = element<HTMLDialogElement>('#score-issue')
  const fix = button('#fix-score')
  const closeBar = button('#close-bar')
  const status = element('#play-status')
  const downloads = element('#download-status')
  const formats = document.querySelectorAll<HTMLButtonElement>('#formats button')
  let mode: Song['mode'] = 'strum'
  let lab = false
  let refreshMix: (() => void) | undefined
  let bars: Song['bars'] = []
  let repeating = false
  let audible = true
  let cancel: (() => void) | undefined
  const score = bindScore(update, () => stop(true))
  let systemEnds: number[] = []
  let current = -1
  let rendering = false
  let revision = 0
  let url: string | undefined

  const drums = bindDrums({
    bpm: () => tempo.valueAsNumber, click: () => audible, stop,
    inMix: () => lab && !!cancel,
    changed() {
      clearDownload()
      refreshMix?.()
      enableActions()
    },
    lock(busy) {
      play.disabled = labPlay.disabled = tempo.disabled = busy
      tempoControls()
      enableActions()
    },
  })

  function tempoControls() {
    slower.disabled = tempo.disabled || tempo.valueAsNumber <= 40
    faster.disabled = tempo.disabled || tempo.valueAsNumber >= 180
  }

  function showClick(unavailable = false) {
    for (const control of [click, labClick]) {
      control.disabled = unavailable
      control.setAttribute('aria-pressed', String(audible && !unavailable))
    }
    warning.hidden = !unavailable
  }

  function snapshot(live = false): Song {
    // Keep empty and muted slots on the live clock so they are editable.
    const pattern = drums.pattern(lab && live)
    const strokes = drums.strums.pattern()
    const strums = live ? strokes : strokes.map(stroke => drums.strums.guitar() ? stroke : 'air' as const)
    return {
      ...(pattern ? { drums: pattern } : {}),
      ...(lab ? { strums } : {}),
      title: title.value.trim() || title.placeholder, author: author.value.trim(),
      bars, mode: lab ? 'strum' : mode, bpm: tempo.valueAsNumber,
    }
  }

  function highlight(index: number) {
    current = index
    score.highlight(index)
    if (lab) labChord.textContent = bars.flat()[Math.max(0, index)]?.symbol ?? ''
    if (index >= 0) status.textContent = ''
  }

  function stop(keepTake = false) {
    cancel?.()
    cancel = refreshMix = undefined
    drums.stop(keepTake)
    highlight(-1)
    showClick()
    labPlay.textContent = 'Escuchar'
    labPlay.setAttribute('aria-label', 'Escuchar mezcla')
    play.classList.remove('running')
    element('#play-song span').textContent = 'Escuchar'
    status.textContent = ''
  }

  function clearDownload() {
    revision++
    if (url) URL.revokeObjectURL(url)
    url = undefined
    downloads.replaceChildren()
  }

  function enableActions() {
    const end = bars.length * stepsPerBar
    const silent = lab && end > 0 &&
      !drums.pattern()?.some((slot, i) => i < end && slot.length) &&
      !(drums.strums.guitar() && drums.strums.pattern().some((stroke, i) =>
        i < end && (stroke === 'down' || stroke === 'up')))
    element('#silent-mix').hidden = !silent
    for (const format of formats) {
      format.disabled = !bars.length || !tempo.validity.valid || tempo.disabled || rendering ||
        (silent && format.dataset.format !== 'pdf')
    }
  }

  function update(change: 'tempo' | 'mode' | 'edit' | 'clear' | 'spelling' = 'tempo') {
    const keepPlaying = change === 'spelling' ||
      (drums.isRecording() && (change === 'mode' || change === 'clear'))
    if (!keepPlaying) stop(change === 'edit')
    clearDownload()
    const result = parseChart(score.text(), true)
    systemEnds = 'bars' in result ? result.systemEnds : []
    bars = 'bars' in result ? result.bars : []
    const valid = tempo.validity.valid
    tempo.setAttribute('aria-invalid', String(!valid))
    tempoControls()
    labClick.textContent = valid ? `Clic · ${tempo.valueAsNumber} BPM` : 'Clic'
    labClick.setAttribute('aria-label', labClick.textContent + ' · Metrónomo')
    drums.update(valid, lab)
    patternMode.setAttribute('aria-pressed', String(lab))
    strum.setAttribute('aria-pressed', String(!lab && mode === 'strum'))
    arp.setAttribute('aria-pressed', String(!lab && mode === 'arpeggio'))
    const duration = Math.round(240 * bars.length / tempo.valueAsNumber)
    const clock = `${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, '0')}`
    info.textContent = valid && bars.length ? `${bars.length} ${bars.length === 1 ? 'compás' : 'compases'} · ${clock}` : 'Cifrado'
    if (keepPlaying || lab) highlight(current)
    enableActions()
  }

  title.oninput = author.oninput = clearDownload
  tempo.oninput = () => update()
  slower.onclick = () => { tempo.stepDown(); update() }
  faster.onclick = () => { tempo.stepUp(); update() }
  function setMode(next: Song['mode'], pattern = false) {
    if (mode === next && lab === pattern) return
    mode = next
    lab = pattern
    update('mode')
  }
  strum.onclick = () => setMode('strum')
  arp.onclick = () => setMode('arpeggio')
  patternMode.onclick = () => {
    setMode(mode, true)
    if (element('#kit-panel').hidden) button('#toggle-kit').click()
    element('.sequencer').scrollIntoView?.({ block: 'start' })
  }
  toggleLab.onclick = () => setMode(mode, !lab)
  repeat.onclick = labRepeat.onclick = () => {
    repeating = !repeating
    repeat.setAttribute('aria-pressed', String(repeating))
    labRepeat.setAttribute('aria-pressed', String(repeating))
    // Repetition changes the printed ending, but never an audio export.
    if (downloads.querySelector('a[download$=".pdf"]')) clearDownload()
  }
  click.onclick = labClick.onclick = () => {
    audible = !audible
    showClick()
  }

  function warn() {
    const result = parseChart(score.text(), true)
    const issue = 'error' in result ? result : undefined
    element('#issue-title').textContent = issue ? `Revisa el sistema ${issue.system}` : 'Revisa el tempo'
    element('#issue-detail').textContent = issue?.error ?? 'Elige un número entero de 40 a 180 BPM.'
    closeBar.hidden = !issue?.missingBar
    function correct(insert: boolean) {
      problem.close()
      if (issue) score.correct(issue, insert)
      else tempo.focus()
    }
    fix.textContent = issue?.missingBar ? 'Editar' : 'Corregir'
    fix.onclick = () => correct(false)
    problem.querySelector<HTMLButtonElement>('.close')!.onclick = () => correct(false)
    problem.oncancel = event => { event.preventDefault(); correct(false) }
    closeBar.onclick = () => correct(true)
    problem.showModal()
    const action = closeBar.hidden ? fix : closeBar
    action.focus()
  }

  play.onclick = labPlay.onclick = () => {
    if (cancel) return stop()
    stop()
    score.finish()
    if (!bars.length || !tempo.validity.valid) return warn()
    labPlay.textContent = 'Detener'
    labPlay.setAttribute('aria-label', 'Detener mezcla')
    play.classList.add('running')
    element('#play-song span').textContent = 'Detener'
    status.textContent = 'Preparando el sonido…'
    cancel = playSong(snapshot(true), () => repeating, highlight, stop, () => {
      stop()
      status.textContent = 'No se pudo reproducir. Pulsa Escuchar para reintentar.'
    }, () => audible, () => showClick(true), drums.follow, lab ? {
      guitar: drums.strums.guitar, drums: drums.mixed,
      ready(refresh) { refreshMix = refresh },
    } : undefined)
  }

  async function download(format: string) {
    clearDownload()
    const requested = revision
    const song = snapshot()
    rendering = true
    enableActions()
    downloads.textContent = 'Preparando el archivo…'
    try {
      const blob = format === 'wav' ? await renderWav(song, () => requested === revision)
        : format === 'pdf' ? renderChart(song, repeating, systemEnds) : renderMidi(song)
      // Editing or navigating away invalidates any pending offline render.
      if (requested !== revision) return
      const link = document.createElement('a')
      url = URL.createObjectURL(blob)
      link.href = url
      const filename = song.title.replace(/[^\p{L}\p{N} _-]+/gu, '').trim() || 'Mi progresión'
      link.download = `${filename}.${format}`
      link.textContent = link.download
      // Keep a real link in case the browser requires another user gesture.
      downloads.replaceChildren('Archivo listo · ', link)
      link.click()
    } catch {
      if (requested === revision) downloads.textContent = 'No se pudo crear el archivo. Vuelve a intentarlo.'
    } finally {
      rendering = false
      enableActions()
    }
  }
  for (const format of formats) format.onclick = () => download(format.dataset.format!)

  update()
  return {
    stop,
    leave() { stop(); clearDownload() },
    spell(spelling: Spelling) {
      score.spell(spelling)
      update('spelling')
    },
  }
}
