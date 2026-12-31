import clsx from 'clsx'
import { useMemo } from 'react'
import { Reveal } from '../../../components/Reveal'
import { distanceEquivalent } from '../../../lib/distanceEquivalents'
import {
  formatDistance,
  formatDurationLong,
  formatElevation,
  formatNumber,
  formatPercent,
} from '../../../lib/format'
import { SPORT_IDENTITY, TYPE_BAR_CLASS } from '../../../lib/sportStyle'
import { computeTotals } from '../../../lib/stats'
import type { SlideProps } from '../storyContext'
import { Stat } from './Stat'

/** Slide 3: aggregate totals for the most frequently recorded activity type. */
export function MostCommonSlide({ context }: SlideProps) {
  const { activities, year, units } = context
  const totals = useMemo(() => computeTotals(activities), [activities])
  const top = totals.byType[0]
  if (!top) return null

  const share = totals.count > 0 ? top.count / totals.count : 0
  const avgTime = top.count > 0 ? top.movingTimeS / top.count : 0
  const avgDistance = top.count > 0 ? top.distanceM / top.count : 0
  const typeLower = top.type.toLowerCase()
  const activityWord = top.count === 1 ? 'activity' : 'activities'
  const equivalent = distanceEquivalent(top.type, top.distanceM)

  return (
    <div>
      <Reveal>
        <p className="text-xs font-semibold tracking-[0.2em] text-azure-400 uppercase">
          Most common activity · {year}
        </p>
      </Reveal>

      <Reveal delay={0.06}>
        <h1 className="mt-3 max-w-4xl text-4xl leading-[1.05] font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
          You're{' '}
          <span className="bg-linear-to-r from-leaf-400 via-aqua-400 to-azure-400 bg-clip-text text-transparent">
            {SPORT_IDENTITY[top.type]}
          </span>{' '}
          at heart.
        </h1>
      </Reveal>

      <Reveal delay={0.12}>
        <p className="mt-5 max-w-2xl text-base text-slate-300 sm:text-lg">
          You logged <span className="font-semibold text-white">{formatNumber(top.count)}</span>{' '}
          {typeLower} {activityWord} in {year} — {formatPercent(share)} of everything you did.
        </p>
      </Reveal>

      <Reveal delay={0.18} className="mt-6">
        <div className="h-2.5 w-full max-w-xl overflow-hidden rounded-full bg-white/5">
          <div
            className={clsx('h-full rounded-full', TYPE_BAR_CLASS[top.type])}
            style={{ width: `${Math.max(3, share * 100)}%` }}
          />
        </div>
      </Reveal>

      <div className="mt-8 grid gap-4 sm:grid-cols-2">
        <Reveal delay={0.24}>
          <Stat
            large
            label="Total time"
            value={top.movingTimeS > 0 ? formatDurationLong(top.movingTimeS) : '—'}
            hint={
              avgTime > 0 ? `${formatDurationLong(avgTime)} per activity on average` : undefined
            }
          />
        </Reveal>
        <Reveal delay={0.3}>
          <Stat
            large
            label="Total distance"
            value={top.distanceM > 0 ? formatDistance(top.distanceM, units) : '—'}
            hint={
              avgDistance > 0
                ? `${formatDistance(avgDistance, units)} per activity on average`
                : 'not tracked for this sport'
            }
          />
        </Reveal>
      </div>

      {equivalent ? (
        <Reveal delay={0.36}>
          <p className="mt-6 text-base text-slate-300">
            That's about the distance of{' '}
            <span className="font-semibold text-white">{equivalent.text}</span>
            <span className="text-slate-500"> ({equivalent.referenceLabel} each)</span>.
          </p>
        </Reveal>
      ) : null}

      {top.elevationGainM > 0 ? (
        <Reveal delay={0.42}>
          <p className="mt-2 text-base text-slate-300">
            Across those {formatNumber(top.count)} activities you climbed{' '}
            <span className="font-semibold text-white">
              {formatElevation(top.elevationGainM, units)}
            </span>
            .
          </p>
        </Reveal>
      ) : null}
    </div>
  )
}
