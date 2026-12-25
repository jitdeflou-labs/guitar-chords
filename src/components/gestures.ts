import { crossing } from '../lib/music/performance.ts'
import { strings, type StringNumber } from '../lib/music/strings.ts'

type Swipe = {
  id: number
  x: number
  y: number
  time: number
  last: StringNumber
  started: boolean
  moved: boolean
}

type Touch = { number: StringNumber, delay: number }

export function bindStrings(
  box: HTMLElement,
  unlock: () => void,
  perform: (touches: Touch[], sweeping: boolean) => void,
) {
  let gesture: Swipe | undefined

  function hit(x: number) {
    const rect = box.getBoundingClientRect()
    const index = Math.floor((x - rect.left) * strings.length / rect.width)
    return strings[Math.max(0, Math.min(strings.length - 1, index))]!
  }

  function tap(number: StringNumber) {
    perform([{ number, delay: 0 }], false)
  }

  function move(event: PointerEvent) {
    if (!gesture || event.pointerId !== gesture.id) return
    const dx = Math.abs(event.clientX - gesture.x)
    const dy = Math.abs(event.clientY - gesture.y)
    if (!gesture.moved) {
      // A mostly vertical drag can cross the horizontal threshold before the browser takes over.
      if (dy > dx) {
        if (dy > 9) gesture = undefined
        return
      }
      if (dx < 5) return
    }
    gesture.moved = true
    const next = hit(event.clientX)
    const touches = crossing(gesture.last, next, event.timeStamp - gesture.time)
    if (!gesture.started) touches.unshift({ number: gesture.last, delay: 0 })
    if (!touches.length) return
    if (!gesture.started && touches.length > 1) {
      const interval = Math.min(0.04, (event.timeStamp - gesture.time) / (touches.length - 1) / 1000)
      touches.forEach((touch, index) => { touch.delay = index * Math.max(0.004, interval) })
    }
    perform(touches, true)
    gesture.started = true
    gesture.last = next
    gesture.time = event.timeStamp
  }

  box.addEventListener('pointerdown', event => {
    if (!event.isPrimary) {
      gesture = undefined
      return
    }
    if (event.button !== 0) return
    const last = hit(event.clientX)
    const mouse = event.pointerType === 'mouse'
    gesture = {
      id: event.pointerId, x: event.clientX, y: event.clientY, time: event.timeStamp,
      last, started: mouse, moved: false,
    }
    box.setPointerCapture(event.pointerId)
    // A touch can still become a vertical scroll. Wait for horizontal intent or release.
    if (mouse) tap(last)
    else unlock()
  })
  box.addEventListener('pointermove', move)
  box.addEventListener('pointerup', event => {
    if (!gesture || event.pointerId !== gesture.id) return
    move(event)
    if (gesture && !gesture.started) tap(gesture.last)
    else if (gesture && event.pointerType !== 'mouse') unlock()
    gesture = undefined
  })
  box.addEventListener('lostpointercapture', () => { gesture = undefined })
  box.addEventListener('pointercancel', () => { gesture = undefined })

  const targets = [...box.querySelectorAll('button')]
  targets.forEach((button, index) => {
    button.addEventListener('click', event => {
      // Keyboard and assistive activation have no pointer sequence.
      if (event.detail === 0) tap(strings[index]!)
    })
    button.addEventListener('keydown', event => {
      if (event.key !== 'ArrowLeft' && event.key !== 'ArrowRight') return
      event.preventDefault()
      targets[index + (event.key === 'ArrowRight' ? 1 : -1)]?.focus()
    })
  })

  return () => { gesture = undefined }
}
