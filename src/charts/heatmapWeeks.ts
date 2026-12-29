import { MONTH_LABELS, weekdayIndex } from '../lib/dates'
import type { Activity } from '../lib/schema'
import { buildCalendar, type CalendarDay } from '../lib/stats'

export type HeatmapCell = CalendarDay | null

export interface HeatmapWeek {
  /** Seven Monday-first slots; `null` pads the days before Jan 1 and after Dec 31. */
  days: HeatmapCell[]
  /** Short month name when this week contains the 1st of a month. */
  monthLabel?: string
}

/** Arrange a year's calendar days into Monday-first week columns (GitHub-style heatmap). */
export function buildHeatmapWeeks(activities: Activity[], year: number): HeatmapWeek[] {
  const days = buildCalendar(activities, year)
  if (days.length === 0) return []

  const weeks: HeatmapWeek[] = []
  let current: HeatmapCell[] = new Array<HeatmapCell>(weekdayIndex(days[0].date)).fill(null)

  for (const day of days) {
    current.push(day)
    if (current.length === 7) {
      weeks.push({ days: current })
      current = []
    }
  }
  if (current.length > 0) {
    weeks.push({ days: [...current, ...new Array<HeatmapCell>(7 - current.length).fill(null)] })
  }

  for (const week of weeks) {
    const firstOfMonth = week.days.find(
      (day): day is CalendarDay => day !== null && day.date.getDate() === 1,
    )
    if (firstOfMonth) week.monthLabel = MONTH_LABELS[firstOfMonth.date.getMonth()]
  }
  return weeks
}
