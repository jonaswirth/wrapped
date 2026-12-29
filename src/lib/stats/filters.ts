import type { Activity, ActivityType } from '../schema'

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
