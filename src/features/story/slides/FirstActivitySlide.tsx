import { Reveal } from '../../../components/Reveal'
import {
  MONTH_FULL_LABELS,
  MONTH_LABELS,
  pad2,
  weekdayIndex,
  weekdayNameFromIndex,
} from '../../../lib/dates'
import {
  formatDistance,
  formatDurationLong,
  formatElevation,
  formatNumber,
} from '../../../lib/format'
import type { Activity } from '../../../lib/schema'
import { TYPE_TEXT_CLASS } from '../../../lib/sportStyle'
import type { SlideProps } from '../storyContext'

function earliestActivity(activities: Activity[]): Activity | undefined {
  let earliest: Activity | undefined
  for (const activity of activities) {
    if (!earliest || activity.date.getTime() < earliest.date.getTime()) earliest = activity
  }
  return earliest
}

/** Day of the year (1-based) using local calendar dates. */
function dayOfYear(date: Date): number {
  const start = new Date(date.getFullYear(), 0, 1)
  const day = new Date(date.getFullYear(), date.getMonth(), date.getDate())
  return Math.round((day.getTime() - start.getTime()) / 86_400_000) + 1
}

/** Slide 1: the first activity recorded in the selected year. */
export function FirstActivitySlide({ context }: SlideProps) {
  const { activities, year, units } = context
  const first = earliestActivity(activities)
  if (!first) return null

  const date = first.date
  const name = first.name || first.rawType || first.type
  const timeOfDay = `${pad2(date.getHours())}:${pad2(date.getMinutes())}`
  const weekday = weekdayNameFromIndex(weekdayIndex(date))
  const longDate = `${weekday}, ${MONTH_FULL_LABELS[date.getMonth()]} ${date.getDate()}`
  const count = activities.length

  const metrics: { label: string; value: string }[] = []
  if (first.distanceM !== undefined && first.distanceM > 0) {
    metrics.push({ label: 'Distance', value: formatDistance(first.distanceM, units) })
  }
  if (first.movingTimeS !== undefined && first.movingTimeS > 0) {
    metrics.push({ label: 'Moving time', value: formatDurationLong(first.movingTimeS) })
  }
  if (first.elevationGainM !== undefined && first.elevationGainM > 0) {
    metrics.push({ label: 'Elevation gain', value: formatElevation(first.elevationGainM, units) })
  }

  return (
    <div>
      <Reveal>
        <p className="text-xs font-semibold tracking-[0.2em] text-leaf-400 uppercase">
          First activity · {year}
        </p>
      </Reveal>

      <Reveal delay={0.06}>
        <h1 className="mt-3 max-w-4xl text-4xl leading-[1.05] font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
          You recorded your first activity of {year} on{' '}
          <span className="bg-linear-to-r from-leaf-400 via-aqua-400 to-azure-400 bg-clip-text text-transparent">
            {longDate}
          </span>
          .
        </h1>
      </Reveal>

      <Reveal delay={0.14}>
        <p className="mt-5 max-w-2xl text-base text-slate-300 sm:text-lg">
          It was the first of{' '}
          <span className="font-semibold text-white">
            {formatNumber(count)} {count === 1 ? 'activity' : 'activities'}
          </span>{' '}
          in {year} — and it all started here.
        </p>
      </Reveal>

      <div className="mt-9 grid gap-8 md:grid-cols-[auto_minmax(0,1fr)] md:items-center md:gap-12">
        <Reveal delay={0.2}>
          <div className="relative flex size-36 flex-col items-center justify-center rounded-[2rem] border border-white/10 bg-white/[0.04] sm:size-44">
            <div
              aria-hidden="true"
              className="absolute inset-0 rounded-[2rem] bg-linear-to-br from-leaf-400/20 via-aqua-400/10 to-azure-400/25 blur-xl"
            />
            <span className="relative text-xs font-bold tracking-[0.3em] text-leaf-400 uppercase">
              {MONTH_LABELS[date.getMonth()]}
            </span>
            <span className="relative mt-1 bg-linear-to-b from-white to-slate-400 bg-clip-text text-7xl leading-none font-black tracking-tight text-transparent tabular-nums sm:text-8xl">
              {pad2(date.getDate())}
            </span>
            <span className="relative mt-2 text-xs font-medium text-slate-400">
              {year} · Day {dayOfYear(date)}
            </span>
          </div>
        </Reveal>

        <div>
          <Reveal delay={0.26}>
            <p className="text-sm text-slate-400">
              {weekday} at {timeOfDay}
            </p>
            <h2 className="mt-2 text-3xl font-black tracking-tight text-white sm:text-5xl">
              {name}
            </h2>
            <p className="mt-3 text-sm font-medium">
              <span className={TYPE_TEXT_CLASS[first.type]}>{first.type}</span>
              {first.rawType && first.rawType !== first.type ? (
                <span className="text-slate-500"> · {first.rawType}</span>
              ) : null}
            </p>
          </Reveal>

          {metrics.length > 0 ? (
            <Reveal delay={0.32}>
              <dl className="mt-6 flex flex-wrap gap-x-10 gap-y-4">
                {metrics.map((metric) => (
                  <div key={metric.label}>
                    <dt className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                      {metric.label}
                    </dt>
                    <dd className="mt-1 text-2xl font-bold text-white tabular-nums sm:text-3xl">
                      {metric.value}
                    </dd>
                  </div>
                ))}
              </dl>
            </Reveal>
          ) : null}
        </div>
      </div>
    </div>
  )
}
