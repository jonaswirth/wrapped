import { toDayKey } from '../dates'
import type { Activity, ActivityType } from '../schema'

export interface TypeTotals {
  type: ActivityType
  count: number
  distanceM: number
  movingTimeS: number
  elevationGainM: number
}

export interface Totals {
  count: number
  distanceM: number
  movingTimeS: number
  elapsedTimeS: number
  elevationGainM: number
  calories: number
  steps: number
  activeDays: number
  /** Present types, sorted by activity count (desc), then moving time (desc), then name. */
  byType: TypeTotals[]
}

export function computeTotals(activities: Activity[]): Totals {
  const totals: Totals = {
    count: 0,
    distanceM: 0,
    movingTimeS: 0,
    elapsedTimeS: 0,
    elevationGainM: 0,
    calories: 0,
    steps: 0,
    activeDays: 0,
    byType: [],
  }
  const byType = new Map<ActivityType, TypeTotals>()
  const activeDayKeys = new Set<string>()

  for (const activity of activities) {
    totals.count += 1
    totals.distanceM += activity.distanceM ?? 0
    totals.movingTimeS += activity.movingTimeS ?? 0
    totals.elapsedTimeS += activity.elapsedTimeS ?? 0
    totals.elevationGainM += activity.elevationGainM ?? 0
    totals.calories += activity.calories ?? 0
    totals.steps += activity.steps ?? 0
    activeDayKeys.add(toDayKey(activity.date))

    let typeTotals = byType.get(activity.type)
    if (!typeTotals) {
      typeTotals = {
        type: activity.type,
        count: 0,
        distanceM: 0,
        movingTimeS: 0,
        elevationGainM: 0,
      }
      byType.set(activity.type, typeTotals)
    }
    typeTotals.count += 1
    typeTotals.distanceM += activity.distanceM ?? 0
    typeTotals.movingTimeS += activity.movingTimeS ?? 0
    typeTotals.elevationGainM += activity.elevationGainM ?? 0
  }

  totals.activeDays = activeDayKeys.size
  totals.byType = [...byType.values()].sort(
    (a, b) => b.count - a.count || b.movingTimeS - a.movingTimeS || a.type.localeCompare(b.type),
  )
  return totals
}
