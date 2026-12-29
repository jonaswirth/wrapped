import type { Activity } from './schema'

/** Average moving speed in metres per second, derived from distance and moving time. */
export function avgSpeedMps(
  activity: Pick<Activity, 'distanceM' | 'movingTimeS'>,
): number | undefined {
  const { distanceM, movingTimeS } = activity
  if (distanceM === undefined || movingTimeS === undefined || movingTimeS <= 0) return undefined
  return distanceM / movingTimeS
}

/** Moving pace in seconds per kilometre, derived from distance and moving time. */
export function paceSecPerKm(
  activity: Pick<Activity, 'distanceM' | 'movingTimeS'>,
): number | undefined {
  const speed = avgSpeedMps(activity)
  if (speed === undefined || speed <= 0) return undefined
  return 1000 / speed
}

export function hasDistance(activity: Pick<Activity, 'distanceM'>): boolean {
  return (activity.distanceM ?? 0) > 0
}
