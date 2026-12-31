import clsx from 'clsx'
import { useMemo, useState } from 'react'
import { Reveal } from '../../../components/Reveal'
import { MONTH_FULL_LABELS } from '../../../lib/dates'
import { formatDistance, formatDurationLong, formatNumber } from '../../../lib/format'
import type { ActivityType } from '../../../lib/schema'
import {
  filterActivities,
  monthlySummaries,
  mostActiveMonth,
  presentActivityTypes,
} from '../../../lib/stats'
import { joinWithAnd } from '../../../lib/text'
import type { SlideProps } from '../storyContext'
import { SportFilter } from './SportFilter'
import { Stat } from './Stat'

/** Slide 5: the month with the most moving time, highlighted against all 12 months. */
export function BiggestMonthSlide({ context }: SlideProps) {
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
  const months = useMemo(() => monthlySummaries(filtered), [filtered])
  const winner = useMemo(() => mostActiveMonth(filtered), [filtered])

  const sportsPhrase = activeTypes.length > 0 ? joinWithAnd(activeTypes) : ''
  const scope = sportsPhrase ? ` for ${sportsPhrase}` : ''
  const maxTime = Math.max(...months.map((month) => month.movingTimeS), 1)

  // The registry only shows this slide when the unfiltered year has moving time; an empty
  // filtered view is handled below so the sport chips stay usable.
  if (!winner && sportsPhrase === '') return null

  return (
    <div>
      <Reveal>
        <p className="text-xs font-semibold tracking-[0.2em] text-aqua-400 uppercase">
          Your biggest month · {year}
        </p>
      </Reveal>

      <Reveal delay={0.06}>
        <h1 className="mt-3 max-w-4xl text-4xl leading-[1.05] font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
          {winner ? (
            <>
              <span className="bg-linear-to-r from-leaf-400 via-aqua-400 to-azure-400 bg-clip-text text-transparent">
                {MONTH_FULL_LABELS[winner.month]}
              </span>{' '}
              was your month.
            </>
          ) : (
            'No month stood out.'
          )}
        </h1>
      </Reveal>

      <Reveal delay={0.12}>
        <p className="mt-5 max-w-2xl text-base text-slate-300 sm:text-lg">
          {winner ? (
            <>
              You logged{' '}
              <span className="font-semibold text-white">
                {formatNumber(winner.count)} {winner.count === 1 ? 'activity' : 'activities'}
              </span>{' '}
              and spent{' '}
              <span className="font-semibold text-white">
                {formatDurationLong(winner.movingTimeS)}
              </span>{' '}
              in motion — more than any other month in {year}.
            </>
          ) : sportsPhrase ? (
            `None of your ${sportsPhrase} activities in ${year} have moving time recorded.`
          ) : (
            `None of your activities in ${year} have moving time recorded.`
          )}
        </p>
      </Reveal>

      {typeOptions.length > 1 ? (
        <Reveal delay={0.15} className="mt-5">
          <SportFilter types={typeOptions} selected={activeTypes} onChange={setSelectedTypes} />
        </Reveal>
      ) : null}

      {winner ? (
        <>
          <Reveal delay={0.18} className="mt-6">
            <figure
              aria-label={`Monthly moving time${scope} in ${year}. ${MONTH_FULL_LABELS[winner.month]} was the most active month with ${formatDurationLong(winner.movingTimeS)} across ${formatNumber(winner.count)} ${winner.count === 1 ? 'activity' : 'activities'}.`}
              className="m-0 rounded-2xl border border-white/10 bg-white/[0.03] p-4 sm:p-5"
            >
              <figcaption className="sr-only">
                Monthly moving time{scope} in {year}. {MONTH_FULL_LABELS[winner.month]} was the most
                active month with {formatDurationLong(winner.movingTimeS)} across{' '}
                {formatNumber(winner.count)} {winner.count === 1 ? 'activity' : 'activities'}.
              </figcaption>
              <div aria-hidden="true" className="flex h-32 items-end gap-1.5 sm:h-40 sm:gap-2">
                {months.map((month) => {
                  const isWinner = month.month === winner.month
                  const ratio = month.movingTimeS / maxTime
                  return (
                    <div
                      key={month.month}
                      className="flex h-full min-w-0 flex-1 flex-col justify-end"
                    >
                      <div
                        title={`${MONTH_FULL_LABELS[month.month]}: ${formatDurationLong(month.movingTimeS)}`}
                        className={clsx(
                          'w-full rounded-t-md',
                          isWinner
                            ? 'bg-linear-to-t from-leaf-400 via-aqua-400 to-azure-400'
                            : month.movingTimeS > 0
                              ? 'bg-white/15'
                              : 'bg-white/[0.04]',
                        )}
                        style={{
                          height: month.movingTimeS > 0 ? `${Math.max(3, ratio * 100)}%` : '2px',
                        }}
                      />
                    </div>
                  )
                })}
              </div>
              <div aria-hidden="true" className="mt-2 flex gap-1.5 sm:gap-2">
                {months.map((month) => (
                  <span
                    key={month.month}
                    className={clsx(
                      'flex-1 text-center text-[9px] font-semibold uppercase sm:text-[10px]',
                      month.month === winner.month ? 'text-white' : 'text-slate-500',
                    )}
                  >
                    {month.label}
                  </span>
                ))}
              </div>
            </figure>
          </Reveal>

          <div
            className={clsx(
              'mt-4 grid gap-3',
              winner.distanceM > 0 ? 'sm:grid-cols-3' : 'sm:grid-cols-2',
            )}
          >
            <Reveal delay={0.24}>
              <Stat label="Moving time" value={formatDurationLong(winner.movingTimeS)} />
            </Reveal>
            <Reveal delay={0.28}>
              <Stat label="Activities" value={formatNumber(winner.count)} />
            </Reveal>
            {winner.distanceM > 0 ? (
              <Reveal delay={0.32}>
                <Stat label="Distance" value={formatDistance(winner.distanceM, units)} />
              </Reveal>
            ) : null}
          </div>
        </>
      ) : (
        <Reveal delay={0.18} className="mt-6">
          <div className="rounded-2xl border border-white/10 bg-white/[0.03] p-6 text-sm text-slate-300">
            Pick another sport or All to see your biggest month.
          </div>
        </Reveal>
      )}
    </div>
  )
}
