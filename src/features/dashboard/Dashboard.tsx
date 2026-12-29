import clsx from 'clsx'
import { useMemo, useState } from 'react'
import { MONTH_FULL_LABELS, formatDateMedium, formatDayMonth } from '../../lib/dates'
import { formatDistance, formatDurationLong, formatElevation, formatNumber } from '../../lib/format'
import type { ActivityType, UnitSystem } from '../../lib/schema'
import {
  availableYears,
  biggestMonth,
  biggestWeek,
  computeTotals,
  dayOfWeekBreakdown,
  filterActivities,
  longestStreak,
  monthlySummaries,
  topActivities,
} from '../../lib/stats'
import { useActivities } from '../../state/activitiesContext'

const TYPE_ORDER: ActivityType[] = [
  'Run',
  'Ride',
  'Swim',
  'Hike',
  'Walk',
  'Strength',
  'Yoga',
  'Other',
]

const TYPE_BAR_CLASS: Record<ActivityType, string> = {
  Run: 'bg-leaf-400',
  Ride: 'bg-azure-400',
  Swim: 'bg-aqua-400',
  Hike: 'bg-leaf-500',
  Walk: 'bg-aqua-500',
  Strength: 'bg-azure-500',
  Yoga: 'bg-fuchsia-400',
  Other: 'bg-slate-400',
}

const TYPE_TEXT_CLASS: Record<ActivityType, string> = {
  Run: 'text-leaf-400',
  Ride: 'text-azure-400',
  Swim: 'text-aqua-400',
  Hike: 'text-leaf-500',
  Walk: 'text-aqua-500',
  Strength: 'text-azure-500',
  Yoga: 'text-fuchsia-400',
  Other: 'text-slate-400',
}

const SOURCE_LABELS = {
  garmin: 'Garmin Connect',
  strava: 'Strava',
  unknown: 'Unknown source',
} as const

interface Kpi {
  label: string
  value: string
  hint?: string
}

function SourceBadge({ source }: { source: 'garmin' | 'strava' | 'unknown' }) {
  return (
    <span className="inline-flex items-center gap-1.5 rounded-full border border-white/10 bg-white/5 px-2.5 py-1 text-xs font-medium text-slate-300">
      <span
        aria-hidden="true"
        className={clsx(
          'size-1.5 rounded-full',
          source === 'garmin' ? 'bg-azure-400' : 'bg-leaf-400',
        )}
      />
      {SOURCE_LABELS[source]}
    </span>
  )
}

function UnitToggle({ units, onChange }: { units: UnitSystem; onChange(units: UnitSystem): void }) {
  return (
    <fieldset
      aria-label="Display units"
      className="m-0 inline-flex min-w-0 rounded-xl border border-white/10 bg-white/5 p-1"
    >
      {(['metric', 'imperial'] as const).map((option) => (
        <button
          key={option}
          type="button"
          aria-pressed={units === option}
          onClick={() => onChange(option)}
          className={clsx(
            'rounded-lg px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400',
            units === option ? 'bg-white/15 text-white' : 'text-slate-400 hover:text-slate-200',
          )}
        >
          {option === 'metric' ? 'Metric' : 'Imperial'}
        </button>
      ))}
    </fieldset>
  )
}

export function Dashboard() {
  const { result, isDemo, displayUnits, setDisplayUnits, clear } = useActivities()
  const activities = useMemo(() => result?.activities ?? [], [result])
  const years = useMemo(() => availableYears(activities), [activities])
  const [year, setYear] = useState<number | 'all'>(() => years[0] ?? 'all')
  const [selectedTypes, setSelectedTypes] = useState<ActivityType[]>([])

  const effectiveYear: number | 'all' =
    year === 'all' || years.includes(year) ? year : (years[0] ?? 'all')
  // Sport chips list every type in the file (not just the selected year), so picking a sport
  // that has no activities in that year leads to the empty state with a clear way back.
  const typeOptions = useMemo(() => {
    const present = new Set(activities.map((activity) => activity.type))
    return TYPE_ORDER.filter((type) => present.has(type))
  }, [activities])
  const effectiveTypes = selectedTypes
  const filtered = useMemo(
    () => filterActivities(activities, { year: effectiveYear, types: effectiveTypes }),
    [activities, effectiveYear, effectiveTypes],
  )

  const totals = useMemo(() => computeTotals(filtered), [filtered])
  const months = useMemo(() => monthlySummaries(filtered), [filtered])
  const weekdays = useMemo(() => dayOfWeekBreakdown(filtered), [filtered])
  const streak = useMemo(() => longestStreak(filtered), [filtered])
  const week = useMemo(() => biggestWeek(filtered), [filtered])
  const month = useMemo(() => biggestMonth(filtered), [filtered])
  const top = useMemo(
    () => topActivities(filtered, totals.distanceM > 0 ? 'distance' : 'duration', 5),
    [filtered, totals.distanceM],
  )

  if (!result) return null

  const units = displayUnits
  const hasFilters = effectiveYear !== 'all' || effectiveTypes.length > 0
  const maxMonthDistance = Math.max(1, ...months.map((m) => m.distanceM))
  const maxMonthCount = Math.max(1, ...months.map((m) => m.count))
  const useMonthDistance = totals.distanceM > 0
  const maxWeekday = Math.max(1, ...weekdays.map((d) => d.count))

  const kpis: Kpi[] = [
    {
      label: 'Activities',
      value: formatNumber(totals.count),
      hint: `${formatNumber(totals.activeDays)} active day${totals.activeDays === 1 ? '' : 's'}`,
    },
  ]
  if (totals.distanceM > 0) {
    kpis.push({
      label: 'Distance',
      value: formatDistance(totals.distanceM, units),
      hint: 'across all sports',
    })
  }
  if (totals.movingTimeS > 0) {
    kpis.push({
      label: 'Moving time',
      value: formatDurationLong(totals.movingTimeS),
      hint:
        totals.elapsedTimeS > totals.movingTimeS
          ? `${formatDurationLong(totals.elapsedTimeS)} elapsed`
          : 'time in motion',
    })
  }
  if (totals.elevationGainM > 0) {
    kpis.push({
      label: 'Elevation gain',
      value: formatElevation(totals.elevationGainM, units),
      hint: 'climbed',
    })
  }
  if (totals.calories > 0) {
    kpis.push({
      label: 'Calories',
      value: formatNumber(Math.round(totals.calories)),
      hint: 'burned',
    })
  }
  if (totals.steps > 0) {
    kpis.push({
      label: 'Steps',
      value: formatNumber(Math.round(totals.steps)),
      hint: 'recorded in workouts',
    })
  }

  function clearFilters() {
    setYear('all')
    setSelectedTypes([])
  }

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-56 left-1/3 h-[30rem] w-[30rem] rounded-full bg-leaf-500/15 blur-3xl" />
        <div className="absolute top-40 -right-40 h-[28rem] w-[28rem] rounded-full bg-azure-500/15 blur-3xl" />
      </div>

      <header className="relative border-b border-white/5 bg-ink-950/60 backdrop-blur-sm">
        <div className="mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-3 px-6 py-4 sm:px-10">
          <span className="bg-linear-to-r from-leaf-400 via-aqua-400 to-azure-400 bg-clip-text text-2xl leading-none font-black tracking-tight text-transparent">
            wrapped
          </span>
          <span className="hidden h-5 w-px bg-white/10 sm:block" />
          <div className="flex min-w-0 flex-wrap items-center gap-2">
            <SourceBadge source={result.source} />
            {result.fileName ? (
              <span className="truncate text-xs text-slate-400">{result.fileName}</span>
            ) : null}
            {isDemo ? (
              <span className="text-aqua-100 rounded-full border border-aqua-400/25 bg-aqua-400/10 px-2.5 py-1 text-xs font-medium">
                Sample data
              </span>
            ) : null}
          </div>
          <div className="ml-auto flex items-center gap-2">
            <UnitToggle units={units} onChange={setDisplayUnits} />
            <button
              type="button"
              onClick={clear}
              className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400"
            >
              New import
            </button>
          </div>
        </div>
      </header>

      <main className="relative mx-auto w-full max-w-6xl space-y-8 px-6 py-8 sm:px-10">
        <div className="flex flex-wrap items-end justify-between gap-4">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-slate-400 uppercase">
              Dashboard
            </p>
            <h1 className="mt-1 text-3xl font-bold tracking-tight text-white sm:text-4xl">
              {effectiveYear === 'all' ? 'All time' : effectiveYear} in motion
            </h1>
          </div>
          <p className="text-sm text-slate-400">
            {formatNumber(filtered.length)} of {formatNumber(activities.length)} activities shown
          </p>
        </div>

        {result.issues.length > 0 ? (
          <p className="rounded-xl border border-amber-400/25 bg-amber-400/5 px-4 py-2.5 text-xs text-amber-100">
            {formatNumber(result.issues.length)} row
            {result.issues.length === 1 ? '' : 's'} from the file could not be read and{' '}
            {result.issues.length === 1 ? 'was' : 'were'} skipped.
          </p>
        ) : null}

        <section aria-label="Filters" className="space-y-3">
          <div className="flex flex-wrap items-center gap-2">
            <span className="mr-1 text-xs font-semibold tracking-wider text-slate-500 uppercase">
              Year
            </span>
            {(['all', ...years] as const).map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={effectiveYear === option}
                onClick={() => setYear(option)}
                className={clsx(
                  'rounded-full border px-3.5 py-1.5 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400',
                  effectiveYear === option
                    ? 'border-transparent bg-linear-to-r from-leaf-500 via-aqua-500 to-azure-500 text-ink-950'
                    : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10',
                )}
              >
                {option === 'all' ? 'All time' : option}
              </button>
            ))}
          </div>

          {typeOptions.length > 1 ? (
            <div className="flex flex-wrap items-center gap-2">
              <span className="mr-1 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                Sport
              </span>
              {typeOptions.map((type) => {
                const active = effectiveTypes.includes(type)
                return (
                  <button
                    key={type}
                    type="button"
                    aria-pressed={active}
                    onClick={() =>
                      setSelectedTypes((current) =>
                        current.includes(type)
                          ? current.filter((t) => t !== type)
                          : [...current, type],
                      )
                    }
                    className={clsx(
                      'inline-flex items-center gap-1.5 rounded-full border px-3 py-1 text-sm transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400',
                      active
                        ? 'border-white/30 bg-white/15 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10',
                    )}
                  >
                    <span
                      aria-hidden="true"
                      className={clsx('size-2 rounded-full', TYPE_BAR_CLASS[type])}
                    />
                    {type}
                  </button>
                )
              })}
            </div>
          ) : null}
        </section>

        {totals.count === 0 ? (
          <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-10 text-center">
            <p className="text-lg font-semibold text-white">No activities match these filters</p>
            <p className="mt-1 text-sm text-slate-400">
              Try a different year or sport to see your numbers.
            </p>
            {hasFilters ? (
              <button
                type="button"
                onClick={clearFilters}
                className="mt-5 rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-100 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400"
              >
                Clear filters
              </button>
            ) : null}
          </section>
        ) : (
          <>
            <section
              aria-label="Key numbers"
              className={clsx(
                'grid gap-4 sm:grid-cols-2',
                kpis.length === 4 ? 'lg:grid-cols-4' : 'lg:grid-cols-3',
              )}
            >
              {kpis.map((kpi) => (
                <div
                  key={kpi.label}
                  className="rounded-2xl border border-white/10 bg-white/[0.04] p-5"
                >
                  <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
                    {kpi.label}
                  </p>
                  <p className="mt-2 text-3xl font-bold tracking-tight text-white">{kpi.value}</p>
                  {kpi.hint ? <p className="mt-1 text-xs text-slate-500">{kpi.hint}</p> : null}
                </div>
              ))}
            </section>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1.5fr)_minmax(0,1fr)]">
              <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-base font-semibold text-white">By month</h2>
                  <span className="text-xs text-slate-500">
                    {useMonthDistance ? 'distance per month' : 'activities per month'}
                  </span>
                </div>
                <div className="mt-5 flex h-48 items-end gap-1.5 sm:gap-2">
                  {months.map((summary) => {
                    const value = useMonthDistance ? summary.distanceM : summary.count
                    const max = useMonthDistance ? maxMonthDistance : maxMonthCount
                    const height = value > 0 ? Math.max(4, (value / max) * 100) : 0
                    return (
                      <div
                        key={summary.month}
                        className="flex h-full min-w-0 flex-1 flex-col items-center justify-end gap-1.5"
                        title={
                          useMonthDistance
                            ? `${MONTH_FULL_LABELS[summary.month]}: ${formatDistance(summary.distanceM, units)} · ${summary.count} activities`
                            : `${MONTH_FULL_LABELS[summary.month]}: ${summary.count} activities`
                        }
                      >
                        <div className="flex h-full w-full items-end rounded-t-md bg-white/[0.03]">
                          <div
                            className="w-full rounded-t-md bg-linear-to-t from-azure-500 via-aqua-500 to-leaf-400"
                            style={{ height: `${height}%` }}
                          />
                        </div>
                        <span className="text-[10px] font-medium text-slate-500 sm:text-xs">
                          {summary.label}
                        </span>
                      </div>
                    )
                  })}
                </div>
              </section>

              <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                <h2 className="text-base font-semibold text-white">Highlights</h2>
                <dl className="mt-4 space-y-4">
                  {streak ? (
                    <div>
                      <dt className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                        Longest streak
                      </dt>
                      <dd className="mt-0.5 text-lg font-bold text-white">
                        {formatNumber(streak.days)} day{streak.days === 1 ? '' : 's'}
                        <span className="ml-2 text-xs font-normal text-slate-400">
                          {formatDayMonth(streak.start)} – {formatDayMonth(streak.end)}
                        </span>
                      </dd>
                    </div>
                  ) : null}
                  {week ? (
                    <div>
                      <dt className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                        Biggest week
                      </dt>
                      <dd className="mt-0.5 text-lg font-bold text-white">
                        {week.distanceM > 0
                          ? formatDistance(week.distanceM, units)
                          : formatDurationLong(week.movingTimeS)}
                        <span className="ml-2 text-xs font-normal text-slate-400">
                          {formatDayMonth(week.start)} – {formatDayMonth(week.end)} · {week.count}{' '}
                          activit{week.count === 1 ? 'y' : 'ies'}
                        </span>
                      </dd>
                    </div>
                  ) : null}
                  {month ? (
                    <div>
                      <dt className="text-xs font-semibold tracking-wider text-slate-500 uppercase">
                        Biggest month
                      </dt>
                      <dd className="mt-0.5 text-lg font-bold text-white">
                        {MONTH_FULL_LABELS[month.month]}
                        <span className="ml-2 text-xs font-normal text-slate-400">
                          {month.distanceM > 0
                            ? formatDistance(month.distanceM, units)
                            : formatDurationLong(month.movingTimeS)}{' '}
                          · {month.count} activit{month.count === 1 ? 'y' : 'ies'}
                        </span>
                      </dd>
                    </div>
                  ) : null}
                </dl>
              </section>
            </div>

            <div className="grid gap-6 lg:grid-cols-[minmax(0,1fr)_minmax(0,1.5fr)]">
              <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                <h2 className="text-base font-semibold text-white">By sport</h2>
                <ul className="mt-4 space-y-3.5">
                  {totals.byType.map((entry) => {
                    const share =
                      totals.movingTimeS > 0
                        ? entry.movingTimeS / totals.movingTimeS
                        : entry.count / Math.max(1, totals.count)
                    return (
                      <li key={entry.type}>
                        <div className="flex items-baseline justify-between gap-3 text-sm">
                          <span className={clsx('font-semibold', TYPE_TEXT_CLASS[entry.type])}>
                            {entry.type}
                          </span>
                          <span className="text-xs text-slate-400 tabular-nums">
                            {entry.count} × ·{' '}
                            {entry.distanceM > 0
                              ? formatDistance(entry.distanceM, units)
                              : formatDurationLong(entry.movingTimeS)}
                          </span>
                        </div>
                        <div className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-white/5">
                          <div
                            className={clsx('h-full rounded-full', TYPE_BAR_CLASS[entry.type])}
                            style={{ width: `${Math.max(2, share * 100)}%` }}
                          />
                        </div>
                      </li>
                    )
                  })}
                </ul>

                <h3 className="mt-6 text-xs font-semibold tracking-wider text-slate-500 uppercase">
                  By weekday
                </h3>
                <div className="mt-3 flex h-24 items-end gap-1.5">
                  {weekdays.map((day) => (
                    <div
                      key={day.day}
                      className="flex h-full flex-1 flex-col items-center justify-end gap-1"
                      title={`${day.label}: ${day.count} activit${day.count === 1 ? 'y' : 'ies'}`}
                    >
                      <div className="flex h-full w-full items-end rounded-t bg-white/[0.03]">
                        <div
                          className="w-full rounded-t bg-aqua-400/80"
                          style={{
                            height: `${day.count > 0 ? Math.max(6, (day.count / maxWeekday) * 100) : 0}%`,
                          }}
                        />
                      </div>
                      <span className="text-[10px] text-slate-500">{day.label}</span>
                    </div>
                  ))}
                </div>
              </section>

              <section className="rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                <div className="flex items-baseline justify-between gap-3">
                  <h2 className="text-base font-semibold text-white">Biggest activities</h2>
                  <span className="text-xs text-slate-500">
                    {totals.distanceM > 0 ? 'by distance' : 'by moving time'}
                  </span>
                </div>
                <ol className="mt-4 divide-y divide-white/5">
                  {top.map((activity, index) => (
                    <li
                      key={activity.id}
                      className="flex items-center gap-4 py-3 first:pt-0 last:pb-0"
                    >
                      <span className="w-5 shrink-0 text-sm font-bold text-slate-600 tabular-nums">
                        {index + 1}
                      </span>
                      <div className="min-w-0 flex-1">
                        <p className="truncate text-sm font-semibold text-slate-100">
                          {activity.name || activity.rawType || activity.type}
                        </p>
                        <p className="mt-0.5 text-xs text-slate-500">
                          <span className={TYPE_TEXT_CLASS[activity.type]}>{activity.type}</span>
                          {' · '}
                          {formatDateMedium(activity.date)}
                        </p>
                      </div>
                      <div className="shrink-0 text-right">
                        <p className="text-sm font-semibold text-white tabular-nums">
                          {activity.distanceM !== undefined && activity.distanceM > 0
                            ? formatDistance(activity.distanceM, units)
                            : formatDurationLong(activity.movingTimeS ?? 0)}
                        </p>
                        {activity.distanceM !== undefined &&
                        activity.distanceM > 0 &&
                        activity.movingTimeS !== undefined ? (
                          <p className="mt-0.5 text-xs text-slate-500 tabular-nums">
                            {formatDurationLong(activity.movingTimeS)}
                          </p>
                        ) : null}
                      </div>
                    </li>
                  ))}
                </ol>
              </section>
            </div>
          </>
        )}

        <footer className="flex flex-wrap items-center justify-between gap-2 pt-2 text-xs text-slate-500">
          <span>Everything stays on this device.</span>
          <a
            href="https://github.com/jonaswirth/wrapped"
            className="text-slate-400 underline decoration-slate-700 underline-offset-4 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400"
          >
            Source on GitHub
          </a>
        </footer>
      </main>
    </div>
  )
}
