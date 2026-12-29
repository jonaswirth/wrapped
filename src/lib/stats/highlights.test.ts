import { describe, expect, it } from 'vitest'
import { makeActivity } from '../../test/factories'
import {
  biggestMonth,
  biggestWeek,
  monthlySummaries,
  topActivities,
  weeklySummaries,
} from './highlights'

const d = (y: number, m: number, day: number, h = 9) => new Date(y, m - 1, day, h)

describe('monthlySummaries / biggestMonth', () => {
  const activities = [
    makeActivity({
      date: d(2026, 1, 10),
      distanceM: 10000,
      movingTimeS: 3600,
      elevationGainM: 100,
    }),
    makeActivity({ date: d(2026, 1, 20), distanceM: 5000, movingTimeS: 1800, elevationGainM: 50 }),
    makeActivity({ date: d(2026, 2, 5), distanceM: 30000, movingTimeS: 3600, elevationGainM: 300 }),
    makeActivity({
      date: d(2026, 2, 20),
      distanceM: 10000,
      movingTimeS: 1800,
      elevationGainM: 100,
    }),
  ]

  it('always returns 12 zero-filled months', () => {
    const months = monthlySummaries([])
    expect(months).toHaveLength(12)
    expect(months.map((m) => m.label)).toEqual([
      'Jan',
      'Feb',
      'Mar',
      'Apr',
      'May',
      'Jun',
      'Jul',
      'Aug',
      'Sep',
      'Oct',
      'Nov',
      'Dec',
    ])
    expect(months.every((m) => m.count === 0 && m.distanceM === 0)).toBe(true)
  })

  it('aggregates by calendar month', () => {
    const months = monthlySummaries(activities)
    expect(months[0]).toMatchObject({
      month: 0,
      count: 2,
      distanceM: 15000,
      movingTimeS: 5400,
      elevationGainM: 150,
    })
    expect(months[1]).toMatchObject({ count: 2, distanceM: 40000, movingTimeS: 5400 })
    expect(months[2].count).toBe(0)
  })

  it('picks the month with the most distance', () => {
    expect(biggestMonth(activities)).toMatchObject({ month: 1, label: 'Feb', distanceM: 40000 })
    expect(biggestMonth([])).toBeUndefined()
  })

  it('breaks distance ties by moving time', () => {
    const tie = [
      makeActivity({ date: d(2026, 1, 5), distanceM: 20000, movingTimeS: 3600 }),
      makeActivity({ date: d(2026, 2, 5), distanceM: 20000, movingTimeS: 5400 }),
    ]
    expect(biggestMonth(tie)?.month).toBe(1)
  })
})

describe('weeklySummaries / biggestWeek', () => {
  it('uses Monday-to-Sunday weeks', () => {
    // 2026-01-05 is a Monday; 2026-01-11 is the Sunday of the same week; 2026-01-12 starts the next.
    const activities = [
      makeActivity({ date: d(2026, 1, 11), distanceM: 10000 }),
      makeActivity({ date: d(2026, 1, 5), distanceM: 5000 }),
      makeActivity({ date: d(2026, 1, 12), distanceM: 7000 }),
    ]
    const weeks = weeklySummaries(activities)
    expect(weeks).toHaveLength(2)
    expect(weeks[0].key).toBe('2026-01-05')
    expect(weeks[0].start).toEqual(d(2026, 1, 5, 0))
    expect(weeks[0].end).toEqual(d(2026, 1, 11, 0))
    expect(weeks[0].start.getDay()).toBe(1)
    expect(weeks[0].end.getDay()).toBe(0)
    expect(weeks[0]).toMatchObject({ count: 2, distanceM: 15000 })
    expect(weeks[1]).toMatchObject({ key: '2026-01-12', count: 1, distanceM: 7000 })
  })

  it('picks the biggest week and handles empty input', () => {
    const activities = [
      makeActivity({ date: d(2026, 1, 5), distanceM: 5000, movingTimeS: 1800 }),
      makeActivity({ date: d(2026, 1, 12), distanceM: 20000, movingTimeS: 3600 }),
      makeActivity({ date: d(2026, 1, 13), distanceM: 5000, movingTimeS: 1800 }),
    ]
    const week = biggestWeek(activities)
    expect(week?.key).toBe('2026-01-12')
    expect(week?.distanceM).toBe(25000)
    expect(biggestWeek([])).toBeUndefined()
  })

  it('breaks distance ties by moving time', () => {
    const activities = [
      makeActivity({ date: d(2026, 1, 5), distanceM: 10000, movingTimeS: 1800 }),
      makeActivity({ date: d(2026, 1, 12), distanceM: 10000, movingTimeS: 3600 }),
    ]
    expect(biggestWeek(activities)?.key).toBe('2026-01-12')
  })
})

describe('topActivities', () => {
  const a = makeActivity({
    id: 'a',
    date: d(2026, 1, 1),
    distanceM: 10000,
    movingTimeS: 3600,
    elevationGainM: 100,
  })
  const b = makeActivity({
    id: 'b',
    date: d(2026, 1, 2),
    distanceM: 30000,
    movingTimeS: 7200,
    elevationGainM: 300,
  })
  const c = makeActivity({
    id: 'c',
    date: d(2026, 1, 3),
    distanceM: 5000,
    movingTimeS: 5400,
    elevationGainM: 800,
  })
  const zero = makeActivity({
    id: 'zero',
    date: d(2026, 1, 4),
    distanceM: 0,
    movingTimeS: 1800,
    elevationGainM: 0,
  })
  const activities = [a, b, c, zero]

  it('ranks by distance and excludes zero-distance activities', () => {
    expect(topActivities(activities, 'distance').map((x) => x.id)).toEqual(['b', 'a', 'c'])
  })

  it('ranks by duration and by elevation', () => {
    expect(topActivities(activities, 'duration').map((x) => x.id)).toEqual(['b', 'c', 'a', 'zero'])
    expect(topActivities(activities, 'elevation').map((x) => x.id)).toEqual(['c', 'b', 'a'])
  })

  it('respects the limit and keeps the earliest activity on ties', () => {
    expect(topActivities(activities, 'distance', 2).map((x) => x.id)).toEqual(['b', 'a'])
    expect(topActivities(activities, 'distance', 0)).toEqual([])
    const later = makeActivity({ id: 'later', date: d(2026, 2, 1), distanceM: 30000 })
    expect(topActivities([b, later], 'distance').map((x) => x.id)).toEqual(['b', 'later'])
  })

  it('does not mutate the input array', () => {
    const original = [...activities]
    topActivities(activities, 'distance')
    expect(activities).toEqual(original)
  })
})
