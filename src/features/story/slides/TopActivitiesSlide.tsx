import clsx from 'clsx'
import { useMemo } from 'react'
import { Reveal } from '../../../components/Reveal'
import { formatDateMedium } from '../../../lib/dates'
import { formatDistance, formatDurationLong, formatElevation } from '../../../lib/format'
import type { Activity } from '../../../lib/schema'
import { TYPE_TEXT_CLASS } from '../../../lib/sportStyle'
import { topActivities, type ActivityRanking } from '../../../lib/stats'
import { joinWithAnd } from '../../../lib/text'
import type { SlideProps } from '../storyContext'

interface RecordDef {
  key: ActivityRanking
  label: string
  noun: string
}

const RECORDS: RecordDef[] = [
  { key: 'duration', label: 'Most time', noun: 'time' },
  { key: 'distance', label: 'Most distance', noun: 'distance' },
  { key: 'elevation', label: 'Most elevation', noun: 'climbing' },
]

interface ActivityRecord extends RecordDef {
  activity: Activity
  value: string
}

/** Slide 7: record-holder activities for time, distance and elevation gain. */
export function TopActivitiesSlide({ context }: SlideProps) {
  const { activities, year, units } = context
  const records = useMemo<ActivityRecord[]>(() => {
    return RECORDS.flatMap((def) => {
      const activity = topActivities(activities, def.key, 1)[0]
      if (!activity) return []
      let value: string
      if (def.key === 'duration') value = formatDurationLong(activity.movingTimeS ?? 0)
      else if (def.key === 'distance') value = formatDistance(activity.distanceM ?? 0, units)
      else value = formatElevation(activity.elevationGainM ?? 0, units)
      return [{ ...def, activity, value }]
    })
  }, [activities, units])
  if (records.length === 0) return null

  const lead =
    records.length === 1
      ? `Your record for ${records[0].noun} in ${year}.`
      : `Your records for ${joinWithAnd(records.map((record) => record.noun))} in ${year}.`
  const columns =
    records.length === 3 ? 'sm:grid-cols-3' : records.length === 2 ? 'sm:grid-cols-2' : ''

  return (
    <div>
      <Reveal>
        <p className="text-xs font-semibold tracking-[0.2em] text-aqua-400 uppercase">
          Top activities · {year}
        </p>
      </Reveal>

      <Reveal delay={0.06}>
        <h1 className="mt-3 max-w-4xl text-4xl leading-[1.05] font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
          Your{' '}
          <span className="bg-linear-to-r from-leaf-400 via-aqua-400 to-azure-400 bg-clip-text text-transparent">
            standout days
          </span>
          .
        </h1>
      </Reveal>

      <Reveal delay={0.12}>
        <p className="mt-5 max-w-2xl text-base text-slate-300 sm:text-lg">{lead}</p>
      </Reveal>

      <div className={clsx('mt-7 grid gap-4', columns)}>
        {records.map((record, index) => {
          const activity = record.activity
          const name = activity.name || activity.rawType || activity.type
          return (
            <Reveal key={record.key} delay={0.16 + index * 0.08}>
              <article className="flex h-full flex-col rounded-2xl border border-white/10 bg-white/[0.04] p-5">
                <p className="text-[11px] font-semibold tracking-wider text-slate-400 uppercase">
                  {record.label}
                </p>
                <p className="mt-2 bg-linear-to-r from-leaf-400 via-aqua-400 to-azure-400 bg-clip-text text-3xl font-black tracking-tight text-transparent tabular-nums sm:text-4xl">
                  {record.value}
                </p>
                <div className="mt-auto pt-5">
                  <h2 className="text-lg leading-snug font-bold text-white">{name}</h2>
                  <p className="mt-1 text-xs text-slate-400">
                    {formatDateMedium(activity.date)} ·{' '}
                    <span className={TYPE_TEXT_CLASS[activity.type]}>{activity.type}</span>
                  </p>
                </div>
              </article>
            </Reveal>
          )
        })}
      </div>
    </div>
  )
}
