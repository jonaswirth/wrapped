import { toDayKey } from '../dates'
import type { Activity, ActivityType } from '../schema'

export interface CalendarDay {
  date: Date
  /** Local `YYYY-MM-DD` key. */
  key: string
  count: number
  distanceM: number
  movingTimeS: number
  types: ActivityType[]
}

function emptyDay(date: Date): CalendarDay {
  return {
    date: new Date(date.getFullYear(), date.getMonth(), date.getDate()),
    key: toDayKey(date),
    count: 0,
    distanceM: 0,
    movingTimeS: 0,
    types: [],
  }
}

function aggregateByDay(activities: Activity[]): Map<string, CalendarDay> {
  const byDay = new Map<string, CalendarDay>()
  for (const activity of activities) {
    const key = toDayKey(activity.date)
    let day = byDay.get(key)
    if (!day) {
      day = emptyDay(activity.date)
      byDay.set(key, day)
    }
    day.count += 1
    day.distanceM += activity.distanceM ?? 0
    day.movingTimeS += activity.movingTimeS ?? 0
    if (!day.types.includes(activity.type)) day.types.push(activity.type)
  }
  return byDay
}

/** One entry per calendar day of `year`, in chronological order (days without activities included). */
export function buildCalendar(activities: Activity[], year: number): CalendarDay[] {
  const byDay = aggregateByDay(activities.filter((a) => a.date.getFullYear() === year))
  const days: CalendarDay[] = []
  const cursor = new Date(year, 0, 1)
  while (cursor.getFullYear() === year) {
    const key = toDayKey(cursor)
    days.push(byDay.get(key) ?? emptyDay(cursor))
    cursor.setDate(cursor.getDate() + 1)
  }
  return days
}

/** Number of distinct calendar days with at least one activity. */
export function activeDays(activities: Activity[]): number {
  return new Set(activities.map((a) => toDayKey(a.date))).size
}

/** Day with the most activities; ties break by distance, then by earliest day. */
export function busiestDay(activities: Activity[]): CalendarDay | undefined {
  let best: CalendarDay | undefined
  for (const day of aggregateByDay(activities).values()) {
    if (
      !best ||
      day.count > best.count ||
      (day.count === best.count && day.distanceM > best.distanceM)
    ) {
      best = day
    }
  }
  return best
}
