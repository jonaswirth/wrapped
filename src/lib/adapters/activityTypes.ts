import type { ActivityType } from '../schema'

/**
 * Map a raw Strava/Garmin activity type label to the canonical type.
 * Unrecognized labels map to `Other`; callers keep the raw label on the activity.
 */
export function canonicalType(rawType: string): ActivityType {
  const key = rawType
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, ' ')
    .trim()
  if (key === '') return 'Other'
  if (key.includes('swim')) return 'Swim'
  if (key.includes('hik')) return 'Hike'
  if (key.includes('walk')) return 'Walk'
  if (key.includes('yoga')) return 'Yoga'
  if (key.includes('run')) return 'Run'
  if (
    key.includes('cycl') ||
    key.includes('bik') ||
    key.includes('ride') ||
    key.includes('mtb') ||
    key.includes('e bike') ||
    key.includes('ebike')
  ) {
    return 'Ride'
  }
  if (key.includes('strength') || key.includes('weight') || key.includes('crossfit')) {
    return 'Strength'
  }
  return 'Other'
}
