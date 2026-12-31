import clsx from 'clsx'
import type { ActivityType } from '../../../lib/schema'
import { TYPE_BAR_CLASS } from '../../../lib/sportStyle'

export interface SportFilterProps {
  /** Sport types to offer as toggle chips, in display order. */
  types: ActivityType[]
  /** Selected types; empty means all sports. */
  selected: ActivityType[]
  onChange(selected: ActivityType[]): void
}

const CHIP_BASE =
  'inline-flex items-center gap-1.5 rounded-full border px-2.5 py-1 text-xs font-medium transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400'
const CHIP_ACTIVE = 'border-white/30 bg-white/15 text-white'
const CHIP_IDLE = 'border-white/10 bg-white/5 text-slate-300 hover:bg-white/10'

/** Multi-select sport toggle chips for story slides. Hidden when there is only one sport. */
export function SportFilter({ types, selected, onChange }: SportFilterProps) {
  if (types.length < 2) return null

  return (
    <fieldset
      aria-label="Filter by sport"
      className="m-0 flex min-w-0 flex-wrap items-center gap-1.5 border-0 p-0"
    >
      <span className="mr-1 text-xs font-semibold tracking-wider text-slate-500 uppercase">
        Sport
      </span>
      <button
        type="button"
        aria-pressed={selected.length === 0}
        onClick={() => onChange([])}
        className={clsx(CHIP_BASE, selected.length === 0 ? CHIP_ACTIVE : CHIP_IDLE)}
      >
        All
      </button>
      {types.map((type) => {
        const active = selected.includes(type)
        return (
          <button
            key={type}
            type="button"
            aria-pressed={active}
            onClick={() =>
              onChange(active ? selected.filter((t) => t !== type) : [...selected, type])
            }
            className={clsx(CHIP_BASE, active ? CHIP_ACTIVE : CHIP_IDLE)}
          >
            <span
              aria-hidden="true"
              className={clsx('size-2 rounded-full', TYPE_BAR_CLASS[type])}
            />
            {type}
          </button>
        )
      })}
    </fieldset>
  )
}
