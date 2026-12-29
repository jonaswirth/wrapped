import { describe, expect, it } from 'vitest'
import { makeActivity } from '../../test/factories'
import { activeDays, buildCalendar, busiestDay } from './calendar'

const d = (y: number, m: number, day: number, h = 9) => new Date(y, m - 1, day, h)

describe('buildCalendar', () => {
  it('returns every day of the year in order', () => {
    expect(buildCalendar([], 2026)).toHaveLength(365)
    expect(buildCalendar([], 2024)).toHaveLength(366)
    const days = buildCalendar([], 2026)
    expect(days[0].key).toBe('2026-01-01')
    expect(days[364].key).toBe('2026-12-31')
    expect(days[0].date.getFullYear()).toBe(2026)
    expect(days[0].date.getMonth()).toBe(0)
    expect(days[0].date.getDate()).toBe(1)
  })

  it('aggregates multiple activities on the same day', () => {
    const days = buildCalendar(
      [
        makeActivity({ date: d(2026, 1, 1, 8), type: 'Run', distanceM: 5000, movingTimeS: 1800 }),
        makeActivity({
          date: d(2026, 1, 1, 18),
          type: 'Ride',
          distanceM: 20000,
          movingTimeS: 2400,
        }),
        makeActivity({ date: d(2026, 2, 10), type: 'Walk', distanceM: 3000, movingTimeS: 2000 }),
        makeActivity({ date: d(2025, 12, 31), type: 'Run', distanceM: 9999, movingTimeS: 9999 }),
      ],
      2026,
    )
    expect(days[0]).toMatchObject({
      key: '2026-01-01',
      count: 2,
      distanceM: 25000,
      movingTimeS: 4200,
      types: ['Run', 'Ride'],
    })
    expect(days[1]).toMatchObject({ key: '2026-01-02', count: 0, distanceM: 0, types: [] })
    // Feb 10 is day-of-year 41 → index 40
    expect(days[40]).toMatchObject({ key: '2026-02-10', count: 1, distanceM: 3000 })
    // The 2025 activity is not part of the 2026 calendar.
    expect(days.reduce((sum, day) => sum + day.count, 0)).toBe(3)
  })
})

describe('activeDays', () => {
  it('counts distinct local days', () => {
    const activities = [
      makeActivity({ date: d(2026, 1, 1, 7) }),
      makeActivity({ date: d(2026, 1, 1, 19) }),
      makeActivity({ date: d(2026, 1, 2) }),
    ]
    expect(activeDays(activities)).toBe(2)
    expect(activeDays([])).toBe(0)
  })
})

describe('busiestDay', () => {
  it('picks the day with the most activities', () => {
    const activities = [
      makeActivity({ date: d(2026, 1, 1, 8), distanceM: 5000 }),
      makeActivity({ date: d(2026, 1, 1, 18), distanceM: 7000 }),
      makeActivity({ date: d(2026, 2, 10), distanceM: 40000 }),
    ]
    const busiest = busiestDay(activities)
    expect(busiest?.key).toBe('2026-01-01')
    expect(busiest?.count).toBe(2)
    expect(busiest?.distanceM).toBe(12000)
  })

  it('breaks count ties by total distance', () => {
    const activities = [
      makeActivity({ date: d(2026, 1, 1), distanceM: 10000 }),
      makeActivity({ date: d(2026, 1, 5), distanceM: 30000 }),
    ]
    expect(busiestDay(activities)?.key).toBe('2026-01-05')
  })

  it('returns undefined without activities', () => {
    expect(busiestDay([])).toBeUndefined()
  })
})
