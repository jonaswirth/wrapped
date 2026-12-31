import clsx from 'clsx'
import { useMemo } from 'react'
import { formatDateMedium } from '../lib/dates'
import { formatDistance } from '../lib/format'
import type { Activity, UnitSystem } from '../lib/schema'
import { activeDays } from '../lib/stats'
import { buildHeatmapWeeks } from './heatmapWeeks'

const LEVEL_CLASSES = [
  'bg-white/[0.06]',
  'bg-leaf-400/30',
  'bg-leaf-400/55',
  'bg-leaf-400/80',
  'bg-leaf-400',
]

const WEEKDAY_LABELS = ['Mon', '', 'Wed', '', 'Fri', '', 'Sun'] as const

export interface ActivityHeatmapProps {
  activities: Activity[]
  year: number
  units: UnitSystem
  /** Draw the bordered card around the calendar. Defaults to true. */
  framed?: boolean
  /** Show the Less → More legend in the footer. Defaults to true. */
  showLegend?: boolean
}

/** GitHub-style calendar of active days. Days with more activities glow brighter. */
export function ActivityHeatmap({
  activities,
  year,
  units,
  framed = true,
  showLegend = true,
}: ActivityHeatmapProps) {
  const yearActivities = useMemo(
    () => activities.filter((activity) => activity.date.getFullYear() === year),
    [activities, year],
  )
  const weeks = useMemo(() => buildHeatmapWeeks(yearActivities, year), [yearActivities, year])
  const active = useMemo(() => activeDays(yearActivities), [yearActivities])
  const totalDays = useMemo(
    () => weeks.reduce((sum, week) => sum + week.days.filter((day) => day !== null).length, 0),
    [weeks],
  )

  return (
    <figure
      aria-label={`Activity calendar for ${year}: ${active} active ${active === 1 ? 'day' : 'days'} out of ${totalDays}. Hover a day for details.`}
      className={clsx(
        'm-0',
        framed && 'rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5',
      )}
    >
      <figcaption className="sr-only">
        Activity calendar for {year}: {active} active {active === 1 ? 'day' : 'days'} out of{' '}
        {totalDays}. Hover a day for details.
      </figcaption>
      <div aria-hidden="true" className="overflow-x-auto pb-1">
        <div className="inline-flex min-w-max flex-col gap-1.5">
          <div className="flex gap-[3px] pl-8">
            {weeks.map((week, index) => (
              <div key={index} className="relative h-4 w-2.5 sm:w-3">
                {week.monthLabel ? (
                  <span className="absolute left-0 text-[10px] leading-none text-slate-500">
                    {week.monthLabel}
                  </span>
                ) : null}
              </div>
            ))}
          </div>
          <div className="flex gap-[3px]">
            <div className="grid w-8 shrink-0 grid-rows-[repeat(7,10px)] gap-[3px] text-[9px] leading-[10px] text-slate-500 sm:grid-rows-[repeat(7,12px)] sm:leading-[12px]">
              {WEEKDAY_LABELS.map((label, index) => (
                <span key={index}>{label}</span>
              ))}
            </div>
            {weeks.map((week, weekIndex) => (
              <div
                key={weekIndex}
                className="grid grid-rows-[repeat(7,10px)] gap-[3px] sm:grid-rows-[repeat(7,12px)]"
              >
                {week.days.map((day, dayIndex) => {
                  if (!day) {
                    return <div key={`pad-${dayIndex}`} className="size-2.5 sm:size-3" />
                  }
                  const distance =
                    day.distanceM > 0 ? ` · ${formatDistance(day.distanceM, units)}` : ''
                  const title =
                    day.count === 0
                      ? `${formatDateMedium(day.date)}: rest day`
                      : `${formatDateMedium(day.date)}: ${day.count} ${
                          day.count === 1 ? 'activity' : 'activities'
                        }${distance}`
                  return (
                    <div
                      key={day.key}
                      title={title}
                      className={clsx(
                        'size-2.5 rounded-[3px] sm:size-3',
                        LEVEL_CLASSES[Math.min(LEVEL_CLASSES.length - 1, day.count)],
                      )}
                    />
                  )
                })}
              </div>
            ))}
          </div>
        </div>
      </div>
      <div
        aria-hidden="true"
        className="mt-3 flex items-center justify-between gap-3 text-[11px] text-slate-500"
      >
        <span>
          {active} active {active === 1 ? 'day' : 'days'} out of {totalDays}
        </span>
        {showLegend ? (
          <span className="flex items-center gap-1">
            Less
            {LEVEL_CLASSES.map((levelClass) => (
              <span key={levelClass} className={clsx('size-2.5 rounded-[3px]', levelClass)} />
            ))}
            More
          </span>
        ) : null}
      </div>
    </figure>
  )
}
