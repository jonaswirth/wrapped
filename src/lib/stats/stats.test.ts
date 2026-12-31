import { describe, expect, it } from 'vitest'
import { makeActivity } from '../../test/factories'
import { availableYears, filterActivities, presentActivityTypes } from './filters'

const d = (y: number, m: number, day: number, h = 9, min = 0) => new Date(y, m - 1, day, h, min)

describe('filterActivities / availableYears', () => {
  const activities = [
    makeActivity({ date: d(2025, 1, 1), type: 'Ride', distanceM: 30000 }),
    makeActivity({ date: d(2026, 2, 1), type: 'Yoga', distanceM: 0 }),
    makeActivity({ date: d(2026, 1, 1), type: 'Run', distanceM: 10000 }),
    makeActivity({ date: d(2024, 6, 1), type: 'Run', distanceM: 5000 }),
    makeActivity({ date: d(2026, 3, 1), type: 'Ride', distanceM: 40000 }),
  ]

  it('lists years newest first', () => {
    expect(availableYears(activities)).toEqual([2026, 2025, 2024])
    expect(availableYears([])).toEqual([])
  })

  it('returns everything when no filter is given', () => {
    expect(filterActivities(activities)).toHaveLength(5)
    expect(filterActivities(activities, { year: 'all', types: [] })).toHaveLength(5)
  })

  it('filters by year', () => {
    const result = filterActivities(activities, { year: 2026 })
    expect(result.map((a) => a.type)).toEqual(['Yoga', 'Run', 'Ride'])
  })

  it('filters by type, including multiple types', () => {
    expect(filterActivities(activities, { types: ['Run'] })).toHaveLength(2)
    const combined = filterActivities(activities, { year: 2026, types: ['Run', 'Yoga'] })
    expect(combined).toHaveLength(2)
    expect(combined.every((a) => a.type === 'Run' || a.type === 'Yoga')).toBe(true)
  })

  it('returns an empty list when nothing matches and does not mutate input', () => {
    const original = [...activities]
    expect(filterActivities(activities, { types: ['Swim'] })).toEqual([])
    expect(activities).toEqual(original)
  })
})

describe('presentActivityTypes', () => {
  it('lists the types present in canonical order without duplicates', () => {
    const activities = [
      makeActivity({ date: d(2026, 1, 1), type: 'Yoga' }),
      makeActivity({ date: d(2026, 1, 2), type: 'Ride' }),
      makeActivity({ date: d(2026, 1, 3), type: 'Run' }),
      makeActivity({ date: d(2026, 1, 4), type: 'Ride' }),
    ]
    expect(presentActivityTypes(activities)).toEqual(['Run', 'Ride', 'Yoga'])
    expect(presentActivityTypes([])).toEqual([])
  })
})
