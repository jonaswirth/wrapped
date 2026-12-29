import { describe, expect, it } from 'vitest'
import { makeActivity } from '../../test/factories'
import { computeTotals } from './totals'

const d = (y: number, m: number, day: number, h = 9) => new Date(y, m - 1, day, h)

describe('computeTotals', () => {
  const activities = [
    makeActivity({
      date: d(2026, 1, 2, 7),
      type: 'Run',
      distanceM: 10000,
      movingTimeS: 3600,
      elapsedTimeS: 3700,
      elevationGainM: 100,
      calories: 600,
      steps: 9000,
    }),
    makeActivity({
      date: d(2026, 1, 2, 18),
      type: 'Ride',
      distanceM: 40000,
      movingTimeS: 5400,
      elevationGainM: 500,
      calories: 900,
    }),
    makeActivity({
      date: d(2026, 1, 3),
      type: 'Yoga',
      distanceM: 0,
      movingTimeS: 1800,
      elevationGainM: 0,
      calories: 150,
    }),
  ]

  it('sums across all activities', () => {
    const totals = computeTotals(activities)
    expect(totals.count).toBe(3)
    expect(totals.distanceM).toBe(50000)
    expect(totals.movingTimeS).toBe(10800)
    expect(totals.elapsedTimeS).toBe(3700)
    expect(totals.elevationGainM).toBe(600)
    expect(totals.calories).toBe(1650)
    expect(totals.steps).toBe(9000)
  })

  it('counts distinct active days', () => {
    expect(computeTotals(activities).activeDays).toBe(2)
  })

  it('aggregates by type sorted by count, then moving time, then name', () => {
    const totals = computeTotals(activities)
    expect(totals.byType.map((t) => t.type)).toEqual(['Ride', 'Run', 'Yoga'])
    expect(totals.byType[0]).toEqual({
      type: 'Ride',
      count: 1,
      distanceM: 40000,
      movingTimeS: 5400,
      elevationGainM: 500,
    })
  })

  it('handles empty input', () => {
    const totals = computeTotals([])
    expect(totals).toMatchObject({
      count: 0,
      distanceM: 0,
      movingTimeS: 0,
      elevationGainM: 0,
      activeDays: 0,
      byType: [],
    })
  })

  it('treats missing values as zero', () => {
    const totals = computeTotals([makeActivity({ date: d(2026, 1, 1) })])
    expect(totals.distanceM).toBe(0)
    expect(totals.movingTimeS).toBe(0)
    expect(totals.elevationGainM).toBe(0)
    expect(totals.byType[0]).toEqual({
      type: 'Run',
      count: 1,
      distanceM: 0,
      movingTimeS: 0,
      elevationGainM: 0,
    })
  })
})
