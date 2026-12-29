import clsx from 'clsx'
import { useMemo, useState } from 'react'
import { checkGarminSpeedConsistency, importTable, type CsvTable } from '../../lib/adapters'
import { formatDateMedium, pad2 } from '../../lib/dates'
import {
  formatDistance,
  formatDurationLong,
  formatElevation,
  formatNumber,
  formatPercent,
} from '../../lib/format'
import type { ImportResult, UnitSystem } from '../../lib/schema'
import { defaultUnitSystem } from '../../lib/units'

const UNIT_CHOICES: { value: UnitSystem; label: string; hint: string }[] = [
  { value: 'metric', label: 'Metric', hint: 'km · m · km/h' },
  { value: 'imperial', label: 'Imperial', hint: 'mi · ft · mph' },
]

const PREVIEW_ROW_COUNT = 5
const MAX_ISSUES_SHOWN = 4

export interface ConfirmImportProps {
  table: CsvTable
  fileName?: string
  isDemo: boolean
  onCancel(): void
  onConfirm(result: ImportResult, meta: { isDemo: boolean; displayUnits: UnitSystem }): void
}

export function ConfirmImport({
  table,
  fileName,
  isDemo,
  onCancel,
  onConfirm,
}: ConfirmImportProps) {
  const [units, setUnits] = useState<UnitSystem>(() => defaultUnitSystem())

  const importResult = useMemo(
    () => importTable(table, { unitSystem: units, fileName }),
    [table, units, fileName],
  )
  const source = importResult.source
  const speedCheck = useMemo(
    () => (source === 'garmin' ? checkGarminSpeedConsistency(table) : undefined),
    [source, table],
  )

  const previewRows = importResult.activities.slice(0, PREVIEW_ROW_COUNT)
  const importedCount = importResult.activities.length
  const issueCount = importResult.issues.length

  return (
    <section
      aria-labelledby="confirm-import-heading"
      className="rounded-3xl border border-white/10 bg-ink-900/80 p-6 shadow-2xl shadow-black/40 backdrop-blur-sm sm:p-8"
    >
      <p className="text-xs font-semibold tracking-[0.2em] text-aqua-400 uppercase">
        {isDemo ? 'Sample data' : 'Import preview'}
      </p>
      <h2
        id="confirm-import-heading"
        className="mt-2 text-2xl font-bold tracking-tight text-white sm:text-3xl"
      >
        {source === 'garmin' ? 'Garmin Connect export detected' : 'Strava bulk export detected'}
      </h2>
      <p className="mt-2 max-w-2xl text-sm leading-relaxed text-slate-400">
        {fileName ? (
          <>
            <span className="font-medium text-slate-200">{fileName}</span> ·{' '}
          </>
        ) : null}
        {formatNumber(importedCount)} activit{importedCount === 1 ? 'y' : 'ies'} ready to import.
      </p>

      <div className="mt-6 grid gap-6 lg:grid-cols-[minmax(0,0.8fr)_minmax(0,1.5fr)]">
        <div>
          <fieldset>
            <legend className="text-sm font-semibold text-slate-200">Units</legend>
            <p className="mt-1 text-sm leading-relaxed text-slate-400">
              {source === 'garmin'
                ? 'Garmin writes plain numbers without units. Pick the unit system this export was created in:'
                : 'Strava exports are always metric. Pick how you would like distances shown:'}
            </p>
            <div className="mt-3 grid grid-cols-2 gap-2">
              {UNIT_CHOICES.map((choice) => {
                const selected = units === choice.value
                return (
                  <label
                    key={choice.value}
                    className={clsx(
                      'cursor-pointer rounded-xl border px-4 py-3 transition-colors has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-leaf-400',
                      selected
                        ? 'border-leaf-400/70 bg-leaf-400/10 text-white'
                        : 'border-white/10 bg-white/5 text-slate-300 hover:border-white/20 hover:bg-white/10',
                    )}
                  >
                    <input
                      type="radio"
                      name="unit-system"
                      value={choice.value}
                      checked={selected}
                      onChange={() => setUnits(choice.value)}
                      className="sr-only"
                    />
                    <span className="block text-sm font-semibold">{choice.label}</span>
                    <span className="mt-0.5 block text-xs text-slate-400">{choice.hint}</span>
                  </label>
                )
              })}
            </div>
          </fieldset>

          {speedCheck && speedCheck.total > 0 ? (
            <p
              className={clsx(
                'mt-4 rounded-xl border px-3.5 py-3 text-xs leading-relaxed',
                speedCheck.consistent / speedCheck.total >= 0.8
                  ? 'text-aqua-100 border-aqua-400/25 bg-aqua-400/5'
                  : 'border-amber-400/30 bg-amber-400/5 text-amber-100',
              )}
            >
              <span className="font-semibold">Spot check:</span> distance ÷ moving time agrees with
              Garmin&apos;s Avg Speed on {formatNumber(speedCheck.consistent)} of{' '}
              {formatNumber(speedCheck.total)} activities (
              {formatPercent(speedCheck.consistent / speedCheck.total)}).
            </p>
          ) : null}

          {issueCount > 0 ? (
            <div className="mt-4 rounded-xl border border-amber-400/30 bg-amber-400/5 px-3.5 py-3 text-xs leading-relaxed text-amber-100">
              <p className="font-semibold">
                {formatNumber(issueCount)} row{issueCount === 1 ? '' : 's'} could not be imported
              </p>
              <ul className="mt-1.5 list-disc space-y-0.5 pl-4">
                {importResult.issues.slice(0, MAX_ISSUES_SHOWN).map((issue, index) => (
                  <li key={`${issue.row}-${index}`}>
                    Row {issue.row}: {issue.message}
                  </li>
                ))}
              </ul>
              {issueCount > MAX_ISSUES_SHOWN ? (
                <p className="mt-1">…and {issueCount - MAX_ISSUES_SHOWN} more.</p>
              ) : null}
            </div>
          ) : null}
        </div>

        <div className="min-w-0">
          <h3 className="text-sm font-semibold text-slate-200">
            Preview{' '}
            <span className="font-normal text-slate-500">
              · first {Math.min(PREVIEW_ROW_COUNT, importedCount)} of {formatNumber(importedCount)}
            </span>
          </h3>
          <div className="mt-3 overflow-x-auto rounded-xl border border-white/10">
            <table className="w-full min-w-[28rem] border-collapse text-left text-xs">
              <thead className="bg-white/5 text-slate-400">
                <tr>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Date
                  </th>
                  <th scope="col" className="px-3 py-2 font-medium">
                    Activity
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    Distance
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    Time
                  </th>
                  <th scope="col" className="px-3 py-2 text-right font-medium">
                    Elevation
                  </th>
                </tr>
              </thead>
              <tbody className="divide-y divide-white/5 text-slate-200">
                {previewRows.map((activity) => (
                  <tr key={activity.id}>
                    <td className="px-3 py-2 whitespace-nowrap text-slate-300">
                      {formatDateMedium(activity.date)}{' '}
                      <span className="text-slate-500">
                        {pad2(activity.date.getHours())}:{pad2(activity.date.getMinutes())}
                      </span>
                    </td>
                    <td className="px-3 py-2">
                      <span className="font-medium">{activity.name || activity.rawType}</span>
                      <span className="ml-2 text-slate-500">{activity.type}</span>
                    </td>
                    <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">
                      {activity.distanceM !== undefined && activity.distanceM > 0
                        ? formatDistance(activity.distanceM, units)
                        : '—'}
                    </td>
                    <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">
                      {activity.movingTimeS !== undefined
                        ? formatDurationLong(activity.movingTimeS)
                        : '—'}
                    </td>
                    <td className="px-3 py-2 text-right whitespace-nowrap tabular-nums">
                      {activity.elevationGainM !== undefined && activity.elevationGainM > 0
                        ? formatElevation(activity.elevationGainM, units)
                        : '—'}
                    </td>
                  </tr>
                ))}
                {previewRows.length === 0 ? (
                  <tr>
                    <td colSpan={5} className="px-3 py-6 text-center text-slate-400">
                      No valid activities found in this file.
                    </td>
                  </tr>
                ) : null}
              </tbody>
            </table>
          </div>
          <p className="mt-2 text-xs text-slate-500">
            Dates are read as local wall-clock times; no timezone conversion is applied.
          </p>
        </div>
      </div>

      <div className="mt-7 flex flex-wrap items-center gap-3">
        <button
          type="button"
          disabled={importedCount === 0}
          onClick={() => onConfirm(importResult, { isDemo, displayUnits: units })}
          className="rounded-xl bg-linear-to-r from-leaf-500 via-aqua-500 to-azure-500 px-5 py-2.5 text-sm font-semibold text-ink-950 shadow-lg shadow-aqua-500/20 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400 disabled:cursor-not-allowed disabled:opacity-40"
        >
          Import {formatNumber(importedCount)} activit{importedCount === 1 ? 'y' : 'ies'}
        </button>
        <button
          type="button"
          onClick={onCancel}
          className="rounded-xl border border-white/10 bg-white/5 px-4 py-2.5 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400"
        >
          {isDemo ? 'Back' : 'Choose a different file'}
        </button>
      </div>
    </section>
  )
}
