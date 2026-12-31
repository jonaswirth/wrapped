import { useMemo } from 'react'
import { Reveal } from '../../../components/Reveal'
import { formatDistance, formatDurationLong, formatNumber } from '../../../lib/format'
import { computeTotals } from '../../../lib/stats'
import { joinWithAnd } from '../../../lib/text'
import type { SlideProps } from '../storyContext'

/** Final slide: closes the year with a quick recap and points to the next one. */
export function GoodbyeSlide({ context, onContinue }: SlideProps) {
  const { activities, year, units } = context
  const totals = useMemo(() => computeTotals(activities), [activities])
  const parts = [
    `logged ${formatNumber(totals.count)} ${totals.count === 1 ? 'activity' : 'activities'}`,
  ]
  if (totals.distanceM > 0) parts.push(`covered ${formatDistance(totals.distanceM, units)}`)
  if (totals.movingTimeS > 0) {
    parts.push(`spent ${formatDurationLong(totals.movingTimeS)} in motion`)
  }
  const nextYear = year + 1

  return (
    <div className="py-4 sm:py-8">
      <Reveal>
        <p className="text-xs font-semibold tracking-[0.2em] text-leaf-400 uppercase">
          Until next year · {year}
        </p>
      </Reveal>

      <Reveal delay={0.06}>
        <h1 className="mt-3 max-w-4xl text-4xl leading-[1.05] font-black tracking-tight text-white sm:text-5xl lg:text-6xl">
          That was your {year},{' '}
          <span className="bg-linear-to-r from-leaf-400 via-aqua-400 to-azure-400 bg-clip-text text-transparent">
            see you in {nextYear}.
          </span>
        </h1>
      </Reveal>

      <Reveal delay={0.12}>
        <p className="mt-5 max-w-2xl text-base text-slate-300 sm:text-lg">
          You {joinWithAnd(parts)}. Not a bad year at all.
        </p>
      </Reveal>

      <Reveal delay={0.2} className="mt-10">
        <button
          type="button"
          onClick={onContinue}
          className="inline-flex items-center gap-2.5 rounded-2xl bg-linear-to-r from-leaf-500 via-aqua-500 to-azure-500 px-7 py-4 text-base font-bold text-ink-950 shadow-xl shadow-aqua-500/25 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400 sm:text-lg"
        >
          Continue to dashboard
          <span aria-hidden="true">→</span>
        </button>
      </Reveal>
    </div>
  )
}
