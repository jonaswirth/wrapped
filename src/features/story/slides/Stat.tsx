import clsx from 'clsx'

/** Large label + value block shared by story slides. */
export function Stat({
  label,
  value,
  hint,
  large = false,
  className,
}: {
  label: string
  value: string
  hint?: string
  /** Use the larger type scale for feature stats. */
  large?: boolean
  className?: string
}) {
  return (
    <div
      className={clsx(
        'rounded-2xl border border-white/10 bg-white/[0.04] backdrop-blur-sm',
        large ? 'px-5 py-5 sm:px-6 sm:py-6' : 'px-5 py-4',
        className,
      )}
    >
      <p className="text-xs font-semibold tracking-wider text-slate-400 uppercase">{label}</p>
      <p
        className={clsx(
          'mt-1.5 font-bold tracking-tight text-white tabular-nums',
          large ? 'text-4xl sm:text-5xl' : 'text-3xl sm:text-4xl',
        )}
      >
        {value}
      </p>
      {hint ? <p className="mt-1.5 text-xs text-slate-400">{hint}</p> : null}
    </div>
  )
}
