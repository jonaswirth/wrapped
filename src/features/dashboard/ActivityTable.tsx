import { useMemo } from 'react'
import { formatDateMedium } from '../../lib/dates'
import { formatDistance, formatDurationLong, formatElevation, formatNumber } from '../../lib/format'
import type { Activity, UnitSystem } from '../../lib/schema'
import { TYPE_TEXT_CLASS } from '../../lib/sportStyle'

export interface ActivityTableProps {
  /** Activities to list, newest first. */
  activities: Activity[]
  units: UnitSystem
}

function metric(value: number | undefined, format: (value: number) => string): string {
  return value !== undefined && value > 0 ? format(value) : '—'
}

/** Full activity list for the dashboard, respecting the active year and sport filters. */
export function ActivityTable({ activities, units }: ActivityTableProps) {
  const rows = useMemo(
    () => [...activities].sort((a, b) => b.date.getTime() - a.date.getTime()),
    [activities],
  )

  return (
    <section
      aria-labelledby="all-activities-heading"
      className="rounded-2xl border border-white/10 bg-white/[0.04] p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="all-activities-heading" className="text-base font-semibold text-white">
          All activities
        </h2>
        <span className="text-xs text-slate-500">
          {formatNumber(rows.length)} {rows.length === 1 ? 'activity' : 'activities'} · newest first
        </span>
      </div>

      <div className="mt-4 max-h-[32rem] overflow-auto rounded-xl border border-white/5">
        <table className="w-full min-w-[44rem] border-collapse text-left text-sm">
          <thead className="sticky top-0 z-10 bg-ink-900/95 backdrop-blur-sm">
            <tr className="text-xs tracking-wider text-slate-500 uppercase">
              <th scope="col" className="px-4 py-3 font-semibold">
                Date
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Activity
              </th>
              <th scope="col" className="px-4 py-3 font-semibold">
                Sport
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Distance
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Time
              </th>
              <th scope="col" className="px-4 py-3 text-right font-semibold">
                Elevation
              </th>
            </tr>
          </thead>
          <tbody className="divide-y divide-white/5">
            {rows.map((activity) => (
              <tr key={activity.id} className="transition-colors hover:bg-white/[0.03]">
                <td className="px-4 py-3 text-xs whitespace-nowrap text-slate-400 tabular-nums">
                  {formatDateMedium(activity.date)}
                </td>
                <td className="max-w-[18rem] truncate px-4 py-3 font-medium text-slate-100">
                  {activity.name || activity.rawType || activity.type}
                </td>
                <td className="px-4 py-3">
                  <span className={TYPE_TEXT_CLASS[activity.type]}>{activity.type}</span>
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap text-slate-200 tabular-nums">
                  {metric(activity.distanceM, (value) => formatDistance(value, units))}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap text-slate-200 tabular-nums">
                  {metric(activity.movingTimeS, formatDurationLong)}
                </td>
                <td className="px-4 py-3 text-right whitespace-nowrap text-slate-200 tabular-nums">
                  {metric(activity.elevationGainM, (value) => formatElevation(value, units))}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      </div>
    </section>
  )
}
