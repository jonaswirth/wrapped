import { useMemo } from 'react'
import { WeeklySeriesChart } from '../../charts/WeeklySeriesChart'
import {
  formatDistanceTick,
  monthTicksForWeeks,
  peakWeek,
  yearTicksForWeeks,
} from '../../charts/weekly'
import { formatDateMedium, formatDayMonth } from '../../lib/dates'
import { formatDistance } from '../../lib/format'
import type { Activity, ActivityType, UnitSystem } from '../../lib/schema'
import {
  availableYears,
  presentActivityTypes,
  weeklySummariesForRange,
  weeklySummariesForYear,
} from '../../lib/stats'
import { joinWithAnd } from '../../lib/text'

export interface WeeklyDistanceCardProps {
  /** Activities already narrowed by the dashboard's year and sport filters. */
  activities: Activity[]
  /** Selected dashboard year, or `'all'` for a continuous multi-year chart. */
  year: number | 'all'
  units: UnitSystem
  /** Sports the user narrowed the dashboard to; empty means all sports. */
  selectedTypes: ActivityType[]
}

/** Dashboard card with the per-week distance line chart across the selected range. */
export function WeeklyDistanceCard({
  activities,
  year,
  units,
  selectedTypes,
}: WeeklyDistanceCardProps) {
  const rangeYears = useMemo(() => availableYears(activities), [activities])
  const weeks = useMemo(() => {
    if (year === 'all') {
      if (rangeYears.length === 0) return []
      return weeklySummariesForRange(activities, Math.min(...rangeYears), Math.max(...rangeYears))
    }
    return weeklySummariesForYear(activities, year)
  }, [activities, rangeYears, year])

  const singleYear = year !== 'all' || rangeYears.length <= 1
  const singleYearValue = year === 'all' ? (rangeYears[0] ?? 0) : year
  const ticks = useMemo(() => {
    if (weeks.length === 0) return []
    return singleYear
      ? monthTicksForWeeks(weeks, singleYearValue)
      : yearTicksForWeeks(weeks, rangeYears)
  }, [rangeYears, singleYear, singleYearValue, weeks])

  const hasDistance = weeks.some((week) => week.distanceM > 0)
  const peak = hasDistance ? peakWeek(weeks, (week) => week.distanceM) : undefined
  const presentTypes = selectedTypes.length > 0 ? presentActivityTypes(activities) : []
  const scope = presentTypes.length > 0 ? ` for ${joinWithAnd(presentTypes)}` : ''
  const period =
    year === 'all'
      ? singleYear && singleYearValue > 0
        ? `in ${singleYearValue}`
        : 'across all years'
      : `in ${year}`
  const weekStartLabel = (start: Date) =>
    singleYear ? formatDayMonth(start) : formatDateMedium(start)

  const figureLabel = peak
    ? `Weekly distance${scope} ${period}. Peak: ${formatDistance(peak.week.distanceM, units)} in the week of ${weekStartLabel(peak.week.start)}.`
    : `Weekly distance${scope} ${period}.`

  const points = weeks.map((week) => ({
    value: week.distanceM,
    title: `Week of ${weekStartLabel(week.start)}: ${formatDistance(week.distanceM, units)}`,
  }))

  return (
    <section
      aria-labelledby="weekly-distance-heading"
      className="rounded-2xl border border-white/10 bg-white/[0.04] p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="weekly-distance-heading" className="text-base font-semibold text-white">
          Weekly distance
        </h2>
        {peak ? (
          <span className="text-xs text-slate-500">
            Peak{' '}
            <span className="font-semibold text-slate-200">
              {formatDistance(peak.week.distanceM, units)}
            </span>{' '}
            · week of {weekStartLabel(peak.week.start)}
          </span>
        ) : (
          <span className="text-xs text-slate-500">distance per Monday–Sunday week</span>
        )}
      </div>

      {hasDistance && weeks.length > 0 ? (
        <figure aria-label={figureLabel} className="m-0 mt-3">
          <WeeklySeriesChart
            points={points}
            color="var(--color-azure-400)"
            formatTick={(value) => formatDistanceTick(value, units)}
            ticks={ticks}
            showTicks
          />
        </figure>
      ) : (
        <p className="mt-4 rounded-xl border border-dashed border-white/10 px-4 py-8 text-center text-sm text-slate-400">
          No distance recorded for these activities.
        </p>
      )}
    </section>
  )
}
