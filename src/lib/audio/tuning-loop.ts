import type { StringNumber } from '../music/strings.ts'

export const repeatInterval = 2000

// Start each interval at the audible attack, never while the sample is loading.
export class TuningLoop {
  private play: (number: StringNumber) => void
  private now: () => number
  private timer: number | undefined
  private lastAttack: number | undefined
  private selected: StringNumber | undefined
  private enabled = false

  constructor(play: (number: StringNumber) => void, now = () => performance.now()) {
    this.play = play
    this.now = now
  }

  get repeating() { return this.enabled }
  get string() { return this.selected }

  select(number: StringNumber) {
    this.cancelTimer()
    this.selected = number
    this.lastAttack = undefined
    this.play(number)
  }

  struck(number: StringNumber) {
    if (this.selected !== number) return
    this.lastAttack = this.now()
    this.schedule()
  }

  toggle() {
    this.enabled = !this.enabled
    this.schedule()
  }

  reset() {
    this.cancelTimer()
    this.enabled = false
    this.selected = undefined
    this.lastAttack = undefined
  }

  private schedule() {
    this.cancelTimer()
    if (!this.enabled || !this.selected || this.lastAttack === undefined) return
    const number = this.selected
    const remaining = repeatInterval - (this.now() - this.lastAttack)
    if (remaining <= 0) this.select(number)
    else this.timer = setTimeout(() => this.select(number), remaining)
  }

  private cancelTimer() {
    clearTimeout(this.timer)
    this.timer = undefined
  }
}
