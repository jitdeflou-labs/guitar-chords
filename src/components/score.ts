import type { Spelling } from '../data/chords/catalog.ts'
import { respell, splitSystem, type ScoreIssue } from '../lib/music/song.ts'
import { element } from './ui.ts'

// Each written line owns its text, including any unfinished bar. Only the
// selected system turns into a native editor. Its neighbours stay in place.
export function bindScore(onChange: (change: 'edit' | 'clear') => void, stop: () => void) {
  const sheet = element('#measures')
  const template = element<HTMLTemplateElement>('#system-template')
  const loop = element('#loop-song')
  const add = element<HTMLButtonElement>('#add-system')
  const clear = element<HTMLButtonElement>('#clear-score')
  const fields = () => [...sheet.querySelectorAll('textarea')]
  let active: HTMLTextAreaElement
  let steps: HTMLElement[] = []
  let undo: string[] | undefined

  function changed() {
    undo = undefined
    draw()
    onChange('edit')
  }

  function focus(field: HTMLTextAreaElement, from: number, to = from) {
    field.focus()
    field.setSelectionRange(from, to)
  }

  function draw() {
    let number = 0
    steps = []
    let last: HTMLElement | undefined
    for (const [index, field] of fields().entries()) {
      const staff = field.parentElement!.querySelector('.staff')!
      field.setAttribute('aria-label', `Sistema ${index + 1}`)
      field.removeAttribute('aria-invalid')
      const { measures, closed } = splitSystem(field.value)
      staff.replaceChildren()
      for (const { start, tokens } of measures) {
        const bar = document.createElement('div')
        bar.className = 'measure'
        const count = document.createElement('small')
        count.setAttribute('aria-hidden', 'true')
        count.textContent = String(++number)
        bar.append(count)
        const end = tokens.at(-1)?.to ?? start
        // The chords are a visual rendering of the keyboard-accessible field.
        bar.onclick = event => {
          if (loop.contains(event.target as Node)) return
          const note = tokens.find(token => token.from === Number((event.target as HTMLElement).dataset.from))
          focus(field, note?.from ?? end, note?.to ?? end)
        }
        for (const token of tokens) {
          const note = document.createElement('b')
          note.setAttribute('aria-hidden', 'true')
          note.textContent = token.chord?.symbol ?? token.text
          note.dataset.from = String(token.from)
          bar.append(note)
          steps.push(note)
        }
        if (!tokens.length) {
          const empty = document.createElement('span')
          empty.setAttribute('aria-hidden', 'true')
          empty.textContent = '+'
          bar.append(empty)
        }
        staff.append(bar)
        last = bar
      }
      if (!closed) last!.classList.add('unclosed')
    }
    last!.append(loop)
    add.disabled = number >= 64
    clear.classList.toggle('undo', !!undo)
    clear.title = undo ? 'Restaurar el cifrado' : 'Limpiar el cifrado'
    clear.querySelector('span')!.textContent = undo ? 'Deshacer' : 'Limpiar'
  }

  function insertLine(value: string, after?: HTMLElement) {
    const system = template.content.firstElementChild!.cloneNode(true) as HTMLElement
    const field = system.querySelector('textarea')!
    field.value = value
    if (after) after.after(system)
    else sheet.append(system)
    field.onfocus = () => {
      // Clear focuses the blank system. The first input is the actual edit.
      if (!undo) stop()
      active = field
    }
    const done = system.querySelector('button')!
    done.onpointerdown = event => event.preventDefault()
    done.onclick = () => { field.blur(); done.blur() }
    field.oninput = () => {
      // Enter and multiline paste use the same boundaries. Keep the caret
      // after the inserted text, before any suffix of the original system.
      const lines = field.value.split('\n')
      if (lines.length > 1) {
        const prefix = field.value.slice(0, field.selectionStart).split('\n')
        const offset = prefix.at(-1)!.length
        field.value = lines[0]!
        const inserted = [field]
        for (const line of lines.slice(1)) inserted.push(insertLine(line, inserted.at(-1)!.parentElement!))
        focus(inserted[prefix.length - 1]!, offset)
      }
      changed()
    }
    field.onkeydown = event => {
      if (event.isComposing) return
      if (event.key === 'Escape') field.blur()
      if (event.key === 'Backspace' && !field.value && sheet.childElementCount > 1) {
        event.preventDefault()
        const next = (system.previousElementSibling ?? system.nextElementSibling)!.querySelector('textarea')!
        system.remove()
        changed()
        focus(next, next.value.length)
      }
    }
    return field
  }

  active = insertLine('Am | F | C | G |')
  insertLine('Am | F | Dm E7 | Am |')
  draw()
  clear.onclick = () => {
    const previous = fields().map(field => field.value)
    const lines = undo ?? ['']
    undo = undo ? undefined : previous
    sheet.replaceChildren()
    for (const line of lines) insertLine(line)
    active = fields()[0]!
    draw()
    onChange('clear')
    sheet.scrollTop = 0
    if (undo) focus(active, 0)
  }
  add.onclick = () => {
    const field = insertLine('')
    changed()
    focus(field, 0)
    sheet.scrollTop = sheet.scrollHeight
  }
  for (const button of document.querySelectorAll<HTMLButtonElement>('#inserts .sign')) {
    button.onclick = () => {
      const sign = button.textContent!
      const start = active.selectionStart
      const end = active.selectionEnd
      // A selected chord must not disappear when inserting a sign.
      const offset = sign === '|' ? end : Math.min(start + 1, end)
      active.setRangeText(sign === '|' ? ' | ' : sign, offset, offset, 'end')
      focus(active, active.selectionEnd)
      changed()
    }
  }

  return {
    finish: () => active.blur(),
    text: () => fields().map(field => field.value).join('\n'),
    highlight(index: number) {
      sheet.querySelector('[aria-current]')?.removeAttribute('aria-current')
      const step = steps[index]
      if (!step) return
      step.setAttribute('aria-current', 'step')
      const bar = step.closest<HTMLElement>('.measure')!
      const rect = bar.getBoundingClientRect()
      const view = sheet.getBoundingClientRect()
      if (rect.top < view.top) sheet.scrollTop += rect.top - view.top - 4
      else if (rect.bottom > view.bottom) sheet.scrollTop += rect.bottom - view.bottom + 4
    },
    correct(issue: ScoreIssue, close: boolean) {
      const field = fields()[issue.system - 1]!
      if (close && issue.missingBar) {
        field.setRangeText(' |', issue.from, issue.to, 'end')
        changed()
        field.parentElement!.querySelector('.measure:last-child')!.scrollIntoView({ block: 'nearest' })
      } else {
        field.setAttribute('aria-invalid', 'true')
        focus(field, issue.from, issue.to)
      }
    },
    spell(spelling: Spelling) {
      undo = undo?.map(line => respell(line, spelling))
      for (const field of fields()) {
        const { selectionStart, selectionEnd } = field
        field.value = respell(field.value, spelling)
        field.setSelectionRange(selectionStart, selectionEnd)
      }
      draw()
    },
  }
}
