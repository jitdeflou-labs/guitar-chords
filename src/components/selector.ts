import { family, roots, rootSymbol, solfege, type PositionId, type Root } from '../data/chords/catalog.ts'
import { check } from './ui.ts'

export function rootPicker(container: HTMLElement, choose: (root: Root) => void) {
  const buttons = roots.map(root => {
    const button = document.createElement('button')
    button.dataset.root = root
    button.addEventListener('click', () => choose(root))
    container.append(button)
    return { root, button, label: '' }
  })
  return (selected: Root) => {
    for (const item of buttons) {
      const { root, button } = item
      const label = rootSymbol(root)
      if (item.label !== label) {
        button.innerHTML = `<b>${label}</b><span>${solfege(label)}</span>`
        item.label = label
      }
      button.setAttribute('aria-pressed', String(selected === root))
    }
  }
}

export function positionPicker(container: HTMLElement, choose: (id: PositionId) => void) {
  const buttons: HTMLButtonElement[] = []
  let lastLabel = ''
  return (root: Root, selected: PositionId[], adding = false) => {
    const label = rootSymbol(root)
    if (lastLabel !== label) {
      // Keep the focused variant in place as the practice loop changes roots.
      const chords = family(root)
      container.setAttribute('aria-label', `Acordes de ${solfege(label)}`)
      for (const [index, chord] of chords.entries()) {
        const button = buttons[index] ?? document.createElement('button')
        button.dataset.position = chord.id
        button.innerHTML = `<b>${chord.symbol}</b> <span>${chord.name}</span>${check}`
        button.onclick = () => choose(chord.id)
        if (!buttons[index]) {
          buttons.push(button)
          container.append(button)
        }
      }
      while (buttons.length > chords.length) buttons.pop()?.remove()
      lastLabel = label
    }
    for (const button of buttons) {
      const chosen = selected.includes(button.dataset.position as PositionId)
      button.disabled = adding && chosen
      button.setAttribute('aria-pressed', String(chosen))
    }
  }
}
