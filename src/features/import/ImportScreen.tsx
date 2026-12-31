import clsx from 'clsx'
import { useRef, useState, type DragEvent } from 'react'
import demoGarmin from '../../data/demo-garmin.csv?raw'
import demoStrava from '../../data/demo-strava.csv?raw'
import { detectSource, parseCsv, type CsvTable } from '../../lib/adapters'
import type { ImportResult } from '../../lib/schema'
import { useActivities } from '../../state/activitiesContext'
import { ConfirmImport } from './ConfirmImport'

interface PendingImport {
  table: CsvTable
  fileName?: string
  isDemo: boolean
}

export interface ImportScreenProps {
  /** Called after a successful import so the app can jump straight into the story. */
  onImported?(result: ImportResult): void
}

const facts = [
  { label: 'Strava', detail: 'Bulk export · activities.csv', accent: 'text-leaf-400' },
  {
    label: 'Garmin Connect',
    detail: 'Official activity CSV export',
    accent: 'text-azure-400',
  },
  {
    label: '100% local',
    detail: 'Your data never leaves this browser',
    accent: 'text-aqua-400',
  },
]

const UNKNOWN_SOURCE_ERROR =
  'Unrecognized CSV headers. Supported exports: Strava bulk export (activities.csv) and the official Garmin Connect activity CSV export.'

function Backdrop() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute inset-0 overflow-hidden">
      <div className="absolute -top-48 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-leaf-500/25 blur-3xl" />
      <div className="absolute top-24 -left-32 h-[28rem] w-[28rem] rounded-full bg-aqua-500/20 blur-3xl" />
      <div className="absolute -right-40 bottom-0 h-[30rem] w-[30rem] rounded-full bg-azure-500/25 blur-3xl" />
    </div>
  )
}

function Wordmark() {
  return (
    <p className="text-2xl leading-none font-black tracking-tight">
      <span className="bg-linear-to-r from-leaf-400 via-aqua-400 to-azure-400 bg-clip-text text-transparent">
        wrapped
      </span>
    </p>
  )
}

export function ImportScreen({ onImported }: ImportScreenProps) {
  const { commit } = useActivities()
  const [pending, setPending] = useState<PendingImport | null>(null)
  const [error, setError] = useState<string | null>(null)
  const [isDragging, setIsDragging] = useState(false)
  const fileInputRef = useRef<HTMLInputElement>(null)

  function loadText(text: string, fileName: string | undefined, isDemo: boolean) {
    const table = parseCsv(text)
    if (table.rows.length === 0) {
      setError(
        'That file has no activity rows. Choose a CSV exported from Strava or Garmin Connect.',
      )
      return
    }
    const { source } = detectSource(table.normalizedHeaders)
    if (source === 'unknown') {
      setError(UNKNOWN_SOURCE_ERROR)
      return
    }
    setError(null)
    setPending({ table, fileName, isDemo })
  }

  async function handleFile(file: File) {
    setError(null)
    try {
      const text = await file.text()
      loadText(text, file.name, false)
    } catch {
      setError(
        'Could not read that file. Please choose a plain CSV file exported from Strava or Garmin Connect.',
      )
    }
  }

  function handleDragOver(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setIsDragging(true)
  }

  function handleDragLeave(event: DragEvent<HTMLDivElement>) {
    if (event.currentTarget.contains(event.relatedTarget as Node | null)) return
    setIsDragging(false)
  }

  function handleDrop(event: DragEvent<HTMLDivElement>) {
    event.preventDefault()
    setIsDragging(false)
    const file = event.dataTransfer.files[0]
    if (file) void handleFile(file)
  }

  if (pending) {
    return (
      <div className="relative min-h-dvh">
        <Backdrop />
        <main className="relative mx-auto w-full max-w-5xl px-6 py-10 sm:px-10">
          <div className="mb-8 flex items-center justify-between">
            <Wordmark />
            <a
              href="https://github.com/jonaswirth/wrapped"
              className="text-sm text-slate-400 underline decoration-slate-700 underline-offset-4 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400"
            >
              Source on GitHub
            </a>
          </div>
          <ConfirmImport
            table={pending.table}
            fileName={pending.fileName}
            isDemo={pending.isDemo}
            onCancel={() => {
              setPending(null)
              if (fileInputRef.current) fileInputRef.current.value = ''
            }}
            onConfirm={(result, meta) => {
              commit(result, meta)
              onImported?.(result)
            }}
          />
        </main>
      </div>
    )
  }

  return (
    <div className="relative min-h-dvh overflow-hidden">
      <Backdrop />

      <main className="relative mx-auto flex min-h-dvh w-full max-w-6xl flex-col justify-center px-6 py-14 sm:px-10">
        <div className="grid items-center gap-10 lg:grid-cols-[1.05fr_0.95fr] lg:gap-14">
          <div>
            <p className="text-xs font-semibold tracking-[0.2em] text-slate-400 uppercase">
              Open source · Year in review
            </p>
            <h1 className="mt-5 text-7xl leading-none font-black tracking-tight sm:text-8xl">
              <span className="bg-linear-to-r from-leaf-400 via-aqua-400 to-azure-400 bg-clip-text text-transparent">
                wrapped
              </span>
            </h1>
            <p className="mt-6 max-w-xl text-xl font-medium text-slate-200 sm:text-2xl">
              Your year in motion.
            </p>
            <p className="mt-3 max-w-xl text-base leading-relaxed text-slate-400">
              Import your Strava or Garmin activity export and turn a year of runs, rides and hikes
              into a story worth sharing — totals, streaks, heatmaps and the moments that stood out.
              Everything is parsed right here in your browser.
            </p>

            <dl className="mt-9 grid gap-3 sm:grid-cols-3">
              {facts.map((fact) => (
                <div
                  key={fact.label}
                  className="rounded-2xl border border-white/10 bg-white/5 p-4 backdrop-blur-sm"
                >
                  <dt className={`text-sm font-semibold ${fact.accent}`}>{fact.label}</dt>
                  <dd className="mt-1 text-xs leading-relaxed text-slate-400">{fact.detail}</dd>
                </div>
              ))}
            </dl>
          </div>

          <div>
            <div
              onDragOver={handleDragOver}
              onDragLeave={handleDragLeave}
              onDrop={handleDrop}
              className={clsx(
                'rounded-3xl border-2 border-dashed p-6 shadow-2xl shadow-black/40 backdrop-blur-sm transition-colors sm:p-8',
                isDragging ? 'border-leaf-400 bg-leaf-400/10' : 'border-white/15 bg-ink-900/70',
              )}
            >
              <p className="text-lg font-semibold text-white">
                {isDragging ? 'Drop to preview your activities' : 'Drop your activity CSV here'}
              </p>
              <p className="mt-1.5 text-sm leading-relaxed text-slate-400">
                <span className="text-slate-200">activities.csv</span> from a Strava bulk export, or
                the activity CSV exported from Garmin Connect.
              </p>

              <div className="mt-5 flex flex-wrap gap-3">
                <label className="cursor-pointer rounded-xl bg-linear-to-r from-leaf-500 via-aqua-500 to-azure-500 px-4 py-2.5 text-sm font-semibold text-ink-950 shadow-lg shadow-aqua-500/20 transition-opacity hover:opacity-90 has-focus-visible:outline-2 has-focus-visible:outline-offset-2 has-focus-visible:outline-leaf-400">
                  Choose CSV file
                  <input
                    ref={fileInputRef}
                    type="file"
                    accept=".csv,text/csv"
                    className="sr-only"
                    onChange={(event) => {
                      const file = event.target.files?.[0]
                      if (file) void handleFile(file)
                    }}
                  />
                </label>
                <button
                  type="button"
                  onClick={() => loadText(demoGarmin, 'demo-garmin.csv', true)}
                  className="rounded-xl border border-white/15 bg-white/5 px-4 py-2.5 text-sm font-semibold text-slate-100 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400"
                >
                  Try sample data
                </button>
              </div>

              <button
                type="button"
                onClick={() => loadText(demoStrava, 'demo-strava.csv', true)}
                className="mt-3 text-xs text-slate-400 underline decoration-slate-700 underline-offset-4 transition-colors hover:text-slate-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400"
              >
                Or preview the Strava sample export
              </button>

              <p className="mt-6 flex items-start gap-2 text-xs leading-relaxed text-slate-500">
                <svg
                  aria-hidden="true"
                  viewBox="0 0 20 20"
                  fill="currentColor"
                  className="mt-0.5 size-3.5 shrink-0 text-leaf-400"
                >
                  <path
                    fillRule="evenodd"
                    d="M10 1a4.5 4.5 0 0 0-4.5 4.5V9H5a2 2 0 0 0-2 2v6a2 2 0 0 0 2 2h10a2 2 0 0 0 2-2v-6a2 2 0 0 0-2-2h-.5V5.5A4.5 4.5 0 0 0 10 1m3 8V5.5a3 3 0 1 0-6 0V9z"
                    clipRule="evenodd"
                  />
                </svg>
                <span>
                  Nothing is uploaded. Your CSV is read in this tab only, and it works offline once
                  the page has loaded.
                </span>
              </p>
            </div>

            {error ? (
              <div
                role="alert"
                className="mt-4 rounded-2xl border border-rose-400/30 bg-rose-400/10 px-4 py-3 text-sm leading-relaxed text-rose-100"
              >
                {error}
              </div>
            ) : null}
          </div>
        </div>

        <footer className="mt-14 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
          <span>
            CSV import for Strava and Garmin Connect is ready — the story and dashboard follow.
          </span>
          <a
            href="https://github.com/jonaswirth/wrapped"
            className="text-slate-300 underline decoration-slate-600 underline-offset-4 transition-colors hover:text-white focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400"
          >
            Source on GitHub
          </a>
        </footer>
      </main>
    </div>
  )
}
