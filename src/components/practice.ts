import { position, type PositionId } from '../data/chords/catalog.ts'
import type { Player } from '../lib/audio/player.ts'
import type { Practice } from '../lib/practice.ts'
import { element } from './ui.ts'

export function bindPractice(
  player: Player,
  state: Practice,
  follow: (id: PositionId) => void,
  refresh: () => void,
) {
  const panel = element('#practice')
  const play = element('#play-loop')
  const label = element('#play-loop span')
  const click = element<HTMLButtonElement>('#click-toggle')
  const warning = element('#click-warning')
  const tempo = element<HTMLInputElement>('#tempo')
  const speed = element('#speed')
  const slower = element<HTMLButtonElement>('#slower')
  const faster = element<HTMLButtonElement>('#faster')
  const beats = [...panel.querySelectorAll('#beats b')]
  const status = element('#bar-status')
  const idle = status.textContent
  let audible = true
  let activeColumn: number | undefined

  function showBar() {
    if (activeColumn === undefined) return
    const { columns } = state
    const current = position(columns[activeColumn]!).symbol
    const next = position(columns[(activeColumn + 1) % columns.length]!).symbol
    status.innerHTML = columns.length === 1
      ? `<b>${current}</b> · Repite cada 4 pulsos`
      : `${activeColumn + 1}/${columns.length} · <b>${current}</b> · Sigue <b>${next}</b>`
  }

  function updateTempo() {
    speed.textContent = tempo.value
    tempo.setAttribute('aria-valuetext', `${tempo.value} pulsos por minuto`)
    slower.disabled = tempo.value === tempo.min
    faster.disabled = tempo.value === tempo.max
    player.loop?.setTempo(tempo.valueAsNumber)
  }
  tempo.addEventListener('input', updateTempo)
  slower.addEventListener('click', () => { tempo.stepDown(); updateTempo() })
  faster.addEventListener('click', () => { tempo.stepUp(); updateTempo() })
  updateTempo()

  click.addEventListener('click', () => {
    audible = !audible
    click.setAttribute('aria-pressed', String(audible))
    player.loop?.setClick(audible)
  })

  play.addEventListener('click', () => {
    if (player.loop) return player.stop()
    if (!state.comparing || !state.columns.length) return
    const columns = [...state.columns]
    panel.classList.add('running')
    label.textContent = 'Detener'
    status.textContent = 'Preparando el sonido…'
    player.startLoop(columns, {
      bpm: tempo.valueAsNumber,
      click: audible,
      beat(column, pulse) {
        beats.forEach((beat, index) => beat.classList.toggle('active', index === pulse))
        if (pulse !== 0) return
        activeColumn = column
        follow(columns[column]!)
        showBar()
      },
      clickUnavailable() {
        click.disabled = true
        click.setAttribute('aria-pressed', 'false')
        warning.hidden = false
      },
      finish(failed) {
        activeColumn = undefined
        panel.classList.remove('running')
        label.textContent = 'Practicar'
        status.textContent = failed ? 'No se pudo iniciar. Pulsa Practicar para reintentar.' : idle
        click.disabled = false
        click.setAttribute('aria-pressed', String(audible))
        warning.hidden = true
        beats.forEach(beat => beat.classList.remove('active'))
        refresh()
      },
    })
  })
  return showBar
}
