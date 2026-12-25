import { solfege } from '../data/chords/catalog.ts'
import type { Player } from '../lib/audio/player.ts'
import { TuningLoop } from '../lib/audio/tuning-loop.ts'
import { openFrequency, openString, strings, type StringNumber } from '../lib/music/strings.ts'
import { element } from './ui.ts'

export function bindTuner(player: Player) {
  const dialog = element<HTMLDialogElement>('#tuner')
  const board = element('#tuner-strings')
  const readout = element('#reference')
  const repeat = element('#repeat')
  const stop = element<HTMLButtonElement>('#stop-reference')
  const message = element('#tuner-status')
  const frequency = new Intl.NumberFormat('es-MX', { maximumFractionDigits: 2 })
  let pulse: number | undefined

  const loop = new TuningLoop(number => {
    player.play([{ note: openString(number), delay: 0 }], 'reference')
  })

  const buttons = strings.map((number, index) => {
    const { pitch, octave } = openString(number)
    const name = solfege(pitch)
    const button = document.createElement('button')
    button.dataset.string = String(number)
    button.innerHTML = `<span class="tuner-key"><b>${pitch}</b> ${name}</span>
      <i class="wire"></i><span class="string-number">${number}</span><span class="sr-only">.ª cuerda al aire, ${pitch}${octave}</span>`
    button.addEventListener('click', () => {
      clearPulse()
      loop.select(number)
      render()
    })
    button.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      buttons[index + (event.key === 'ArrowRight' ? 1 : -1)]?.focus()
    })
    board.append(button)
    return button
  })

  function render() {
    const number = loop.string
    repeat.setAttribute('aria-pressed', String(loop.repeating))
    stop.disabled = !number && !loop.repeating
    buttons.forEach((button, index) => {
      const current = strings[index] === number
      button.classList.toggle('current', current)
      button.setAttribute('aria-current', String(current))
    })
    if (!number) {
      readout.textContent = loop.repeating ? 'Toca una cuerda para empezar a repetir' : 'Elige una cuerda al aire'
      return
    }
    const { pitch, octave } = openString(number)
    const name = solfege(pitch) + (number === 6 ? ' grave' : number === 1 ? ' agudo' : '')
    const hz = frequency.format(openFrequency(number))
    readout.innerHTML = `<b>${pitch}${octave} · ${name}</b> <span>${number}.ª cuerda · ${hz} Hz</span>`
  }

  function clearPulse() {
    window.clearTimeout(pulse)
    for (const button of buttons) button.classList.remove('resonating')
  }

  function reset() {
    clearPulse()
    loop.reset()
    render()
  }

  function silence() {
    reset()
    player.stop()
    message.textContent = ''
  }

  repeat.addEventListener('click', () => {
    loop.toggle()
    render()
  })
  stop.addEventListener('click', silence)
  dialog.addEventListener('close', silence)

  return {
    dialog,
    open() {
      player.stop()
      reset()
      dialog.showModal()
      dialog.scrollTop = 0
    },
    silence,
    strike(number: StringNumber) {
      if (!dialog.open || number !== loop.string) return
      clearPulse()
      loop.struck(number)
      buttons[strings.indexOf(number)]!.classList.add('resonating')
      pulse = window.setTimeout(clearPulse, 330)
    },
    status(text: string, failed = false) {
      if (failed) reset()
      message.textContent = text
    },
  }
}
