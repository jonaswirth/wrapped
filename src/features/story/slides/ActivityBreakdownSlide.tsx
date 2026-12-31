import clsx from 'clsx'
import { arc, pie, type PieArcDatum } from 'd3-shape'
import { useMemo, useState } from 'react'
import {
  buildBreakdown,
  type BreakdownMetric,
  type BreakdownSlice,
} from '../../../charts/breakdown'
import { Reveal } from '../../../components/Reveal'
import {
  formatDistance,
  formatDurationLong,
  formatNumber,
  formatPercent,
} from '../../../lib/format'
import { TYPE_COLOR, TYPE_TEXT_CLASS } from '../../../lib/sportStyle'
import type { SlideProps } from '../storyContext'

const pieGenerator = pie<BreakdownSlice>()
  .value((slice) => slice.value)
  .sort(null)

const arcGenerator = arc<PieArcDatum<BreakdownSlice>>()
  .innerRadius(54)
  .outerRadius(88)
  .padAngle(0.018)
  .cornerRadius(4)

const METRIC_OPTIONS: { value: BreakdownMetric; label: string }[] = [
  { value: 'time', label: 'Time' },
  { value: 'distance', label: 'Distance' },
  { value: 'count', label: 'Activities' },
]

/**
 * Slide 4: pie chart of moving time, distance covered or activity count, broken down by
 * activity type.
 */
export function ActivityBreakdownSlide({ context }: SlideProps) {
  const { activities, year, units } = context
  const timeSlices = useMemo(() => buildBreakdown(activities, 'time'), [activities])
  const distanceSlices = useMemo(() => buildBreakdown(activities, 'distance'), [activities])
  const countSlices = useMemo(() => buildBreakdown(activities, 'count'), [activities])
  const slicesByMetric: Record<BreakdownMetric, BreakdownSlice[]> = {
    time: timeSlices,
    distance: distanceSlices,
    count: countSlices,
  }
  const availableMetrics = METRIC_OPTIONS.map((option) => option.value).filter(
    (metric) => slicesByMetric[metric].length > 0,
  )
  const [preferred, setPreferred] = useState<BreakdownMetric>('time')
  const metric: BreakdownMetric = availableMetrics.includes(preferred)
    ? preferred
    : (availableMetrics[0] ?? 'time')
  const slices = slicesByMetric[metric]
  if (slices.length === 0) return null

  const total = slices.reduce((sum, slice) => sum + slice.value, 0)
  const top = slices[0]
  const arcs = pieGenerator(slices)
  const formatValue = (value: number) => {
    if (metric === 'time') return formatDurationLong(value)
    if (metric === 'distance') return formatDistance(value, units)
    return formatNumber(value)
  }
  const totalLabel =
    metric === 'count'
      ? `${formatNumber(total)} ${total === 1 ? 'activity' : 'activities'}`
      : formatValue(total)
  const description = slices
    .map((slice) => `${slice.type} ${formatValue(slice.value)} (${formatPercent(slice.share)})`)
    .join(', ')
  const figureLabel =
    metric === 'count'
      ? `Activities by sport in ${year}: ${description}.`
      : `${metric === 'time' ? 'Moving time' : 'Distance'} by activity in ${year}: ${description}.`

  return (
    <div>
      <div className="flex flex-wrap items-center justify-between gap-3">
        <Reveal>
          <p className="text-xs font-semibold tracking-[0.2em] text-leaf-400 uppercase">
            Breakdown by activity · {year}
          </p>
        </Reveal>
        {availableMetrics.length > 1 ? (
          <Reveal delay={0.04}>
            <fieldset
              aria-label="Breakdown metric"
              className="m-0 inline-flex min-w-0 rounded-xl border border-white/10 bg-white/5 p-1"
            >
              {METRIC_OPTIONS.filter((option) => availableMetrics.includes(option.value)).map(
                (option) => (
                  <button
                    key={option.value}
                    type="button"
                    aria-pressed={metric === option.value}
                    onClick={() => setPreferred(option.value)}
                    className={clsx(
                      'rounded-lg px-3 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400',
                      metric === option.value
                        ? 'bg-white/15 text-white'
                        : 'text-slate-400 hover:text-slate-200',
                    )}
                  >
                    {option.label}
                  </button>
                ),
              )}
            </fieldset>
          </Reveal>
        ) : null}
      </div>

      <Reveal delay={0.06}>
        <h1 className="mt-3 max-w-4xl text-4xl leading-[1.05] font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
          {metric === 'count' ? (
            <>
              This is how your{' '}
              <span className="bg-linear-to-r from-leaf-400 via-aqua-400 to-azure-400 bg-clip-text text-transparent">
                {totalLabel}
              </span>{' '}
              break{total === 1 ? 's' : ''} down.
            </>
          ) : (
            <>
              This is how you {metric === 'time' ? 'spent' : 'covered'} your{' '}
              <span className="bg-linear-to-r from-leaf-400 via-aqua-400 to-azure-400 bg-clip-text text-transparent">
                {totalLabel}
              </span>
              .
            </>
          )}
        </h1>
      </Reveal>

      <Reveal delay={0.12}>
        <p className="mt-5 max-w-2xl text-base text-slate-300 sm:text-lg">
          Every activity in {year}, broken down by sport.
        </p>
      </Reveal>

      <div className="mt-7 grid items-center gap-6 md:grid-cols-[minmax(0,280px)_minmax(0,1fr)] md:gap-10">
        <Reveal delay={0.18}>
          <figure
            aria-label={figureLabel}
            className="m-0 mx-auto w-full max-w-[260px] sm:max-w-[280px]"
          >
            <svg aria-hidden="true" viewBox="0 0 220 220" className="h-auto w-full">
              <g transform="translate(110 110)">
                {arcs.map((slice) => (
                  <path
                    key={slice.data.type}
                    d={arcGenerator(slice) ?? undefined}
                    fill={TYPE_COLOR[slice.data.type]}
                    stroke="#050c14"
                    strokeWidth="1.5"
                  >
                    <title>{`${slice.data.type}: ${formatValue(slice.data.value)} (${formatPercent(slice.data.share)})`}</title>
                  </path>
                ))}
                <text
                  x="0"
                  y="-2"
                  textAnchor="middle"
                  className="fill-white text-[22px] font-black tracking-tight"
                >
                  {formatPercent(top.share)}
                </text>
                <text
                  x="0"
                  y="14"
                  textAnchor="middle"
                  className="fill-slate-400 text-[10px] font-medium"
                >
                  {top.type}
                </text>
              </g>
            </svg>
            <figcaption className="sr-only">{figureLabel}</figcaption>
          </figure>
        </Reveal>

        <Reveal delay={0.24}>
          <ul aria-label="Activity breakdown" className="grid gap-2">
            {slices.map((slice) => (
              <li
                key={slice.type}
                className="flex items-center justify-between gap-3 rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5"
              >
                <span className="flex items-center gap-2 text-sm font-semibold">
                  <span
                    aria-hidden="true"
                    className="size-2.5 rounded-full"
                    style={{ backgroundColor: TYPE_COLOR[slice.type] }}
                  />
                  <span className={TYPE_TEXT_CLASS[slice.type]}>{slice.type}</span>
                </span>
                <span className="flex items-baseline gap-3 text-sm tabular-nums">
                  <span className="font-semibold text-white">{formatValue(slice.value)}</span>
                  <span className="w-9 text-right text-xs text-slate-400">
                    {formatPercent(slice.share)}
                  </span>
                </span>
              </li>
            ))}
          </ul>
        </Reveal>
      </div>
    </div>
  )
}
