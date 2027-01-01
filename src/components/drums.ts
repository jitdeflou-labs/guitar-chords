import { startDrumLoop, type DrumMode, type Phase } from '../lib/audio/drum-loop.ts'
import { strike, type UpdateDrum } from '../lib/audio/drums.ts'
import { audioContext } from '../lib/audio/samples.ts'
import { hasHits, newPattern, setHit, stepsPerBar, stepsPerBeat, type Drum, type DrumPattern } from '../lib/music/drums.ts'
import { bindSequencer } from './sequencer.ts'
import { element } from './ui.ts'

type Transport = {
  bpm: () => number
  click: () => boolean
  lock: (busy: boolean) => void
  stop: (keepTake?: boolean) => void
  changed: () => void
  inMix: () => boolean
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
  return (pattern?: DrumPattern, step = -1, page = 0) => {
    const current = step % stepsPerBar
    const start = step < 0 ? page * stepsPerBar : step - current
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
  const kitMix = button('#kit-mix')
  const overdub = button('#overdub')
  const single = button('#single-take')
  const stepPlay = button('#step-play')
  const status = element('#drum-status')
  const lengths = document.querySelectorAll<HTMLButtonElement>('.take-settings [data-bars]')
  const voices = new Set<AudioBufferSourceNode>()
  const meter = makeMeter()
  const sequencer = bindSequencer(editStep, page => {
    if (!session && !updateMix) meter(pattern, -1, page)
  }, transport.changed)
  let lab = false
  let valid = true
  let layered = true
  let bars = 1
  // The selected range shares its slots with the full four bars. Shortening
  // the loop can hide later notes without deleting them.
  let track = newPattern(4)
  let pattern: DrumPattern = track.slice(0, stepsPerBar)
  let draft: DrumPattern | undefined
  let removed: { track: DrumPattern, bars: number } | undefined
  let session: ReturnType<typeof startDrumLoop> | undefined
  let taking = false
  let updateMix: UpdateDrum | undefined
  let mixed = true
  let current = -1

  function report(text: string) {
    if (status.textContent !== text) status.textContent = text
  }

  function instructions() {
    return layered
      ? 'Tras cuatro pulsos, suma golpes en cada vuelta hasta pulsar Detener.'
      : 'Tras cuatro pulsos, graba una sola vuelta para sustituir el ritmo.'
  }

  function playPad(id: Drum) {
    try {
      const context = audioContext()
      if (context.state !== 'running') {
        void context.resume().catch(() => report('Activa el sonido e inténtalo de nuevo.'))
      }
      const step = session?.capture(id)
      strike(context.destination, id, context.currentTime, voices)
      if (step !== undefined) noteChanged(id, step)
      flash(id)
    } catch {
      report('No se pudo tocar la batería. Vuelve a intentarlo.')
    }
  }
  const flash = bindPads(playPad)

  function noteChanged(id: Drum, step: number) {
    const data = draft ?? pattern
    sequencer.refresh(id, step)
    if (section.dataset.phase !== 'count') meter(data, current, sequencer.page())
    if (!draft) {
      removed = undefined
      transport.changed()
      controls()
    }
  }

  function editStep(id: Drum, step: number) {
    const update = session?.update ?? updateMix
    if (!update && !transport.inMix()) transport.stop()
    const data = draft ?? pattern
    const enabled = !data[step]!.includes(id)
    setHit(data, id, step, enabled)
    update?.(step, id, enabled)
    noteChanged(id, step)
    if (!update && !transport.inMix()) {
      report(instructions())
      if (enabled) playPad(id)
    }
  }

  function controls() {
    const busy = !!session || !!updateMix
    const filled = hasHits(pattern)
    record.disabled = !valid || taking
    record.setAttribute('aria-pressed', String(taking))
    overdub.disabled = single.disabled = taking
    overdub.setAttribute('aria-pressed', String(layered))
    single.setAttribute('aria-pressed', String(!layered))
    play.disabled = !valid || !filled || busy
    stop.disabled = !busy
    const canStop = !!session || (!lab && !!updateMix)
    stepPlay.disabled = !canStop && play.disabled
    stepPlay.classList.toggle('running', canStop)
    stepPlay.setAttribute('aria-label', canStop ? 'Detener batería desde el secuenciador' : 'Bucle de solo batería')
    element('#step-play span').textContent = canStop ? 'Detener' : lab ? 'Solo batería' : 'Bucle'
    erase.disabled = taking || !(hasHits(track) || removed)
    erase.classList.toggle('undo', !!removed)
    element('#erase-loop span').textContent = removed ? 'Deshacer' : 'Borrar'
    mix.hidden = !filled
    mix.disabled = kitMix.disabled = taking
    kitMix.setAttribute('aria-pressed', String(mixed))
    mix.setAttribute('aria-checked', String(filled && mixed))
    toggle.disabled = taking
    for (const length of lengths) {
      length.disabled = busy
      length.setAttribute('aria-pressed', String(Number(length.dataset.bars) === bars))
    }
  }

  function idle(message = '') {
    delete section.dataset.phase
    current = -1
    sequencer.move(-1)
    sequencer.show(pattern)
    meter(pattern, -1, sequencer.page())
    controls()
    report(message || instructions())
  }

  function paint(phase: Phase, step: number, data: DrumPattern, pass = 1) {
    section.dataset.phase = phase
    current = phase === 'count' ? -1 : step
    sequencer.move(current)
    meter(phase === 'count' ? undefined : data, step)
    if (phase === 'count') return report('Precuenta · Entra después del 4')
    const bar = Math.floor(step / stepsPerBar) + 1
    const action = phase === 'record'
      ? layered ? 'Grabando · Vuelta ' + pass : 'Grabando'
      : updateMix ? 'Con el cifrado' : 'En bucle'
    report(`${action} · Compás ${bar} de ${data.length / stepsPerBar}`)
    if ((phase === 'loop' || layered) && (!updateMix || mixed)) {
      for (const drum of data[step]!) flash(drum)
    }
  }

  function start(mode: DrumMode) {
    transport.stop()
    // A replacement is provisional until a non-empty take is confirmed.
    // Overdubs and step edits work on the same live slots as playback.
    draft = mode === 'take' ? newPattern(bars) : undefined
    const data = draft ?? pattern
    sequencer.show(data)
    taking = mode !== 'loop'
    transport.lock(taking)
    report('Preparando el sonido…')
    function finish(message: string) {
      session = undefined
      draft = undefined
      taking = false
      transport.lock(false)
      idle(message)
    }
    try {
      session = startDrumLoop(data, mode, transport.bpm(), {
        click: transport.click, finish,
        paint: (phase, step, pass) => paint(phase, step, data, pass),
        commit() {
          if (!draft) return
          pattern = draft
          track = [...pattern, ...newPattern(4 - bars)]
          draft = undefined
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
    const value = Number(length.dataset.bars)
    if (bars === value) return
    transport.stop()
    bars = value
    pattern = track.slice(0, bars * stepsPerBar)
    idle()
    transport.changed()
  }
  function setLayered(enabled: boolean) {
    layered = enabled
    if (session || updateMix) controls()
    else idle()
  }
  overdub.onclick = () => setLayered(true)
  single.onclick = () => setLayered(false)
  toggle.onclick = () => {
    panel.hidden = !panel.hidden
    toggle.setAttribute('aria-expanded', String(!panel.hidden))
    if (panel.hidden && session) transport.stop()
  }
  record.onclick = () => start(layered ? 'overdub' : 'take')
  play.onclick = () => start('loop')
  stop.onclick = () => transport.stop(true)
  stepPlay.onclick = () => session || updateMix ? transport.stop(true) : start('loop')
  mix.onclick = kitMix.onclick = () => {
    if (!transport.inMix()) transport.stop()
    mixed = !mixed
    transport.changed()
    controls()
  }
  erase.onclick = () => {
    transport.stop()
    if (removed) {
      bars = removed.bars
      track = removed.track
      removed = undefined
    } else {
      removed = { track, bars }
      track = newPattern(4)
    }
    pattern = track.slice(0, bars * stepsPerBar)
    idle()
    transport.changed()
  }

  idle()
  return {
    strums: sequencer.strums,
    mixed: () => mixed,
    pattern: (live = false) => live || (mixed && hasHits(pattern)) ? pattern : undefined,
    isRecording: () => taking,
    update(isValid: boolean, enabled: boolean) {
      valid = isValid
      if (enabled !== lab) {
        lab = enabled
        sequencer.setLab(lab)
        if (lab) {
          panel.hidden = false
          toggle.setAttribute('aria-expanded', 'true')
        }
      }
      controls()
    },
    follow(step: number, update: UpdateDrum) {
      if (!updateMix) {
        updateMix = update
        controls()
      }
      paint('loop', step, pattern)
    },
    stop(keepTake: boolean) {
      for (const voice of voices) voice.stop()
      voices.clear()
      session?.stop(keepTake)
      if (updateMix) {
        updateMix = undefined
        idle()
      }
    },
  }
}
