const facts = [
  {
    label: 'Strava',
    detail: 'Bulk export · activities.csv',
    accent: 'text-leaf-400',
  },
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

export default function App() {
  return (
    <div className="relative min-h-dvh overflow-hidden">
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-48 left-1/2 h-[34rem] w-[34rem] -translate-x-1/2 rounded-full bg-leaf-500/25 blur-3xl" />
        <div className="absolute top-24 -left-32 h-[28rem] w-[28rem] rounded-full bg-aqua-500/20 blur-3xl" />
        <div className="absolute -right-40 bottom-0 h-[30rem] w-[30rem] rounded-full bg-azure-500/25 blur-3xl" />
      </div>

      <main className="relative mx-auto flex min-h-dvh w-full max-w-5xl flex-col justify-center px-6 py-20 sm:px-10">
        <p className="text-xs font-semibold tracking-[0.2em] text-slate-400 uppercase">
          Open source · Year in review
        </p>

        <h1 className="mt-5 text-7xl leading-none font-black tracking-tight sm:text-9xl">
          <span className="bg-linear-to-r from-leaf-400 via-aqua-400 to-azure-400 bg-clip-text text-transparent">
            wrapped
          </span>
        </h1>

        <p className="mt-6 max-w-2xl text-xl font-medium text-slate-200 sm:text-2xl">
          Your year in motion.
        </p>
        <p className="mt-3 max-w-2xl text-base leading-relaxed text-slate-400 sm:text-lg">
          Import your Strava or Garmin activity export and turn a year of runs, rides and hikes into
          a story worth sharing — totals, streaks, heatmaps and the moments that stood out. Your CSV
          is parsed right here in the browser and is never uploaded anywhere.
        </p>

        <dl className="mt-12 grid gap-4 sm:grid-cols-3">
          {facts.map((fact) => (
            <div
              key={fact.label}
              className="rounded-2xl border border-white/10 bg-white/5 p-5 backdrop-blur-sm"
            >
              <dt className={`text-sm font-semibold ${fact.accent}`}>{fact.label}</dt>
              <dd className="mt-1.5 text-sm text-slate-300">{fact.detail}</dd>
            </div>
          ))}
        </dl>

        <footer className="mt-16 flex flex-wrap items-center gap-x-4 gap-y-2 text-sm text-slate-500">
          <span>Early days — the CSV import flow is next.</span>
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
