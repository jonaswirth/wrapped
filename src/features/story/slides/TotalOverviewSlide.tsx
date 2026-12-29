import clsx from 'clsx'
import { useMemo } from 'react'
import { ActivityHeatmap } from '../../../charts/ActivityHeatmap'
import { Reveal } from '../../../components/Reveal'
import {
  formatDistance,
  formatDurationLong,
  formatElevation,
  formatNumber,
} from '../../../lib/format'
import { TYPE_BAR_CLASS, TYPE_TEXT_CLASS } from '../../../lib/sportStyle'
import { computeTotals } from '../../../lib/stats'
import type { SlideProps } from '../storyContext'
import { Stat } from './Stat'

function daysInYear(year: number): number {
  return new Date(year, 1, 29).getMonth() === 1 ? 366 : 365
}

/** "a", "a and b", "a, b and c". */
function joinWithAnd(items: string[]): string {
  if (items.length <= 1) return items[0] ?? ''
  return `${items.slice(0, -1).join(', ')} and ${items[items.length - 1]}`
}

/** Slide 2: total activities, active days (calendar heatmap) and totals per sport type. */
export function TotalOverviewSlide({ context }: SlideProps) {
  const { activities, year, units } = context
  const totals = useMemo(() => computeTotals(activities), [activities])
  if (totals.count === 0) return null

  const totalDays = daysInYear(year)
  const leadParts = [
    `${formatNumber(totals.count)} ${totals.count === 1 ? 'activity' : 'activities'}`,
  ]
  if (totals.distanceM > 0) leadParts.push(`${formatDistance(totals.distanceM, units)} covered`)
  if (totals.movingTimeS > 0) leadParts.push(`${formatDurationLong(totals.movingTimeS)} in motion`)
  const maxTypeCount = totals.byType[0]?.count ?? 1

  return (
    <div>
      <Reveal>
        <p className="text-xs font-semibold tracking-[0.2em] text-aqua-400 uppercase">
          Total overview · {year}
        </p>
      </Reveal>

      <Reveal delay={0.06}>
        <h1 className="mt-3 max-w-4xl text-4xl leading-[1.05] font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
          You showed up on{' '}
          <span className="bg-linear-to-r from-leaf-400 via-aqua-400 to-azure-400 bg-clip-text text-transparent">
            {formatNumber(totals.activeDays)} of {formatNumber(totalDays)} days
          </span>
          .
        </h1>
      </Reveal>

      <Reveal delay={0.12}>
        <p className="mt-5 max-w-2xl text-base text-slate-300 sm:text-lg">
          {joinWithAnd(leadParts)} — that's how your {year} added up.
        </p>
      </Reveal>

      <div className="mt-7 grid gap-3 sm:grid-cols-3">
        <Reveal delay={0.16}>
          <Stat
            label="Activities"
            value={formatNumber(totals.count)}
            hint={
              totals.distanceM > 0
                ? `${formatDistance(totals.distanceM, units)} in total`
                : undefined
            }
          />
        </Reveal>
        <Reveal delay={0.2}>
          <Stat
            label="Active days"
            value={formatNumber(totals.activeDays)}
            hint={`of ${totalDays} days in ${year}`}
          />
        </Reveal>
        <Reveal delay={0.24}>
          <Stat
            label="Moving time"
            value={totals.movingTimeS > 0 ? formatDurationLong(totals.movingTimeS) : '—'}
            hint={
              totals.elevationGainM > 0
                ? `${formatElevation(totals.elevationGainM, units)} climbed`
                : undefined
            }
          />
        </Reveal>
      </div>

      <Reveal delay={0.3} className="mt-4">
        <ActivityHeatmap activities={activities} year={year} units={units} />
      </Reveal>

      <Reveal delay={0.36} className="mt-6">
        <h2 className="text-xs font-semibold tracking-wider text-slate-400 uppercase">
          Your sport mix
        </h2>
        <ul className="mt-3 grid gap-2 sm:grid-cols-2">
          {totals.byType.map((entry) => (
            <li
              key={entry.type}
              className="relative flex items-center justify-between gap-3 overflow-hidden rounded-xl border border-white/10 bg-white/[0.04] px-4 py-2.5"
            >
              <div
                aria-hidden="true"
                className={clsx('absolute inset-y-0 left-0 opacity-15', TYPE_BAR_CLASS[entry.type])}
                style={{ width: `${(entry.count / maxTypeCount) * 100}%` }}
              />
              <span className="relative flex items-center gap-2 text-sm font-semibold">
                <span
                  aria-hidden="true"
                  className={clsx('size-2 rounded-full', TYPE_BAR_CLASS[entry.type])}
                />
                <span className={TYPE_TEXT_CLASS[entry.type]}>{entry.type}</span>
              </span>
              <span className="relative text-right text-xs text-slate-400 tabular-nums">
                <span className="font-semibold text-slate-200">{formatNumber(entry.count)}×</span>
                {entry.distanceM > 0 ? ` · ${formatDistance(entry.distanceM, units)}` : ''}
                {entry.movingTimeS > 0 ? ` · ${formatDurationLong(entry.movingTimeS)}` : ''}
              </span>
            </li>
          ))}
        </ul>
      </Reveal>
    </div>
  )
}
