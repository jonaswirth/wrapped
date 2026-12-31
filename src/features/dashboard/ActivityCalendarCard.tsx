import { ActivityHeatmap } from '../../charts/ActivityHeatmap'
import type { Activity, UnitSystem } from '../../lib/schema'
import { availableYears } from '../../lib/stats'

export interface ActivityCalendarCardProps {
  /** Activities already narrowed by the dashboard's year and sport filters. */
  activities: Activity[]
  /** Selected dashboard year, or `'all'` to show one calendar per year with data. */
  year: number | 'all'
  units: UnitSystem
}

/** Dashboard card wrapping the GitHub-style calendar of active days. */
export function ActivityCalendarCard({ activities, year, units }: ActivityCalendarCardProps) {
  const calendarYears = year === 'all' ? availableYears(activities) : [year]
  if (calendarYears.length === 0) return null

  return (
    <section
      aria-labelledby="activity-calendar-heading"
      className="rounded-2xl border border-white/10 bg-white/[0.04] p-5"
    >
      <div className="flex flex-wrap items-baseline justify-between gap-x-3 gap-y-1">
        <h2 id="activity-calendar-heading" className="text-base font-semibold text-white">
          Activity calendar
        </h2>
        <span className="text-xs text-slate-500">Each square is a day · hover for details</span>
      </div>
      <div className="mt-4 space-y-6">
        {calendarYears.map((calendarYear, index) => (
          <div key={calendarYear}>
            {calendarYears.length > 1 ? (
              <h3 className="mb-2 text-sm font-semibold text-slate-200">{calendarYear}</h3>
            ) : null}
            <ActivityHeatmap
              activities={activities}
              year={calendarYear}
              units={units}
              framed={false}
              showLegend={index === calendarYears.length - 1}
            />
          </div>
        ))}
      </div>
    </section>
  )
}
