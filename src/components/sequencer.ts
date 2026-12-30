import { percussion, stepsPerBar, stepsPerBeat, type Drum, type DrumPattern } from '../lib/music/drums.ts'
import { element } from './ui.ts'

const tracks: Record<Drum, [string, string]> = {
  kick: ['Kick', 'Bombo'],
  snare: ['Snare', 'Tarola'],
  hat: ['Hi-hat', 'Hi-hat cerrado'],
  tom1: ['Tom 1', 'Tom 1'],
  tom2: ['Tom 2', 'Tom 2'],
  crashL: ['Crash I', 'Crash izquierdo'],
  crashR: ['Crash D', 'Crash derecho'],
}

export function bindSequencer(edit: (drum: Drum, step: number) => void, selectBar: (page: number) => void) {
  const grid = element('#step-grid')
  const navigation = element('#step-bars')
  const pages = element('#step-pages')
  const follow = element<HTMLInputElement>('#step-follow')
  const columns: HTMLElement[][] = Array.from({ length: stepsPerBar }, () => [])
  const ids = Object.keys(tracks) as Drum[]
  const rows = ids.map(() => [] as HTMLButtonElement[])
  let pattern: DrumPattern
  let page = 0
  let cursor = -1
  let focus: HTMLButtonElement | undefined

  function select(index: number) {
    mark(cursor, false)
    page = index
    follow.checked = false
    draw()
    selectBar(page)
  }

  const selectors = Array.from({ length: 4 }, (_, index) => {
    const button = document.createElement('button')
    button.textContent = String(index + 1)
    button.setAttribute('aria-label', 'Compás ' + (index + 1))
    button.onclick = () => select(index)
    pages.append(button)
    return button
  })

  function focusCell(button: HTMLButtonElement) {
    if (focus) focus.tabIndex = -1
    focus = button
    button.tabIndex = 0
  }

  function cell(drum: Drum, row: number, column: number) {
    const button = document.createElement('button')
    button.dataset.track = drum
    button.dataset.step = String(column + 1)
    button.tabIndex = -1
    button.onfocus = () => focusCell(button)
    // Pin the bar that received the press, even if it changed before release.
    // Scrolling from a cell cancels the click and leaves Follow untouched.
    let pressedPage = 0
    button.onpointerdown = () => { pressedPage = page }
    button.onclick = event => {
      if (cursor >= 0 && pattern.length > stepsPerBar && follow.checked) {
        if (event.detail && pressedPage !== page) select(pressedPage)
        else follow.checked = false
      }
      focusCell(button)
      edit(drum, page * stepsPerBar + column)
    }
    button.onkeydown = event => {
      if (event.ctrlKey || event.altKey || event.metaKey) return
      let x = column
      let y = row
      switch (event.key) {
        case 'ArrowLeft': x--; break
        case 'ArrowRight': x++; break
        case 'ArrowUp': y--; break
        case 'ArrowDown': y++; break
        case 'Home': x = 0; break
        case 'End': x = stepsPerBar - 1; break
        case ' ':
        case 'Enter':
          if (cursor >= 0 && pattern.length > stepsPerBar) follow.checked = false
          return
        default: return
      }
      event.preventDefault()
      if (pattern.length > stepsPerBar) follow.checked = false
      rows[y]?.[x]?.focus()
    }
    rows[row]!.push(button)
    columns[column]!.push(button)
    return button
  }

  // Two halves sit side by side on a tablet and stack on narrow screens.
  // The same 112 buttons keep their focus and identity through every pass.
  for (const offset of [0, stepsPerBar / 2]) {
    const half = document.createElement('div')
    half.className = 'step-half'
    const label = document.createElement('span')
    label.className = 'step-label'
    label.textContent = 'MIDI'
    half.append(label)
    for (let column = offset; column < offset + stepsPerBar / 2; column++) {
      const count = document.createElement('span')
      count.className = 'step-count'
      count.textContent = [String(1 + Math.floor(column / stepsPerBeat)), 'e', '&', 'a'][column % stepsPerBeat]!
      count.setAttribute('aria-hidden', 'true')
      half.append(count)
      columns[column]!.push(count)
    }
    ids.forEach((drum, row) => {
      const name = document.createElement('span')
      const note = document.createElement('small')
      name.className = 'step-label'
      name.dataset.track = drum
      note.textContent = String(percussion[drum])
      name.append(tracks[drum][0], note)
      half.append(name)
      for (let column = offset; column < offset + stepsPerBar / 2; column++) {
        half.append(cell(drum, row, column))
      }
    })
    grid.append(half)
  }
  focusCell(rows[0]![0]!)

  function mark(step: number, on: boolean) {
    if (step < 0 || Math.floor(step / stepsPerBar) !== page) return
    for (const node of columns[step % stepsPerBar]!) node.classList.toggle('now', on)
  }

  function draw() {
    const bars = pattern.length / stepsPerBar
    navigation.hidden = bars === 1
    selectors.forEach((button, i) => {
      button.hidden = i >= bars
      button.setAttribute('aria-pressed', String(i === page))
      button.classList.toggle('playing', i === Math.floor(cursor / stepsPerBar))
    })
    ids.forEach((drum, row) => {
      const [name, description] = tracks[drum]
      const voice = name === description ? name : name + ' · ' + description
      rows[row]!.forEach((button, column) => {
        const index = page * stepsPerBar + column
        button.setAttribute('aria-label', `${voice}, MIDI ${percussion[drum]}, compás ${page + 1}, paso ${column + 1} de ${stepsPerBar}`)
        button.setAttribute('aria-pressed', String(pattern[index]!.includes(drum)))
      })
    })
    mark(cursor, true)
  }

  function move(step: number) {
    mark(cursor, false)
    const previous = Math.floor(cursor / stepsPerBar)
    const bar = Math.floor(step / stepsPerBar)
    cursor = step
    if (step >= 0 && follow.checked && page !== bar) {
      page = bar
      draw()
    } else {
      if (bar !== previous) {
        selectors[previous]?.classList.remove('playing')
        selectors[bar]?.classList.add('playing')
      }
      mark(step, true)
    }
  }
  follow.onchange = () => move(cursor)

  return {
    move,
    page: () => page,
    show(data: DrumPattern) {
      pattern = data
      const bars = data.length / stepsPerBar
      if (page >= bars) page = 0
      if (bars === 1) follow.checked = true
      draw()
    },
    refresh(drum: Drum, step: number) {
      if (Math.floor(step / stepsPerBar) !== page) return
      const button = rows[ids.indexOf(drum)]![step % stepsPerBar]!
      button.setAttribute('aria-pressed', String(pattern[step]!.includes(drum)))
    },
  }
}
