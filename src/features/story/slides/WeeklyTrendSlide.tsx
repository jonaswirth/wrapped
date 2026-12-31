import { useMemo, useState } from 'react'
import { WeeklySeriesChart, type SeriesPoint } from '../../../charts/WeeklySeriesChart'
import {
  formatDistanceTick,
  formatTimeTick,
  monthTicksForWeeks,
  peakWeek,
} from '../../../charts/weekly'
import { Reveal } from '../../../components/Reveal'
import { formatDayMonth } from '../../../lib/dates'
import { formatDistance, formatDurationLong } from '../../../lib/format'
import type { ActivityType } from '../../../lib/schema'
import { filterActivities, presentActivityTypes, weeklySummariesForYear } from '../../../lib/stats'
import { joinWithAnd } from '../../../lib/text'
import type { SlideProps } from '../storyContext'
import { SportFilter } from './SportFilter'

/** Slide 6: stacked line charts of weekly moving time and weekly distance across the year. */
export function WeeklyTrendSlide({ context }: SlideProps) {
  const { activities, year, units } = context
  const typeOptions = useMemo(() => presentActivityTypes(activities), [activities])
  const [selectedTypes, setSelectedTypes] = useState<ActivityType[]>([])
  const activeTypes = useMemo(
    () => typeOptions.filter((type) => selectedTypes.includes(type)),
    [typeOptions, selectedTypes],
  )
  const filtered = useMemo(
    () => filterActivities(activities, { types: activeTypes }),
    [activities, activeTypes],
  )
  const weeks = useMemo(() => weeklySummariesForYear(filtered, year), [filtered, year])
  const hasTime = weeks.some((week) => week.movingTimeS > 0)
  const hasDistance = weeks.some((week) => week.distanceM > 0)
  const hasData = weeks.length > 0 && (hasTime || hasDistance)

  const sportsPhrase = activeTypes.length > 0 ? joinWithAnd(activeTypes) : ''
  const scope = sportsPhrase ? ` for ${sportsPhrase}` : ''

  const monthTicks = hasData ? monthTicksForWeeks(weeks, year) : []
  const timePeak = hasTime ? peakWeek(weeks, (week) => week.movingTimeS) : undefined
  const distancePeak = hasDistance ? peakWeek(weeks, (week) => week.distanceM) : undefined
  const metricWords = [hasTime ? 'moving time' : null, hasDistance ? 'distance' : null].filter(
    (word): word is string => word !== null,
  )

  const timePoints: SeriesPoint[] = weeks.map((week) => ({
    value: week.movingTimeS,
    title: `Week of ${formatDayMonth(week.start)}: ${formatDurationLong(week.movingTimeS)}`,
  }))
  const distancePoints: SeriesPoint[] = weeks.map((week) => ({
    value: week.distanceM,
    title: `Week of ${formatDayMonth(week.start)}: ${formatDistance(week.distanceM, units)}`,
  }))

  const timeLabel = timePeak
    ? `Weekly moving time${scope} in ${year}. Peak: ${formatDurationLong(timePeak.week.movingTimeS)} in the week of ${formatDayMonth(timePeak.week.start)}.`
    : `Weekly moving time${scope} in ${year}.`
  const distanceLabel = distancePeak
    ? `Weekly distance${scope} in ${year}. Peak: ${formatDistance(distancePeak.week.distanceM, units)} in the week of ${formatDayMonth(distancePeak.week.start)}.`
    : `Weekly distance${scope} in ${year}.`

  // A filtered-down view with no time or distance to plot shows a short notice, while the
  // unfiltered slide is simply skipped by the registry when there is nothing to chart.
  if (!hasData && sportsPhrase === '') return null

  return (
    <div>
      <Reveal>
        <p className="text-xs font-semibold tracking-[0.2em] text-azure-400 uppercase">
          Week by week · {year}
        </p>
      </Reveal>

      <Reveal delay={0.06}>
        <h1 className="mt-3 max-w-4xl text-4xl leading-[1.05] font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
          Your year,{' '}
          <span className="bg-linear-to-r from-leaf-400 via-aqua-400 to-azure-400 bg-clip-text text-transparent">
            week by week
          </span>
          .
        </h1>
      </Reveal>

      <Reveal delay={0.12}>
        <p className="mt-5 max-w-2xl text-base text-slate-300 sm:text-lg">
          {hasData
            ? `How your ${joinWithAnd(metricWords)}${scope} added up across all ${weeks.length} weeks of ${year}.`
            : `None of your ${sportsPhrase} activities in ${year} have moving time or distance recorded.`}
        </p>
      </Reveal>

      {typeOptions.length > 1 ? (
        <Reveal delay={0.15} className="mt-5">
          <SportFilter types={typeOptions} selected={activeTypes} onChange={setSelectedTypes} />
        </Reveal>
      ) : null}

      {hasData ? (
        <Reveal delay={0.18} className="mt-6">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5">
            {hasTime ? (
              <figure aria-label={timeLabel} className="m-0">
                <figcaption className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                    Weekly moving time
                  </span>
                  {timePeak ? (
                    <span className="text-xs text-slate-500">
                      Peak{' '}
                      <span className="font-semibold text-slate-200">
                        {formatDurationLong(timePeak.week.movingTimeS)}
                      </span>{' '}
                      · week of {formatDayMonth(timePeak.week.start)}
                    </span>
                  ) : null}
                </figcaption>
                <WeeklySeriesChart
                  points={timePoints}
                  color="var(--color-leaf-400)"
                  formatTick={formatTimeTick}
                  ticks={monthTicks}
                  showTicks={!hasDistance}
                />
              </figure>
            ) : null}

            {hasTime && hasDistance ? (
              <div aria-hidden="true" className="my-4 h-px bg-white/5" />
            ) : null}

            {hasDistance ? (
              <figure aria-label={distanceLabel} className="m-0">
                <figcaption className="mb-1 flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
                  <span className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                    Weekly distance
                  </span>
                  {distancePeak ? (
                    <span className="text-xs text-slate-500">
                      Peak{' '}
                      <span className="font-semibold text-slate-200">
                        {formatDistance(distancePeak.week.distanceM, units)}
                      </span>{' '}
                      · week of {formatDayMonth(distancePeak.week.start)}
                    </span>
                  ) : null}
                </figcaption>
                <WeeklySeriesChart
                  points={distancePoints}
                  color="var(--color-azure-400)"
                  formatTick={(value) => formatDistanceTick(value, units)}
                  ticks={monthTicks}
                  showTicks
                />
              </figure>
            ) : null}
          </div>
        </Reveal>
      ) : (
        <Reveal delay={0.18} className="mt-6">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-sm text-slate-300">
            Pick another sport or All to see your weekly trend.
          </div>
        </Reveal>
      )}
    </div>
  )
}
