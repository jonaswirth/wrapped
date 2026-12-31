import { MONTH_LABELS } from '../lib/dates'
import type { WeekSummary } from '../lib/stats'

export interface MonthTick {
  label: string
  /** Index of the week containing the 1st of the month. */
  index: number
}

/** Month labels positioned at the week containing each month's first day. */
export function monthTicksForWeeks(weeks: WeekSummary[], year: number): MonthTick[] {
  const ticks: MonthTick[] = []
  MONTH_LABELS.forEach((label, month) => {
    const first = new Date(year, month, 1)
    const index = weeks.findIndex((week) => first >= week.start && first <= week.end)
    if (index >= 0) ticks.push({ label, index })
  })
  return ticks
}
