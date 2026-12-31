import type { Activity, ActivityType } from '../lib/schema'
import { TYPE_ORDER } from '../lib/sportStyle'
import { computeTotals } from '../lib/stats'

export type BreakdownMetric = 'time' | 'distance' | 'count'

export interface BreakdownSlice {
  type: ActivityType
  /** Moving time in seconds, distance in metres, or activity count, depending on the metric. */
  value: number
  /** Fraction of the metric's total (0–1). */
  share: number
}

const TYPE_INDEX = new Map(TYPE_ORDER.map((type, index) => [type, index]))

/** Per-activity-type slices for a pie/donut chart, largest first. Zero values are omitted. */
export function buildBreakdown(activities: Activity[], metric: BreakdownMetric): BreakdownSlice[] {
  const byType = computeTotals(activities).byType
  const valueOf = (entry: (typeof byType)[number]) =>
    metric === 'time' ? entry.movingTimeS : metric === 'distance' ? entry.distanceM : entry.count
  const total = byType.reduce((sum, entry) => sum + valueOf(entry), 0)
  if (total <= 0) return []

  return byType
    .map((entry) => ({
      type: entry.type,
      value: valueOf(entry),
      share: valueOf(entry) / total,
    }))
    .filter((slice) => slice.value > 0)
    .sort(
      (a, b) => b.value - a.value || (TYPE_INDEX.get(a.type) ?? 0) - (TYPE_INDEX.get(b.type) ?? 0),
    )
}
