import { describe, expect, it } from 'vitest'
import { makeActivity } from '../test/factories'
import { weeklySummariesForRange, weeklySummariesForYear } from '../lib/stats'
import { monthTicksForWeeks, peakWeek, yearTicksForWeeks } from './weekly'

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

describe('yearTicksForWeeks', () => {
  it('places one label per year on the week containing Jan 1, oldest first', () => {
    const weeks = weeklySummariesForRange([], 2025, 2026)
    const ticks = yearTicksForWeeks(weeks, [2026, 2025, 2026])
    expect(ticks).toEqual([
      { label: '2025', index: 0 },
      { label: '2026', index: yearsIndex(weeks) },
    ])
    expect(yearsIndex(weeks)).toBe(52)
  })

  it('skips years that are not covered by the weeks', () => {
    const weeks = weeklySummariesForYear([], 2026)
    expect(yearTicksForWeeks(weeks, [2025, 2026])).toEqual([{ label: '2026', index: 0 }])
  })
})

function yearsIndex(weeks: ReturnType<typeof weeklySummariesForRange>): number {
  return weeks.findIndex(
    (week) => new Date(2026, 0, 1) >= week.start && new Date(2026, 0, 1) <= week.end,
  )
}

describe('peakWeek', () => {
  const activities = [
    makeActivity({ date: new Date(2026, 0, 5, 8), distanceM: 10000 }),
    makeActivity({ date: new Date(2026, 0, 12, 8), distanceM: 20000 }),
    makeActivity({ date: new Date(2026, 0, 19, 8), distanceM: 20000 }),
  ]

  it('returns the first week with the highest positive value', () => {
    const weeks = weeklySummariesForYear(activities, 2026)
    const peak = peakWeek(weeks, (week) => week.distanceM)
    expect(peak?.index).toBe(2)
    expect(peak?.week.distanceM).toBe(20000)
  })

  it('returns undefined when no week has a positive value', () => {
    expect(peakWeek(weeklySummariesForYear([], 2026), (week) => week.distanceM)).toBeUndefined()
  })
})
