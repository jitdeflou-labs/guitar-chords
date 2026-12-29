import { startDrumLoop, type Phase } from '../lib/audio/drum-loop.ts'
import { strike } from '../lib/audio/drums.ts'
import { audioContext } from '../lib/audio/samples.ts'
import { newPattern, stepsPerBar, stepsPerBeat, type Drum, type DrumPattern } from '../lib/music/drums.ts'
import { element } from './ui.ts'

type Transport = {
  bpm: () => number
  click: () => boolean
  lock: (busy: boolean) => void
  stop: (keepTake?: boolean) => void
  changed: () => void
}

function bindPads(hit: (id: Drum) => void) {
  const pads = new Map<Drum, HTMLButtonElement>()
  const timers = new Map<Drum, number>()
  for (const pad of document.querySelectorAll<HTMLButtonElement>('[data-drum]')) {
    const id = pad.dataset.drum as Drum
    pads.set(id, pad)
    if (pad.classList.contains('head')) {
      for (let i = 0; i < 8; i++) {
        const lug = document.createElement('i')
        lug.style.setProperty('--angle', i * 45 + 'deg')
        pad.append(lug)
      }
    }
    // Accept every finger. A keyboard or assistive click has no pointerdown.
    pad.onpointerdown = event => {
      if (event.button !== 0) return
      event.preventDefault()
      hit(id)
    }
    // Some touch browsers allow resuming Web Audio only on release.
    pad.onpointerup = () => {
      try {
        const context = audioContext()
        if (context.state !== 'running') void context.resume().catch(() => {})
      } catch { /* The pad already reported the failed attack. */ }
    }
    pad.onclick = event => { if (!event.detail) hit(id) }
    pad.oncontextmenu = event => event.preventDefault()
  }
  return (id: Drum) => {
    const pad = pads.get(id)!
    window.clearTimeout(timers.get(id))
    pad.classList.add('hit')
    timers.set(id, window.setTimeout(() => pad.classList.remove('hit'), 105))
  }
}

function makeMeter() {
  const meter = element('.drum-meter')
  const cells: HTMLElement[] = []
  for (let beat = 1; beat <= 4; beat++) {
    const group = document.createElement('div')
    const row = document.createElement('span')
    for (let i = 0; i < stepsPerBeat; i++) {
      const cell = document.createElement('i')
      row.append(cell)
      cells.push(cell)
    }
    group.append(String(beat), row)
    meter.append(group)
  }
  return (pattern?: DrumPattern, step = -1) => {
    const current = step % stepsPerBar
    const start = step - current
    cells.forEach((cell, i) => {
      cell.classList.toggle('note', !!pattern?.[start + i]?.length)
      cell.classList.toggle('now', current === i)
    })
    Array.from(meter.children).forEach((group, i) =>
      group.classList.toggle('beat', Math.floor(current / stepsPerBeat) === i))
  }
}

export function bindDrums(transport: Transport) {
  const button = (id: string) => element<HTMLButtonElement>(id)
  const section = element('.drums')
  const panel = element('#kit-panel')
  const toggle = button('#toggle-kit')
  const record = button('#record-loop')
  const play = button('#play-drums')
  const stop = button('#stop-drums')
  const erase = button('#erase-loop')
  const mix = button('#drum-mix')
  const status = element('#drum-status')
  const lengths = document.querySelectorAll<HTMLButtonElement>('.take-settings [data-bars]')
  const voices = new Set<AudioBufferSourceNode>()
  const meter = makeMeter()
  let valid = true
  let bars = 1
  let pattern: DrumPattern | undefined
  let removed: DrumPattern | undefined
  let session: ReturnType<typeof startDrumLoop> | undefined
  let taking = false
  let following = false
  let mixed = true

  function report(text: string) {
    if (status.textContent !== text) status.textContent = text
  }

  const flash = bindPads(id => {
    try {
      const context = audioContext()
      if (context.state !== 'running') {
        void context.resume().catch(() => report('Activa el sonido e inténtalo de nuevo.'))
      }
      session?.capture(id)
      flash(id)
      strike(context.destination, id, context.currentTime, voices)
    } catch {
      report('No se pudo tocar la batería. Vuelve a intentarlo.')
    }
  })

  function controls() {
    const busy = !!session || following
    record.disabled = !valid || taking
    play.disabled = !valid || !pattern || busy
    stop.disabled = !busy
    erase.disabled = taking || !(pattern || removed)
    erase.classList.toggle('undo', !!removed)
    element('#erase-loop span').textContent = removed ? 'Deshacer' : 'Borrar'
    mix.hidden = !pattern
    mix.disabled = taking
    mix.setAttribute('aria-checked', String(!!pattern && mixed))
    toggle.disabled = taking
    for (const length of lengths) {
      length.disabled = taking
      length.setAttribute('aria-pressed', String(Number(length.dataset.bars) === bars))
    }
  }

  function idle(message = '') {
    delete section.dataset.phase
    meter(pattern)
    controls()
    const size = (pattern?.length ?? 0) / stepsPerBar
    report(message || (pattern
      ? `Ritmo de ${size === 1 ? '1 compás' : size + ' compases'}. Pulsa Bucle para escucharlo.`
      : 'Toca las piezas o pulsa Grabar. Entra después de cuatro pulsos.'))
  }

  function paint(phase: Phase, step: number, data: DrumPattern) {
    section.dataset.phase = phase
    meter(phase === 'count' ? undefined : data, step)
    if (phase === 'count') return report('Precuenta · Entra después del 4')
    const bar = Math.floor(step / stepsPerBar) + 1
    const action = phase === 'record' ? 'Grabando' : following ? 'Con el cifrado' : 'En bucle'
    report(`${action} · Compás ${bar} de ${data.length / stepsPerBar}`)
    if (phase === 'loop') for (const drum of data[step]!) flash(drum)
  }

  function start(recording: boolean) {
    transport.stop()
    const data = recording ? newPattern(bars) : pattern!
    taking = recording
    transport.lock(taking)
    report('Preparando el sonido…')
    function finish(message: string) {
      session = undefined
      taking = false
      transport.lock(false)
      idle(message)
    }
    try {
      session = startDrumLoop(data, recording, transport.bpm(), {
        click: transport.click, finish,
        paint: (phase, step) => paint(phase, step, data),
        commit() {
          pattern = data
          removed = undefined
          taking = false
          transport.changed()
          transport.lock(false)
          controls()
        },
      })
      controls()
    } catch {
      finish('No se pudo iniciar la batería. Vuelve a intentarlo.')
    }
  }

  for (const length of lengths) length.onclick = () => {
    bars = Number(length.dataset.bars)
    controls()
  }
  toggle.onclick = () => {
    panel.hidden = !panel.hidden
    toggle.setAttribute('aria-expanded', String(!panel.hidden))
    if (panel.hidden && session) transport.stop()
  }
  record.onclick = () => start(true)
  play.onclick = () => start(false)
  stop.onclick = () => transport.stop(true)
  mix.onclick = () => {
    transport.stop()
    mixed = !mixed
    transport.changed()
    controls()
  }
  erase.onclick = () => {
    transport.stop()
    const previous = pattern
    pattern = removed
    removed = previous
    transport.changed()
    idle()
  }

  idle()
  return {
    pattern: () => mixed ? pattern : undefined,
    isRecording: () => taking,
    update(isValid: boolean) {
      valid = isValid
      controls()
    },
    follow(step: number) {
      if (!pattern) return
      if (!following) {
        following = true
        controls()
      }
      paint('loop', step, pattern)
    },
    stop(keepTake: boolean) {
      for (const voice of voices) voice.stop()
      voices.clear()
      session?.stop(keepTake)
      if (following) {
        following = false
        idle()
      }
    },
  }
}
