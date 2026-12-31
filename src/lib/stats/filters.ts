import type { Activity, ActivityType } from '../schema'
import { TYPE_ORDER } from '../sportStyle'

export interface ActivityFilter {
  year?: number | 'all'
  /** Empty or omitted means all types. */
  types?: readonly ActivityType[]
}

/** Years that contain at least one activity, newest first. */
export function availableYears(activities: Activity[]): number[] {
  const years = new Set<number>()
  for (const activity of activities) years.add(activity.date.getFullYear())
  return [...years].sort((a, b) => b - a)
}

/** Canonical sport types present in the given activities, in canonical display order. */
export function presentActivityTypes(activities: Activity[]): ActivityType[] {
  const present = new Set(activities.map((activity) => activity.type))
  return TYPE_ORDER.filter((type) => present.has(type))
}

export function filterActivities(
  activities: Activity[],
  { year = 'all', types = [] }: ActivityFilter = {},
): Activity[] {
  const typeSet = new Set(types)
  return activities.filter((activity) => {
    if (year !== 'all' && activity.date.getFullYear() !== year) return false
    if (typeSet.size > 0 && !typeSet.has(activity.type)) return false
    return true
  })
}
