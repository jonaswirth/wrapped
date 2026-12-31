import { MONTH_LABELS } from '../lib/dates'
import { formatNumber } from '../lib/format'
import type { UnitSystem } from '../lib/schema'
import type { WeekSummary } from '../lib/stats'
import { displayDistance, distanceUnitLabel } from '../lib/units'

export interface ChartTick {
  label: string
  /** Index of the week the tick points at. */
  index: number
}

/** Month labels positioned at the week containing each month's first day. */
export function monthTicksForWeeks(weeks: WeekSummary[], year: number): ChartTick[] {
  const ticks: ChartTick[] = []
  MONTH_LABELS.forEach((label, month) => {
    const first = new Date(year, month, 1)
    const index = weeks.findIndex((week) => first >= week.start && first <= week.end)
    if (index >= 0) ticks.push({ label, index })
  })
  return ticks
}

/** Year labels positioned at the week containing each year's first day, oldest first. */
export function yearTicksForWeeks(weeks: WeekSummary[], years: number[]): ChartTick[] {
  const ticks: ChartTick[] = []
  for (const year of [...new Set(years)].sort((a, b) => a - b)) {
    const first = new Date(year, 0, 1)
    const index = weeks.findIndex((week) => first >= week.start && first <= week.end)
    if (index >= 0) ticks.push({ label: String(year), index })
  }
  return ticks
}

export interface WeekPeak {
  week: WeekSummary
  index: number
}

/** First week with the highest positive value; `undefined` when no week has a positive value. */
export function peakWeek(
  weeks: WeekSummary[],
  valueOf: (week: WeekSummary) => number,
): WeekPeak | undefined {
  let best: WeekPeak | undefined
  for (let index = 0; index < weeks.length; index += 1) {
    const week = weeks[index]
    const value = valueOf(week)
    if (value > 0 && (!best || value > valueOf(best.week))) best = { week, index }
  }
  return best
}

export function formatTimeTick(seconds: number): string {
  if (seconds <= 0) return '0'
  if (seconds >= 3600) {
    return `${formatNumber(seconds / 3600, { maximumFractionDigits: 1 })}h`
  }
  return `${formatNumber(seconds / 60, { maximumFractionDigits: 0 })}m`
}

export function formatDistanceTick(meters: number, units: UnitSystem): string {
  if (meters <= 0) return '0'
  const value = displayDistance(meters, units)
  const fractionDigits = value >= 100 ? 0 : 1
  return `${formatNumber(value, { maximumFractionDigits: fractionDigits })} ${distanceUnitLabel(units)}`
}
