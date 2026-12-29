import { describe, expect, it } from 'vitest'
import { makeActivity } from '../../test/factories'
import { longestStreak, streakEndingOn } from './streaks'

const d = (y: number, m: number, day: number, h = 9) => new Date(y, m - 1, day, h)

function onDates(dates: Date[]) {
  return dates.map((date) => makeActivity({ date }))
}

describe('longestStreak', () => {
  it('finds the longest run of consecutive active days', () => {
    const activities = onDates([
      d(2026, 1, 5),
      d(2026, 1, 1),
      d(2026, 1, 2),
      d(2026, 1, 3),
      d(2026, 1, 6),
    ])
    const streak = longestStreak(activities)
    expect(streak?.days).toBe(3)
    expect(streak?.start).toEqual(d(2026, 1, 1, 0))
    expect(streak?.end).toEqual(d(2026, 1, 3, 0))
  })

  it('counts a day once even with multiple activities', () => {
    const activities = onDates([
      d(2026, 1, 1, 7),
      d(2026, 1, 1, 12),
      d(2026, 1, 1, 18),
      d(2026, 1, 2),
    ])
    expect(longestStreak(activities)?.days).toBe(2)
  })

  it('keeps the earliest run on ties', () => {
    const activities = onDates([d(2026, 1, 10), d(2026, 1, 11), d(2026, 1, 1), d(2026, 1, 2)])
    const streak = longestStreak(activities)
    expect(streak?.days).toBe(2)
    expect(streak?.start).toEqual(d(2026, 1, 1, 0))
  })

  it('handles a streak crossing a DST change', () => {
    // Late March: DST starts in many northern-hemisphere timezones.
    const activities = onDates([d(2026, 3, 28, 12), d(2026, 3, 29, 12), d(2026, 3, 30, 12)])
    expect(longestStreak(activities)?.days).toBe(3)
  })

  it('returns undefined without activities', () => {
    expect(longestStreak([])).toBeUndefined()
  })
})

describe('streakEndingOn', () => {
  const activities = onDates([
    d(2026, 1, 1),
    d(2026, 1, 2),
    d(2026, 1, 3),
    d(2026, 1, 5),
    d(2026, 1, 6),
  ])

  it('counts active days back from the given date', () => {
    expect(streakEndingOn(activities, d(2026, 1, 6))).toBe(2)
    expect(streakEndingOn(activities, d(2026, 1, 3))).toBe(3)
  })

  it('returns 0 when the date itself is inactive', () => {
    expect(streakEndingOn(activities, d(2026, 1, 7))).toBe(0)
    expect(streakEndingOn(activities, d(2026, 1, 4))).toBe(0)
  })
})
