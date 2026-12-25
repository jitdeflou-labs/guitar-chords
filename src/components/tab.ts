import { position, positions, type PositionId } from '../data/chords/catalog.ts'
import { suggestionFor } from '../data/chords/practice.ts'
import { chordLabel, stringAt, strings } from '../lib/music/strings.ts'
import type { Practice } from '../lib/practice.ts'
import { element } from './ui.ts'

const scroll = element('#tab-scroll')
const table = element<HTMLTableElement>('#tab')
const actions = element('#compare-actions')
const practice = element('#practice')
const add = element<HTMLButtonElement>('#add-chord')
const suggestion = element('#suggestion')
const compare = element('#compare')
const navigation = element('#tab-navigation')
const earlier = element<HTMLButtonElement>('#earlier')
const later = element<HTMLButtonElement>('#later')
const range = element('#column-range')
let columnWidth = 0
let visible = 1
let count = 1
let minimum = 0

function columnButton(id: PositionId, active: boolean) {
  const chord = position(id)
  return `<button data-select="${id}" aria-pressed="${active}">
    <b>${chord.symbol}</b> <span>${chord.name}</span>
    ${chord.variant ? `<small>${chord.variant}</small>` : ''}
  </button>`
}

export function drawTab(state: Practice) {
  const { comparing, columns, active } = state
  compare.setAttribute('aria-pressed', String(comparing))
  actions.hidden = !comparing
  practice.hidden = !comparing
  table.classList.toggle('multiple', comparing)
  count = columns.length
  minimum = columns.some(id => position(id).variant) ? 6.6 : 5.45

  function cell(id: PositionId) {
    return id === active ? ' class="active"' : ''
  }
  const headers = columns.map(id =>
    `<th scope="col"${cell(id)}>${comparing ? columnButton(id, id === active) : 'Traste'}</th>`,
  )
  const rows = [...strings].reverse().map(number => {
    const frets = columns.map(id => {
      const item = stringAt(position(id), number)
      const marker = item.fret === null
        ? '<span class="sr-only">Se omite</span>'
        : `<b>${item.fret}</b>`
      return `<td${cell(id)} data-column="${id}">${marker}</td>`
    })
    return `<tr data-string="${number}"><th scope="row">${number}.ª</th>${frets.join('')}</tr>`
  })
  const remove = columns.map(id =>
    `<td><button data-remove="${id}" aria-label="Quitar ${chordLabel(position(id))}">×</button></td>`,
  )
  table.innerHTML = `
    <caption class="sr-only">${comparing ? 'Acordes en comparación' : chordLabel(position(active))}</caption>
    <thead><tr><th scope="col">Cuerda</th>${headers.join('')}</tr></thead>
    <tbody>${rows.join('')}</tbody>
    ${columns.length > 1 ? `<tfoot><tr><th scope="row"><span class="sr-only">Quitar</span></th>${remove.join('')}</tr></tfoot>` : ''}`

  if (comparing) {
    const next = suggestionFor(active, columns)
    add.hidden = columns.length === positions.length
    suggestion.innerHTML = next
      ? `<button class="quiet" data-select="${next.to}">Prueba ${chordLabel(position(next.to))}</button>
        <p>${next.tip}</p>` : ''
  }
  if (state.tabVisible) revealColumn()
}

// Move the highlight in place so playback never steals focus or rebuilds the table.
export function highlightColumn(id: PositionId) {
  for (const button of table.querySelectorAll<HTMLButtonElement>('thead [data-select]')) {
    const selected = button.dataset.select === id
    button.setAttribute('aria-pressed', String(selected))
    button.closest('th')!.classList.toggle('active', selected)
  }
  for (const cell of table.querySelectorAll<HTMLTableCellElement>('td[data-column]')) {
    cell.classList.toggle('active', cell.dataset.column === id)
  }
  revealColumn()
}

function updateRange() {
  if (navigation.hidden) return
  const start = Math.max(0, Math.min(count - visible, Math.round(scroll.scrollLeft / columnWidth)))
  const end = start + visible
  range.textContent = visible === 1 ? `${end} de ${count}` : `${start + 1}–${end} de ${count}`
  earlier.disabled = start <= 0
  later.disabled = end >= count
}

// Fit a whole number of columns beside the pinned string labels.
export function revealColumn() {
  const current = table.querySelector<HTMLTableCellElement>('thead th.active')
  const first = table.querySelector<HTMLTableCellElement>('thead th')
  if (!current || !first || !scroll.clientWidth) return
  const rail = first.getBoundingClientRect().width
  const available = scroll.getBoundingClientRect().width - rail
  const rem = parseFloat(getComputedStyle(document.documentElement).fontSize)
  visible = Math.max(1, Math.min(count, Math.floor(available / (rem * minimum))))
  columnWidth = available / visible
  table.style.width = visible === count ? '100%' : `${rail + count * columnWidth}px`
  navigation.hidden = visible === count
  const index = current.cellIndex - 1
  const start = Math.round(scroll.scrollLeft / columnWidth)
  const target = Math.min(index, Math.max(start, index - visible + 1))
  scroll.scrollLeft = target * columnWidth
  updateRange()
}

export function bindTab(select: (id: PositionId) => void, remove: (id: PositionId) => void) {
  new ResizeObserver(revealColumn).observe(scroll)
  scroll.addEventListener('scroll', updateRange)
  earlier.addEventListener('click', () => { scroll.scrollLeft -= visible * columnWidth })
  later.addEventListener('click', () => { scroll.scrollLeft += visible * columnWidth })
  function focusActive() {
    table.querySelector<HTMLButtonElement>('[aria-pressed="true"]')?.focus({ preventScroll: true })
    revealColumn()
  }
  table.addEventListener('keydown', event => {
    if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
    const row = (event.target as HTMLElement).closest('tr')
    if (!row) return
    const buttons = [...row.querySelectorAll('button')]
    const index = buttons.findIndex(button => button === event.target)
    if (index < 0) return
    event.preventDefault()
    buttons[index + (event.key === 'ArrowRight' ? 1 : -1)]?.focus()
  })
  table.addEventListener('click', event => {
    if (!table.classList.contains('multiple') || !(event.target instanceof Element)) return
    const button = event.target.closest('button')
    const column = event.target.closest('td')?.dataset.column
    const id = button?.dataset.select ?? column
    if (id) select(id as PositionId)
    else if (button?.dataset.remove) remove(button.dataset.remove as PositionId)
    else return
    focusActive()
  })
  suggestion.addEventListener('click', event => {
    if (!(event.target instanceof HTMLButtonElement)) return
    select(event.target.dataset.select as PositionId)
    focusActive()
  })
}
