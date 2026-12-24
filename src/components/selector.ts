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
  let lastRoot: Root | undefined
  return (root: Root, selected: PositionId[], adding = false) => {
    if (lastRoot !== root) {
      container.replaceChildren()
      container.setAttribute('aria-label', `Acordes de ${solfege[root]}`)
      for (const chord of family(root)) {
        const button = document.createElement('button')
        button.dataset.position = chord.id
        button.innerHTML = `<b>${chord.symbol}</b> <span>${chord.name}</span>${check}`
        button.addEventListener('click', () => choose(chord.id))
        container.append(button)
      }
      lastRoot = root
    }
    for (const button of container.querySelectorAll('button')) {
      const chosen = selected.includes(button.dataset.position as PositionId)
      button.disabled = adding && chosen
      button.setAttribute('aria-pressed', String(chosen))
    }
  }
}
