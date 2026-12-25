import { family, roots, type PositionId, type Root } from '../data/chords/catalog.ts'
import { solfege } from '../lib/music/strings.ts'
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
  const buttons: HTMLButtonElement[] = []
  let lastRoot: Root | undefined
  return (root: Root, selected: PositionId[], adding = false) => {
    if (lastRoot !== root) {
      // Keep the focused variant in place as the practice loop changes roots.
      const chords = family(root)
      container.setAttribute('aria-label', `Acordes de ${solfege[root]}`)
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
      lastRoot = root
    }
    for (const button of buttons) {
      const chosen = selected.includes(button.dataset.position as PositionId)
      button.disabled = adding && chosen
      button.setAttribute('aria-pressed', String(chosen))
    }
  }
}
