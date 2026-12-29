import type { Activity } from '../schema'

export interface Streak {
  days: number
  start: Date
  end: Date
}

const MS_PER_DAY = 86_400_000

/** Local calendar day as an integer, so day arithmetic is immune to DST shifts. */
function localDayNumber(date: Date): number {
  return Math.floor(Date.UTC(date.getFullYear(), date.getMonth(), date.getDate()) / MS_PER_DAY)
}

function dateFromDayNumber(dayNumber: number): Date {
  const utc = new Date(dayNumber * MS_PER_DAY)
  return new Date(utc.getUTCFullYear(), utc.getUTCMonth(), utc.getUTCDate())
}

function activeDayNumbers(activities: Activity[]): Set<number> {
  const days = new Set<number>()
  for (const activity of activities) days.add(localDayNumber(activity.date))
  return days
}

/** Longest run of consecutive calendar days with at least one activity. Ties keep the earliest. */
export function longestStreak(activities: Activity[]): Streak | undefined {
  const sorted = [...activeDayNumbers(activities)].sort((a, b) => a - b)
  const first = sorted[0]
  if (first === undefined) return undefined

  let bestStart = first
  let bestEnd = first
  let runStart = first
  let previous = first

  const considerRun = (start: number, end: number) => {
    if (end - start > bestEnd - bestStart) {
      bestStart = start
      bestEnd = end
    }
  }

  for (let i = 1; i < sorted.length; i += 1) {
    const day = sorted[i]
    if (day === previous + 1) {
      previous = day
    } else {
      considerRun(runStart, previous)
      runStart = day
      previous = day
    }
  }
  considerRun(runStart, previous)

  return {
    days: bestEnd - bestStart + 1,
    start: dateFromDayNumber(bestStart),
    end: dateFromDayNumber(bestEnd),
  }
}

/** Length of the consecutive active-day run that ends exactly on `endDate` (0 if inactive). */
export function streakEndingOn(activities: Activity[], endDate: Date): number {
  const active = activeDayNumbers(activities)
  let day = localDayNumber(endDate)
  let count = 0
  while (active.has(day)) {
    count += 1
    day -= 1
  }
  return count
}
