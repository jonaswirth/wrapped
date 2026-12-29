import { WEEKDAY_LABELS } from '../dates'
import type { Activity } from '../schema'

export interface DayOfWeekSummary {
  /** Monday-first index (0 = Monday … 6 = Sunday). */
  day: number
  label: string
  count: number
  distanceM: number
  movingTimeS: number
}

/** Seven buckets (Mon–Sun) aggregating activities by local weekday of their start date. */
export function dayOfWeekBreakdown(activities: Activity[]): DayOfWeekSummary[] {
  const buckets: DayOfWeekSummary[] = WEEKDAY_LABELS.map((label, day) => ({
    day,
    label,
    count: 0,
    distanceM: 0,
    movingTimeS: 0,
  }))
  for (const activity of activities) {
    const index = (activity.date.getDay() + 6) % 7
    const bucket = buckets[index]
    bucket.count += 1
    bucket.distanceM += activity.distanceM ?? 0
    bucket.movingTimeS += activity.movingTimeS ?? 0
  }
  return buckets
}
