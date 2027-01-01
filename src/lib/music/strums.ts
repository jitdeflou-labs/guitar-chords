import { stepsPerBar, stepsPerBeat } from './drums.ts'

export type Strum = 'down' | 'up' | 'air' | 'rest'

export const exercises = {
  pulse: ['down', 'air', 'down', 'air', 'down', 'air', 'down', 'air'],
  syncopation: ['down', 'air', 'down', 'up', 'air', 'up', 'down', 'up'],
  offbeat: ['air', 'up', 'air', 'up', 'air', 'up', 'air', 'up'],
  empty: [],
} as const

export function strumBar(name: keyof typeof exercises): Strum[] {
  const eighths = exercises[name]
  return Array.from({ length: stepsPerBar }, (_, i) => i % 2 ? 'air' : eighths[i / 2] ?? 'air')
}

// Offer the usual hand direction first, but allow either direction on any step.
export function nextStrum(current: Strum, step: number): Strum {
  const up = step % stepsPerBeat === 2 || step % 2 === 1
  switch (current) {
    case 'air': return up ? 'up' : 'down'
    case 'down': return up ? 'rest' : 'up'
    case 'up': return up ? 'down' : 'rest'
    case 'rest': return 'air'
  }
}
