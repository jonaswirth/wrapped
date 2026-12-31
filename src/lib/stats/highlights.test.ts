import { describe, expect, it } from 'vitest'
import { makeActivity } from '../../test/factories'
import {
  biggestMonth,
  biggestWeek,
  monthlySummaries,
  mostActiveMonth,
  topActivities,
  weeklySummaries,
  weeklySummariesForRange,
  weeklySummariesForYear,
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

describe('mostActiveMonth', () => {
  it('picks the month with the most moving time, regardless of distance', () => {
    const activities = [
      makeActivity({ date: d(2026, 1, 10), distanceM: 50000, movingTimeS: 3600 }),
      makeActivity({ date: d(2026, 2, 10), distanceM: 10000, movingTimeS: 7200 }),
      makeActivity({ date: d(2026, 3, 10), distanceM: 80000, movingTimeS: 5400 }),
    ]
    expect(mostActiveMonth(activities)).toMatchObject({
      month: 1,
      label: 'Feb',
      movingTimeS: 7200,
    })
  })

  it('breaks moving-time ties by count, then distance, then earliest month', () => {
    const tie = [
      makeActivity({ date: d(2026, 1, 5), movingTimeS: 3600, distanceM: 10000 }),
      makeActivity({ date: d(2026, 2, 5), movingTimeS: 3600, distanceM: 20000 }),
    ]
    const moreSessions = [
      makeActivity({ date: d(2026, 2, 5), movingTimeS: 3600, distanceM: 20000 }),
      makeActivity({ date: d(2026, 3, 5), movingTimeS: 1800, distanceM: 5000 }),
      makeActivity({ date: d(2026, 3, 6), movingTimeS: 1800, distanceM: 5000 }),
    ]
    expect(mostActiveMonth(tie)?.month).toBe(1)
    // March ties February on moving time but has two activities to February's one.
    expect(mostActiveMonth(moreSessions)?.month).toBe(2)
  })

  it('ignores months without moving time and returns undefined when none exist', () => {
    expect(
      mostActiveMonth([
        makeActivity({ date: d(2026, 1, 5), distanceM: 10000 }),
        makeActivity({ date: d(2026, 2, 5), movingTimeS: 0, distanceM: 10000 }),
      ]),
    ).toBeUndefined()
    expect(mostActiveMonth([])).toBeUndefined()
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

describe('weeklySummariesForYear', () => {
  it('fills every Monday-start week overlapping the year with zero weeks', () => {
    const weeks = weeklySummariesForYear([], 2026)
    expect(weeks).toHaveLength(53)
    expect(weeks[0].key).toBe('2025-12-29')
    expect(weeks[0].start).toEqual(d(2025, 12, 29, 0))
    expect(weeks[0].end).toEqual(d(2026, 1, 4, 0))
    expect(weeks[52].key).toBe('2026-12-28')
    expect(weeks[52].end).toEqual(d(2027, 1, 3, 0))
    expect(weeks.every((week) => week.start.getDay() === 1)).toBe(true)
    expect(weeks.every((week) => week.count === 0 && week.movingTimeS === 0)).toBe(true)
  })

  it("aggregates the year's activities into their Monday weeks and ignores other years", () => {
    const activities = [
      makeActivity({ date: d(2026, 1, 1), distanceM: 5000, movingTimeS: 1800 }),
      makeActivity({ date: d(2026, 1, 4), distanceM: 5000, movingTimeS: 1800 }),
      makeActivity({ date: d(2026, 1, 5), distanceM: 10000, movingTimeS: 3600 }),
      makeActivity({ date: d(2025, 12, 31), distanceM: 99999, movingTimeS: 99999 }),
    ]
    const weeks = weeklySummariesForYear(activities, 2026)
    expect(weeks[0]).toMatchObject({ key: '2025-12-29', count: 2, distanceM: 10000 })
    expect(weeks[1]).toMatchObject({ key: '2026-01-05', count: 1, distanceM: 10000 })
    expect(weeks[0].movingTimeS).toBe(3600)
    expect(weeks.reduce((sum, week) => sum + week.count, 0)).toBe(3)
  })
})

describe('weeklySummariesForRange', () => {
  it('spans multiple years continuously and sums activities from every year in range', () => {
    const activities = [
      makeActivity({ date: d(2024, 12, 31), distanceM: 50000 }),
      makeActivity({ date: d(2025, 12, 31), distanceM: 5000 }),
      makeActivity({ date: d(2026, 1, 2), distanceM: 7000 }),
      makeActivity({ date: d(2026, 12, 31), distanceM: 3000 }),
      makeActivity({ date: d(2027, 1, 1), distanceM: 90000 }),
    ]
    const weeks = weeklySummariesForRange(activities, 2025, 2026)
    // 2025 has 52 Monday weeks; 2026 adds 53 overlapping weeks, sharing the turn-of-year week.
    expect(weeks[0].start).toEqual(d(2024, 12, 30, 0))
    expect(weeks.at(-1)?.start).toEqual(d(2026, 12, 28, 0))
    expect(weeks.every((week) => week.start.getDay() === 1)).toBe(true)
    const shared = weeks.find((week) => week.key === '2025-12-29')
    expect(shared).toMatchObject({ count: 2, distanceM: 12000 })
    // Out-of-range activities are ignored on both ends.
    expect(weeks.reduce((sum, week) => sum + week.count, 0)).toBe(3)
    expect(weeks.reduce((sum, week) => sum + week.distanceM, 0)).toBe(15000)
  })

  it('accepts reversed years and a reversed single-year range matches weeklySummariesForYear', () => {
    expect(weeklySummariesForRange([], 2026, 2025)).toHaveLength(
      weeklySummariesForRange([], 2025, 2026).length,
    )
    expect(weeklySummariesForRange([], 2026, 2026)).toEqual(weeklySummariesForYear([], 2026))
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
