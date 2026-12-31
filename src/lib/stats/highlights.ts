import { MONTH_LABELS, toDayKey } from '../dates'
import type { Activity } from '../schema'

export interface MonthSummary {
  /** 0 = January … 11 = December. */
  month: number
  label: string
  count: number
  distanceM: number
  movingTimeS: number
  elevationGainM: number
}

export interface WeekSummary {
  /** Monday-start week key (`YYYY-MM-DD` of the Monday). */
  key: string
  start: Date
  end: Date
  count: number
  distanceM: number
  movingTimeS: number
  elevationGainM: number
}

export type ActivityRanking = 'distance' | 'duration' | 'elevation'

function accumulate(
  target: { count: number; distanceM: number; movingTimeS: number; elevationGainM: number },
  activity: Activity,
): void {
  target.count += 1
  target.distanceM += activity.distanceM ?? 0
  target.movingTimeS += activity.movingTimeS ?? 0
  target.elevationGainM += activity.elevationGainM ?? 0
}

/** 12 calendar-month buckets (Jan–Dec), always present, zero-filled. */
export function monthlySummaries(activities: Activity[]): MonthSummary[] {
  const months: MonthSummary[] = MONTH_LABELS.map((label, month) => ({
    month,
    label,
    count: 0,
    distanceM: 0,
    movingTimeS: 0,
    elevationGainM: 0,
  }))
  for (const activity of activities) accumulate(months[activity.date.getMonth()], activity)
  return months
}

function isBiggerPeriod(
  candidate: { distanceM: number; movingTimeS: number; count: number },
  current: { distanceM: number; movingTimeS: number; count: number },
): boolean {
  return (
    candidate.distanceM > current.distanceM ||
    (candidate.distanceM === current.distanceM && candidate.movingTimeS > current.movingTimeS) ||
    (candidate.distanceM === current.distanceM &&
      candidate.movingTimeS === current.movingTimeS &&
      candidate.count > current.count)
  )
}

/** Month with the most distance; ties break by moving time, then count, then earliest month. */
export function biggestMonth(activities: Activity[]): MonthSummary | undefined {
  let best: MonthSummary | undefined
  for (const month of monthlySummaries(activities)) {
    if (month.count === 0) continue
    if (!best || isBiggerPeriod(month, best)) best = month
  }
  return best
}

/** Month with the most moving time; ties break by count, distance, then earliest month. */
export function mostActiveMonth(activities: Activity[]): MonthSummary | undefined {
  let best: MonthSummary | undefined
  for (const month of monthlySummaries(activities)) {
    if (month.movingTimeS <= 0) continue
    if (
      !best ||
      month.movingTimeS > best.movingTimeS ||
      (month.movingTimeS === best.movingTimeS &&
        (month.count > best.count ||
          (month.count === best.count && month.distanceM > best.distanceM)))
    ) {
      best = month
    }
  }
  return best
}

function startOfWeek(date: Date): Date {
  const start = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  const mondayOffset = (start.getDay() + 6) % 7
  start.setDate(start.getDate() - mondayOffset)
  return start
}

/** Monday-to-Sunday weeks that contain at least one activity, chronological. */
export function weeklySummaries(activities: Activity[]): WeekSummary[] {
  const weeks = new Map<string, WeekSummary>()
  for (const activity of activities) {
    const start = startOfWeek(activity.date)
    const key = toDayKey(start)
    let week = weeks.get(key)
    if (!week) {
      week = {
        key,
        start,
        end: new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6),
        count: 0,
        distanceM: 0,
        movingTimeS: 0,
        elevationGainM: 0,
      }
      weeks.set(key, week)
    }
    accumulate(week, activity)
  }
  return [...weeks.values()].sort((a, b) => a.start.getTime() - b.start.getTime())
}

/**
 * Every Monday-to-Sunday week that overlaps the years `firstYear` through `lastYear`, inclusive,
 * zero-filled, chronological. Weeks at the edges may start before `firstYear` or end after
 * `lastYear`; activities outside the year range are ignored.
 */
export function weeklySummariesForRange(
  activities: Activity[],
  firstYear: number,
  lastYear: number,
): WeekSummary[] {
  const startYear = Math.min(firstYear, lastYear)
  const endYear = Math.max(firstYear, lastYear)
  const weeks = new Map<string, WeekSummary>()
  const cursor = startOfWeek(new Date(startYear, 0, 1))
  const lastMonday = startOfWeek(new Date(endYear, 11, 31))
  while (cursor.getTime() <= lastMonday.getTime()) {
    const start = new Date(cursor)
    weeks.set(toDayKey(start), {
      key: toDayKey(start),
      start,
      end: new Date(start.getFullYear(), start.getMonth(), start.getDate() + 6),
      count: 0,
      distanceM: 0,
      movingTimeS: 0,
      elevationGainM: 0,
    })
    cursor.setDate(cursor.getDate() + 7)
  }
  for (const activity of activities) {
    const activityYear = activity.date.getFullYear()
    if (activityYear < startYear || activityYear > endYear) continue
    const week = weeks.get(toDayKey(startOfWeek(activity.date)))
    if (week) accumulate(week, activity)
  }
  return [...weeks.values()]
}

/**
 * Every Monday-to-Sunday week that overlaps `year`, zero-filled, chronological.
 * Weeks at the edges may start in the previous year or end in the next one.
 */
export function weeklySummariesForYear(activities: Activity[], year: number): WeekSummary[] {
  return weeklySummariesForRange(activities, year, year)
}

/** Week with the most distance; ties break by moving time, then count. */
export function biggestWeek(activities: Activity[]): WeekSummary | undefined {
  let best: WeekSummary | undefined
  for (const week of weeklySummaries(activities)) {
    if (!best || isBiggerPeriod(week, best)) best = week
  }
  return best
}

function rankingValue(activity: Activity, by: ActivityRanking): number {
  if (by === 'distance') return activity.distanceM ?? 0
  if (by === 'duration') return activity.movingTimeS ?? 0
  return activity.elevationGainM ?? 0
}

/** Top activities by distance, moving time or elevation gain. Ties keep the earlier activity. */
export function topActivities(activities: Activity[], by: ActivityRanking, limit = 5): Activity[] {
  return activities
    .filter((activity) => rankingValue(activity, by) > 0)
    .sort(
      (a, b) => rankingValue(b, by) - rankingValue(a, by) || a.date.getTime() - b.date.getTime(),
    )
    .slice(0, Math.max(0, limit))
}
