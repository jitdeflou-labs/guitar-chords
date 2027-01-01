import { stepsPerBar, stepsPerBeat } from '../lib/music/drums.ts'
import { exercises, nextStrum, strumBar } from '../lib/music/strums.ts'
import { element } from './ui.ts'

const names = { down: 'Abajo', up: 'Arriba', air: 'Sin tocar', rest: 'Silencio' }
const prompts = {
  pulse: 'Baja en cada número. Sube sin tocar las cuerdas.',
  syncopation: 'En el 3, baja sin tocar. Vuelve a tocar al subir en el «y» de 3.',
  offbeat: 'Cuenta «1 y 2 y 3 y 4 y». Toca hacia arriba en cada «y».',
  empty: 'Toca una casilla para añadir el primer rasgueo.',
  custom: 'Silencia Guitarra para practicar con la batería.',
}
const symbols = { down: '↓', up: '↑', air: '·', rest: '×' }

export function bindStrums(changed: () => void, redraw: () => void, pin: () => number) {
  const preset = element<HTMLSelectElement>('#strum-preset')
  const guitar = element<HTMLButtonElement>('#guitar-mix')
  const eighths = element<HTMLButtonElement>('#eighths')
  const sixteenths = element<HTMLButtonElement>('#sixteenths')
  const tip = element('#lab-tip')
  let pattern = strumBar('syncopation')
  let tail = Array.from({ length: 3 }, () => strumBar('syncopation')).flat()
  let audible = true
  let coarse = true

  function resize(size: number) {
    if (size === pattern.length) return
    const all = pattern.concat(tail)
    pattern = all.slice(0, size)
    tail = all.slice(size)
  }

  function change() {
    changed()
    redraw()
  }
  // A native picker may stay open across a bar change.
  preset.onpointerdown = () => { pin() }
  preset.onkeydown = event => { if (event.key !== 'Tab') pin() }
  preset.onchange = () => {
    const name = preset.value as keyof typeof exercises
    if (!Object.hasOwn(exercises, name)) return
    pattern.splice(pin() * stepsPerBar, stepsPerBar, ...strumBar(name))
    change()
  }
  guitar.onclick = () => {
    audible = !audible
    guitar.setAttribute('aria-pressed', String(audible))
    change()
  }
  eighths.onclick = () => { coarse = true; redraw() }
  sixteenths.onclick = () => { coarse = false; redraw() }

  function resolution(extraDrums: boolean) {
    const detailed = extraDrums || pattern.some((stroke, i) => i % 2 && stroke !== 'air')
    if (detailed) coarse = false
    eighths.disabled = detailed
    eighths.setAttribute('aria-pressed', String(coarse))
    sixteenths.setAttribute('aria-pressed', String(!coarse))
    return coarse
  }

  function draw(cells: HTMLButtonElement[], page: number) {
    const bar = pattern.slice(page * stepsPerBar, (page + 1) * stepsPerBar)
    const match = (Object.keys(exercises) as (keyof typeof exercises)[])
      .find(key => strumBar(key).every((stroke, i) => bar[i] === stroke))
    preset.value = match ?? 'custom'
    const prompt = eighths.disabled
      ? 'Hay pasos en «e» o «a». Déjalos vacíos en ambas pistas para volver a 1/8.'
      : audible ? prompts[match ?? 'custom'] : 'Sigue las flechas y toca tú. Pulsa Guitarra para volver a oírla.'
    if (tip.textContent !== prompt) tip.textContent = prompt
    cells.forEach((cell, i) => {
      const stroke = bar[i]!
      cell.dataset.stroke = stroke
      cell.textContent = stroke === 'air' && i % 2 === 0 ? (i % stepsPerBeat ? '↑' : '↓') : symbols[stroke]
      const step = coarse && i % 2 === 0 ? `${i / 2 + 1} de 8` : `${i + 1} de 16`
      cell.setAttribute('aria-label', `Guitarra, compás ${page + 1}, paso ${step}, ${names[stroke]}`)
    })
  }

  return {
    resize, draw, resolution,
    guitar: () => audible,
    pattern: () => pattern,
    edit(step: number) {
      pattern[step] = nextStrum(pattern[step]!, step)
      change()
    },
  }
}
