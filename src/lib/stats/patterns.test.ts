import { describe, expect, it } from 'vitest'
import { makeActivity } from '../../test/factories'
import { dayOfWeekBreakdown } from './patterns'

const d = (y: number, m: number, day: number, h = 9) => new Date(y, m - 1, day, h)

describe('dayOfWeekBreakdown', () => {
  it('returns seven Monday-first buckets', () => {
    const buckets = dayOfWeekBreakdown([])
    expect(buckets.map((b) => b.label)).toEqual(['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'])
    expect(buckets.every((b) => b.count === 0 && b.distanceM === 0 && b.movingTimeS === 0)).toBe(
      true,
    )
  })

  it('assigns activities to the local weekday and aggregates them', () => {
    // Jan 3 2026 is a Saturday, Jan 4 a Sunday, Jan 5 a Monday.
    const activities = [
      makeActivity({ date: d(2026, 1, 3), distanceM: 10000, movingTimeS: 3600 }),
      makeActivity({ date: d(2026, 1, 10), distanceM: 5000, movingTimeS: 1800 }),
      makeActivity({ date: d(2026, 1, 4), distanceM: 20000, movingTimeS: 4200 }),
      makeActivity({ date: d(2026, 1, 5), distanceM: 8000, movingTimeS: 2400 }),
      makeActivity({ date: d(2026, 1, 6), distanceM: 6000, movingTimeS: 1800 }),
    ]
    const buckets = dayOfWeekBreakdown(activities)
    expect(buckets[0]).toMatchObject({ day: 0, label: 'Mon', count: 1, distanceM: 8000 })
    expect(buckets[1]).toMatchObject({ label: 'Tue', count: 1, distanceM: 6000 })
    expect(buckets[2]).toMatchObject({ label: 'Wed', count: 0 })
    expect(buckets[5]).toMatchObject({
      label: 'Sat',
      count: 2,
      distanceM: 15000,
      movingTimeS: 5400,
    })
    expect(buckets[6]).toMatchObject({ label: 'Sun', count: 1, distanceM: 20000 })
  })
})
