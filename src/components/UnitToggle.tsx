import clsx from 'clsx'
import type { UnitSystem } from '../lib/schema'

export function UnitToggle({
  units,
  onChange,
}: {
  units: UnitSystem
  onChange(units: UnitSystem): void
}) {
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
