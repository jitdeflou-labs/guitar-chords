import type { Spelling } from '../data/chords/catalog.ts'
import { playSong, renderMidi, renderWav } from '../lib/audio/composer.ts'
import { renderChart } from '../lib/chart.ts'
import { parseChart, respell, type Song } from '../lib/music/song.ts'
import { element } from './ui.ts'

const input = (id: string) => element<HTMLInputElement>(id)
const button = (id: string) => element<HTMLButtonElement>(id)

export function bindComposer() {
  const title = input('#song-title')
  const author = input('#song-author')
  const score = element<HTMLTextAreaElement>('#score')
  const tempo = input('#song-bpm')
  const slower = button('#song-slower')
  const faster = button('#song-faster')
  const strum = button('#strum-mode')
  const arp = button('#arp-mode')
  const play = button('#play-song')
  const repeat = button('#loop-song')
  const click = button('#song-click')
  const warning = element('#song-click-warning')
  const chart = element('#measures')
  const info = element('#song-info')
  const problem = element('#score-error')
  const status = element('#play-status')
  const downloads = element('#download-status')
  const formats = document.querySelectorAll<HTMLButtonElement>('#formats button')
  let mode: Song['mode'] = 'strum'
  let bars: Song['bars'] = []
  let repeating = false
  let audible = true
  let cancel: (() => void) | undefined
  let steps: HTMLElement[] = []
  let current = -1
  let rendering = false
  let revision = 0
  let url: string | undefined

  function snapshot(): Song {
    return {
      title: title.value.trim() || title.placeholder, author: author.value.trim(),
      bars, mode, bpm: tempo.valueAsNumber,
    }
  }

  function highlight(index: number) {
    steps[current]?.removeAttribute('aria-current')
    current = index
    const step = steps[current]
    if (!step) return
    status.textContent = ''
    step.setAttribute('aria-current', 'step')
    // Scroll only the chart, never the whole page or the editor.
    const row = step.closest('li')!
    if (row.offsetTop < chart.scrollTop) chart.scrollTop = row.offsetTop
    const bottom = row.offsetTop + row.offsetHeight
    if (bottom > chart.scrollTop + chart.clientHeight) chart.scrollTop = bottom - chart.clientHeight
  }

  function stop() {
    cancel?.()
    cancel = undefined
    highlight(-1)
    click.disabled = false
    click.setAttribute('aria-pressed', String(audible))
    warning.hidden = true
    play.classList.remove('running')
    element('#play-song span').textContent = 'Escuchar'
    status.textContent = ''
  }

  function drawBars() {
    const rows = bars.map((bar, index) => {
      const row = document.createElement('li')
      const count = document.createElement('small')
      count.textContent = String(index + 1)
      row.append(count)
      for (const chord of bar) {
        const step = document.createElement('b')
        step.textContent = chord.symbol
        row.append(step)
      }
      return row
    })
    // Keep one control attached to the ending, including on partial systems.
    rows.at(-1)?.append(repeat)
    chart.replaceChildren(...rows)
    steps = [...chart.querySelectorAll('b')]
    chart.hidden = !bars.length
    highlight(current)
  }

  function clearDownload() {
    revision++
    if (url) URL.revokeObjectURL(url)
    url = undefined
    downloads.replaceChildren()
  }

  function enableActions() {
    play.disabled = !bars.length || !tempo.validity.valid
    for (const format of formats) format.disabled = play.disabled || rendering
  }

  function update(keepPlaying = false) {
    if (!keepPlaying) stop()
    clearDownload()
    const result = parseChart(score.value)
    bars = 'bars' in result ? result.bars : []
    const valid = tempo.validity.valid
    problem.textContent = 'error' in result ? result.error : valid ? '' : 'Elige un tempo entero de 40 a 180 BPM.'
    score.setAttribute('aria-invalid', String(!bars.length))
    tempo.setAttribute('aria-invalid', String(!valid))
    slower.disabled = tempo.valueAsNumber <= 40
    faster.disabled = tempo.valueAsNumber >= 180
    strum.setAttribute('aria-pressed', String(mode === 'strum'))
    arp.setAttribute('aria-pressed', String(mode === 'arpeggio'))
    const duration = Math.round(240 * bars.length / tempo.valueAsNumber)
    const clock = `${Math.floor(duration / 60)}:${String(duration % 60).padStart(2, '0')}`
    info.textContent = valid && bars.length ? `${bars.length} × 4/4 · ${clock}` : '4/4'
    drawBars()
    enableActions()
  }

  title.oninput = author.oninput = clearDownload
  score.oninput = tempo.oninput = () => update()
  slower.onclick = () => { tempo.stepDown(); update() }
  faster.onclick = () => { tempo.stepUp(); update() }
  strum.onclick = () => { if (mode !== 'strum') { mode = 'strum'; update() } }
  arp.onclick = () => { if (mode !== 'arpeggio') { mode = 'arpeggio'; update() } }
  repeat.onclick = () => {
    repeating = !repeating
    repeat.setAttribute('aria-pressed', String(repeating))
    // Repetition changes the printed ending, but never an audio export.
    if (downloads.querySelector('a[download$=".pdf"]')) clearDownload()
  }
  click.onclick = () => {
    audible = !audible
    click.setAttribute('aria-pressed', String(audible))
  }
  for (const insert of document.querySelectorAll<HTMLButtonElement>('#inserts button')) {
    insert.onclick = () => {
      score.focus()
      const sign = insert.textContent!
      score.setRangeText(sign === '|' ? ' | ' : sign, score.selectionStart, score.selectionEnd, 'end')
      update()
    }
  }

  play.onclick = () => {
    if (cancel) return stop()
    play.classList.add('running')
    element('#play-song span').textContent = 'Detener'
    status.textContent = 'Preparando el sonido…'
    cancel = playSong(snapshot(), () => repeating, highlight, stop, () => {
      stop()
      status.textContent = 'No se pudo reproducir. Pulsa Escuchar para reintentar.'
    }, () => audible, () => {
      click.disabled = true
      click.setAttribute('aria-pressed', 'false')
      warning.hidden = false
    })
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
        : format === 'pdf' ? renderChart(song, repeating) : renderMidi(song)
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
      const text = respell(score.value, spelling)
      if (text === score.value) return
      const { selectionStart, selectionEnd } = score
      score.value = text
      score.setSelectionRange(selectionStart, selectionEnd)
      update(true)
    },
  }
}
