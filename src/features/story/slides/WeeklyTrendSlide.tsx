import { scaleLinear } from 'd3-scale'
import { area, curveMonotoneX, line } from 'd3-shape'
import { useId, useMemo, useState } from 'react'
import { monthTicksForWeeks, type MonthTick } from '../../../charts/weekly'
import { Reveal } from '../../../components/Reveal'
import { formatDayMonth } from '../../../lib/dates'
import { formatDistance, formatDurationLong, formatNumber } from '../../../lib/format'
import type { ActivityType, UnitSystem } from '../../../lib/schema'
import {
  filterActivities,
  presentActivityTypes,
  weeklySummariesForYear,
  type WeekSummary,
} from '../../../lib/stats'
import { joinWithAnd } from '../../../lib/text'
import { displayDistance, distanceUnitLabel } from '../../../lib/units'
import type { SlideProps } from '../storyContext'
import { SportFilter } from './SportFilter'

interface SeriesPoint {
  value: number
  title: string
}

interface WeeklySeriesChartProps {
  points: SeriesPoint[]
  color: string
  formatTick(value: number): string
  monthTicks: MonthTick[]
  showMonthLabels: boolean
}

const CHART_WIDTH = 720
const CHART_HEIGHT = 170

function WeeklySeriesChart({
  points,
  color,
  formatTick,
  monthTicks,
  showMonthLabels,
}: WeeklySeriesChartProps) {
  const chartId = useId().replace(/[^a-zA-Z0-9_-]/g, '')
  const gradientId = `weekly-gradient-${chartId}`

  const margin = {
    top: 12,
    right: 10,
    bottom: showMonthLabels ? 22 : 8,
    left: 44,
  }
  const maxValue = Math.max(1, ...points.map((point) => point.value))
  const x = scaleLinear()
    .domain([0, Math.max(1, points.length - 1)])
    .range([margin.left, CHART_WIDTH - margin.right])
  const y = scaleLinear()
    .domain([0, maxValue])
    .nice()
    .range([CHART_HEIGHT - margin.bottom, margin.top])

  const coords = points.map((point, index) => [x(index), y(point.value)] as [number, number])
  const linePath =
    line<[number, number]>()
      .x((point) => point[0])
      .y((point) => point[1])
      .curve(curveMonotoneX)(coords) ?? ''
  const areaPath =
    area<[number, number]>()
      .x((point) => point[0])
      .y0(y(0))
      .y1((point) => point[1])
      .curve(curveMonotoneX)(coords) ?? ''

  let peakIndex = 0
  points.forEach((point, index) => {
    if (point.value > points[peakIndex].value) peakIndex = index
  })
  const peak = points[peakIndex]

  return (
    <svg
      aria-hidden="true"
      viewBox={`0 0 ${CHART_WIDTH} ${CHART_HEIGHT}`}
      className="h-auto w-full"
    >
      <defs>
        <linearGradient id={gradientId} x1="0" y1="0" x2="0" y2="1">
          <stop offset="0%" stopColor={color} stopOpacity="0.35" />
          <stop offset="100%" stopColor={color} stopOpacity="0" />
        </linearGradient>
      </defs>

      {y.ticks(3).map((tick) => (
        <g key={tick}>
          <line
            x1={margin.left}
            x2={CHART_WIDTH - margin.right}
            y1={y(tick)}
            y2={y(tick)}
            stroke="rgba(255,255,255,0.08)"
            strokeDasharray="3 5"
          />
          <text
            x={margin.left - 8}
            y={y(tick) + 3}
            textAnchor="end"
            className="fill-slate-500 text-[9px]"
          >
            {formatTick(tick)}
          </text>
        </g>
      ))}

      <path d={areaPath} fill={`url(#${gradientId})`} />
      <path
        d={linePath}
        fill="none"
        stroke={color}
        strokeWidth="2"
        strokeLinecap="round"
        strokeLinejoin="round"
      />

      {points.map((point, index) => (
        <circle key={index} cx={x(index)} cy={y(point.value)} r="7" fill="transparent">
          <title>{point.title}</title>
        </circle>
      ))}

      {peak && peak.value > 0 ? (
        <circle
          cx={x(peakIndex)}
          cy={y(peak.value)}
          r="3.5"
          fill={color}
          stroke="#050c14"
          strokeWidth="1.5"
        />
      ) : null}

      {showMonthLabels
        ? monthTicks.map((tick) => (
            <text
              key={tick.label}
              x={x(tick.index)}
              y={CHART_HEIGHT - 4}
              textAnchor="middle"
              className="fill-slate-500 text-[9px]"
            >
              {tick.label}
            </text>
          ))
        : null}
    </svg>
  )
}

function peakWeek(
  weeks: WeekSummary[],
  valueOf: (week: WeekSummary) => number,
): { week: WeekSummary; index: number } | undefined {
  let best: { week: WeekSummary; index: number } | undefined
  for (let index = 0; index < weeks.length; index += 1) {
    const week = weeks[index]
    const value = valueOf(week)
    if (value > 0 && (!best || value > valueOf(best.week))) best = { week, index }
  }
  return best
}

function formatTimeTick(seconds: number): string {
  if (seconds <= 0) return '0'
  if (seconds >= 3600) {
    return `${formatNumber(seconds / 3600, { maximumFractionDigits: 1 })}h`
  }
  return `${formatNumber(seconds / 60, { maximumFractionDigits: 0 })}m`
}

function formatDistanceTick(meters: number, units: UnitSystem): string {
  if (meters <= 0) return '0'
  const value = displayDistance(meters, units)
  const fractionDigits = value >= 100 ? 0 : 1
  return `${formatNumber(value, { maximumFractionDigits: fractionDigits })} ${distanceUnitLabel(units)}`
}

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
                  monthTicks={monthTicks}
                  showMonthLabels={!hasDistance}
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
                  monthTicks={monthTicks}
                  showMonthLabels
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
