import { family, roots, type PositionId, type Root } from '../data/chords/catalog.ts'
import { chordLabel, solfege } from '../lib/music/strings.ts'
import { check } from './ui.ts'

export function rootPicker(container: HTMLElement, choose: (root: Root) => void) {
  const buttons = roots.map(root => {
    const button = document.createElement('button')
    button.innerHTML = `<b>${root}</b><span>${solfege[root]}</span>`
    button.addEventListener('click', () => choose(root))
    container.append(button)
    return { root, button }
  })
  return (selected: Root) => {
    for (const { root, button } of buttons) {
      button.setAttribute('aria-pressed', String(selected === root))
    }
  }
}

export function positionPicker(container: HTMLElement, choose: (id: PositionId) => void) {
  let lastRoot: Root | undefined
  return (root: Root, selected: PositionId[], adding = false) => {
    if (lastRoot !== root) {
      container.replaceChildren()
      const isF = root === 'F'
      const label = isF ? 'F · Fa mayor' : `Acordes de ${solfege[root]}`
      container.setAttribute('aria-label', label)
      if (isF) container.innerHTML = `<span class="family-name">${label}</span>`
      for (const chord of family(root)) {
        const button = document.createElement('button')
        button.dataset.position = chord.id
        if (chord.variant) button.setAttribute('aria-label', chordLabel(chord))
        button.innerHTML = chord.variant
          ? `<span>${chord.variant}</span>${check}`
          : `<b>${chord.symbol}</b> <span>${chord.name}</span>${check}`
        button.addEventListener('click', () => choose(chord.id))
        container.append(button)
      }
      if (root === 'C' && !adding) {
        container.insertAdjacentHTML('beforeend', `<div class="string-key">
          <span><b>○</b> Al aire</span>
          <span><b>×</b> Se omite</span>
        </div>`)
      }
      lastRoot = root
    }
    const heading = container.querySelector('.family-name')
    if (heading) {
      const confirmedF = !adding && family(root).some(item => selected.includes(item.id))
      heading.textContent = confirmedF ? 'Posición' : 'F · Fa mayor'
    }
    for (const button of container.querySelectorAll('button')) {
      const chosen = selected.includes(button.dataset.position as PositionId)
      button.disabled = adding && chosen
      button.setAttribute('aria-pressed', String(chosen))
    }
  }
}
