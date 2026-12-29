import { describe, expect, it } from 'vitest'
import { MONTH_LABELS } from '../lib/dates'
import type { Activity } from '../lib/schema'
import { makeActivity } from '../test/factories'
import { buildHeatmapWeeks } from './heatmapWeeks'

const d = (y: number, m: number, day: number, h = 9) => new Date(y, m - 1, day, h)

function allCells(weeks: ReturnType<typeof buildHeatmapWeeks>) {
  return weeks.flatMap((week) => week.days).filter((day) => day !== null)
}

describe('buildHeatmapWeeks', () => {
  it('lays out 2026 (non-leap, starting on a Thursday) into 53 Monday-first weeks', () => {
    const weeks = buildHeatmapWeeks([], 2026)
    expect(weeks).toHaveLength(53)
    expect(weeks.every((week) => week.days.length === 7)).toBe(true)

    // Jan 1, 2026 is a Thursday → Monday–Wednesday slots of the first week are padding.
    expect(weeks[0].days.slice(0, 3)).toEqual([null, null, null])
    expect(weeks[0].days[3]?.key).toBe('2026-01-01')
    expect(weeks[0].days[6]?.key).toBe('2026-01-04')

    // Dec 31, 2026 is a Thursday → last week is padded from Friday onward.
    expect(weeks[52].days[3]?.key).toBe('2026-12-31')
    expect(weeks[52].days.slice(4)).toEqual([null, null, null])

    const cells = allCells(weeks)
    expect(cells).toHaveLength(365)
    expect(cells.map((day) => day.key)).toEqual(
      expect.arrayContaining(['2026-01-01', '2026-02-28', '2026-06-15', '2026-12-31']),
    )
    expect(weeks.filter((week) => week.monthLabel).map((week) => week.monthLabel)).toEqual([
      ...MONTH_LABELS,
    ])
  })

  it('handles a leap year starting on a Monday (2024)', () => {
    const weeks = buildHeatmapWeeks([], 2024)
    expect(weeks).toHaveLength(53)
    expect(weeks[0].days[0]?.key).toBe('2024-01-01')
    expect(weeks[0].monthLabel).toBe('Jan')
    expect(weeks[52].days[1]?.key).toBe('2024-12-31')
    expect(weeks[52].days.slice(2)).toEqual([null, null, null, null, null])
    expect(allCells(weeks)).toHaveLength(366)
    expect(weeks.filter((week) => week.monthLabel)).toHaveLength(12)
  })

  it('aggregates same-day activities into one cell and ignores other years', () => {
    const activities: Activity[] = [
      makeActivity({ date: d(2026, 1, 1, 8), movingTimeS: 1800, distanceM: 5000 }),
      makeActivity({ date: d(2026, 1, 1, 18), movingTimeS: 2400, distanceM: 7000 }),
      makeActivity({ date: d(2026, 12, 31, 12), movingTimeS: 3600, distanceM: 10000 }),
      makeActivity({ date: d(2025, 12, 31, 12), movingTimeS: 3600, distanceM: 9999 }),
    ]
    const weeks = buildHeatmapWeeks(activities, 2026)
    const jan1 = weeks[0].days[3]
    expect(jan1).toMatchObject({ key: '2026-01-01', count: 2, distanceM: 12000, movingTimeS: 4200 })
    const dec31 = weeks[52].days[3]
    expect(dec31).toMatchObject({ key: '2026-12-31', count: 1, distanceM: 10000 })
    // The 2025 activity is not part of the 2026 calendar.
    expect(allCells(weeks).reduce((sum, day) => sum + day.count, 0)).toBe(3)
  })
})
