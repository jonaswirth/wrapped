import { describe, expect, it } from 'vitest'
import { weeklySummariesForYear } from '../lib/stats'
import { monthTicksForWeeks } from './weekly'

describe('monthTicksForWeeks', () => {
  it('places each month label on the week containing the 1st', () => {
    const weeks = weeklySummariesForYear([], 2026)
    const ticks = monthTicksForWeeks(weeks, 2026)
    expect(ticks).toHaveLength(12)
    expect(ticks[0]).toEqual({ label: 'Jan', index: 0 })
    expect(ticks[1].label).toBe('Feb')
    expect(ticks[1].index).toBe(4)
    expect(
      ticks.every(
        (tick, index) => tick.index >= 0 && (index === 0 || tick.index > ticks[index - 1].index),
      ),
    ).toBe(true)
  })

  it('returns no ticks when the weeks do not cover the year', () => {
    expect(monthTicksForWeeks([], 2026)).toEqual([])
  })
})
