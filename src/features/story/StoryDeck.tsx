import clsx from 'clsx'
import { motion, useReducedMotion } from 'motion/react'
import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import { UnitToggle } from '../../components/UnitToggle'
import { availableYears, filterActivities } from '../../lib/stats'
import { useActivities } from '../../state/activitiesContext'
import { availableSlides } from './slides'
import type { StoryContext } from './storyContext'

/** Extra time added to the current slide for each interactive-element click. */
const INTERACTION_EXTENSION_MS = 5_000

const AUTOPLAY_CONTROL_SELECTOR = '[data-autoplay-control]'

const INTERACTIVE_SELECTOR = [
  'a[href]',
  'button',
  'input',
  'label',
  'select',
  'summary',
  'textarea',
  '[contenteditable="true"]',
  '[role="button"]',
  '[role="checkbox"]',
  '[role="link"]',
  '[role="radio"]',
  '[role="switch"]',
  '[role="tab"]',
].join(', ')

function isAutoplayControl(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(AUTOPLAY_CONTROL_SELECTOR) !== null
}

function isInteractiveTarget(target: EventTarget | null): boolean {
  return target instanceof Element && target.closest(INTERACTIVE_SELECTOR) !== null
}

interface AutoplayControlProps {
  isPlaying: boolean
  startedAt: number
  durationMs: number
  onToggle(): void
}

/** Play/pause toggle surrounded by a ring that fills over the current slide's timer. */
function AutoplayControl({ isPlaying, startedAt, durationMs, onToggle }: AutoplayControlProps) {
  const ringRef = useRef<SVGCircleElement>(null)

  useEffect(() => {
    if (!isPlaying) return
    const ring = ringRef.current
    if (!ring) return
    let frame = 0
    const update = () => {
      const elapsed = Math.max(0, Date.now() - startedAt)
      const progress = durationMs > 0 ? Math.min(1, elapsed / durationMs) : 0
      ring.style.strokeDashoffset = String(100 * (1 - progress))
      if (progress < 1) frame = window.requestAnimationFrame(update)
    }
    update()
    return () => window.cancelAnimationFrame(frame)
  }, [durationMs, isPlaying, startedAt])

  return (
    <button
      type="button"
      data-autoplay-control=""
      aria-label={isPlaying ? 'Pause auto-play' : 'Play auto-play'}
      aria-pressed={isPlaying}
      onClick={onToggle}
      className="relative grid size-10 shrink-0 place-items-center rounded-full border border-white/10 bg-white/5 text-slate-200 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400"
    >
      <svg aria-hidden="true" viewBox="0 0 40 40" className="absolute inset-0 size-full -rotate-90">
        <circle
          cx="20"
          cy="20"
          r="17"
          fill="none"
          stroke="rgba(255,255,255,0.08)"
          strokeWidth="2"
        />
        {isPlaying ? (
          <circle
            ref={ringRef}
            className="autoplay-ring text-aqua-400"
            cx="20"
            cy="20"
            r="17"
            fill="none"
            stroke="currentColor"
            strokeWidth="2"
            strokeLinecap="round"
            pathLength={100}
            strokeDasharray={100}
            strokeDashoffset={100}
          />
        ) : null}
      </svg>
      {isPlaying ? (
        <svg aria-hidden="true" viewBox="0 0 16 16" className="relative size-3.5 fill-current">
          <rect x="3" y="2" width="3.5" height="12" rx="1" />
          <rect x="9.5" y="2" width="3.5" height="12" rx="1" />
        </svg>
      ) : (
        <svg
          aria-hidden="true"
          viewBox="0 0 16 16"
          className="relative ml-0.5 size-3.5 fill-current"
        >
          <path d="M4 2.2v11.6a.6.6 0 0 0 .9.5l9.3-5.8a.6.6 0 0 0 0-1L4.9 1.7a.6.6 0 0 0-.9.5Z" />
        </svg>
      )}
    </button>
  )
}

export interface StoryDeckProps {
  /** Year to open on. Falls back to the newest year with data if it is not available. */
  initialYear: number
  onClose(): void
}

/**
 * Full-screen story player. Slides come from `slides/index.ts`; this component only handles
 * year selection, keyboard/button navigation, progress and the slide transition.
 */
export function StoryDeck({ initialYear, onClose }: StoryDeckProps) {
  const { result, displayUnits, setDisplayUnits } = useActivities()
  const allActivities = useMemo(() => result?.activities ?? [], [result])
  const years = useMemo(() => availableYears(allActivities), [allActivities])
  const [year, setYear] = useState(initialYear)
  const effectiveYear = years.includes(year) ? year : (years[0] ?? initialYear)
  const activities = useMemo(
    () => filterActivities(allActivities, { year: effectiveYear }),
    [allActivities, effectiveYear],
  )
  const context = useMemo<StoryContext>(
    () => ({ activities, allActivities, year: effectiveYear, units: displayUnits }),
    [activities, allActivities, effectiveYear, displayUnits],
  )
  const slides = useMemo(() => availableSlides(context), [context])
  const [index, setIndex] = useState(0)
  const [direction, setDirection] = useState(1)
  const [isAutoplaying, setIsAutoplaying] = useState(true)
  const [extensionMs, setExtensionMs] = useState(0)
  const [autoplayStartedAt, setAutoplayStartedAt] = useState(() => Date.now())
  const extensionRef = useRef(0)
  const deadlineRef = useRef<number | null>(null)
  const reduceMotion = useReducedMotion()

  const safeIndex = slides.length === 0 ? 0 : Math.min(index, slides.length - 1)
  const current = slides[safeIndex]
  const slideDurationMs = current?.autoplayMs ?? 0
  const canAutoplay = safeIndex < slides.length - 1 && slideDurationMs > 0

  const resetSlideTimer = useCallback(() => {
    extensionRef.current = 0
    setExtensionMs(0)
    setAutoplayStartedAt(Date.now())
  }, [])

  const goTo = useCallback(
    (target: number) => {
      if (slides.length === 0) return
      const clamped = Math.max(0, Math.min(slides.length - 1, target))
      if (clamped === safeIndex) return
      resetSlideTimer()
      setDirection(clamped > safeIndex ? 1 : -1)
      setIndex(clamped)
    },
    [resetSlideTimer, safeIndex, slides.length],
  )
  const goNext = useCallback(() => goTo(safeIndex + 1), [goTo, safeIndex])
  const goPrev = useCallback(() => goTo(safeIndex - 1), [goTo, safeIndex])

  useEffect(() => {
    function handleKeyDown(event: KeyboardEvent) {
      if (event.defaultPrevented || event.altKey || event.ctrlKey || event.metaKey) return
      const target = event.target instanceof HTMLElement ? event.target : null
      if (
        target &&
        (target.tagName === 'INPUT' ||
          target.tagName === 'TEXTAREA' ||
          target.tagName === 'SELECT' ||
          target.isContentEditable)
      ) {
        return
      }

      switch (event.key) {
        case 'ArrowRight':
        case 'PageDown':
          event.preventDefault()
          goNext()
          break
        case 'ArrowLeft':
        case 'PageUp':
          event.preventDefault()
          goPrev()
          break
        case ' ':
          // Let focused buttons/links handle Space as their normal activation key.
          if (target?.closest('button, a, summary')) return
          event.preventDefault()
          goNext()
          break
        case 'Home':
          event.preventDefault()
          goTo(0)
          break
        case 'End':
          event.preventDefault()
          goTo(slides.length - 1)
          break
        case 'Escape':
          event.preventDefault()
          onClose()
          break
      }
    }

    window.addEventListener('keydown', handleKeyDown)
    return () => window.removeEventListener('keydown', handleKeyDown)
  }, [goNext, goPrev, goTo, onClose, slides.length])

  // Auto-play: advance when the current slide's deadline passes. Interactive clicks push the
  // deadline out, and the timeout re-checks the deadline when it fires after an extension.
  useEffect(() => {
    if (!isAutoplaying || !canAutoplay) {
      deadlineRef.current = null
      return
    }
    const start = Date.now()
    const duration = slideDurationMs + extensionRef.current
    deadlineRef.current = start + duration
    let timer = 0
    const check = () => {
      const deadline = deadlineRef.current
      if (deadline === null) return
      const remaining = deadline - Date.now()
      if (remaining > 0) {
        timer = window.setTimeout(check, remaining)
        return
      }
      deadlineRef.current = null
      extensionRef.current = 0
      setExtensionMs(0)
      setAutoplayStartedAt(Date.now())
      setDirection(1)
      setIndex((currentIndex) => Math.min(currentIndex + 1, slides.length - 1))
    }
    timer = window.setTimeout(check, duration)
    return () => {
      window.clearTimeout(timer)
      deadlineRef.current = null
    }
  }, [canAutoplay, effectiveYear, isAutoplaying, safeIndex, slideDurationMs, slides.length])

  function extendAutoplay() {
    if (!isAutoplaying || !canAutoplay || deadlineRef.current === null) return
    deadlineRef.current += INTERACTION_EXTENSION_MS
    extensionRef.current += INTERACTION_EXTENSION_MS
    setExtensionMs((currentExtension) => currentExtension + INTERACTION_EXTENSION_MS)
  }

  function toggleAutoplay() {
    if (!isAutoplaying) setAutoplayStartedAt(Date.now())
    setIsAutoplaying((playing) => !playing)
  }

  function changeYear(next: number) {
    if (next === effectiveYear) return
    resetSlideTimer()
    setYear(next)
    setIndex(0)
    setDirection(1)
  }
  if (!current) {
    return (
      <div className="flex min-h-dvh flex-col items-center justify-center gap-5 px-6 text-center">
        <p className="text-lg font-semibold text-white">Nothing to show for {effectiveYear} yet.</p>
        <button
          type="button"
          onClick={onClose}
          className="rounded-xl border border-white/10 bg-white/5 px-4 py-2 text-sm font-semibold text-slate-100 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400"
        >
          Back to dashboard
        </button>
      </div>
    )
  }

  const SlideComponent = current.Component
  const progress = ((safeIndex + 1) / slides.length) * 100

  return (
    <div
      className="relative flex h-dvh flex-col overflow-hidden bg-ink-950"
      onClickCapture={(event) => {
        if (isAutoplayControl(event.target) || !isInteractiveTarget(event.target)) return
        extendAutoplay()
      }}
    >
      <div aria-hidden="true" className="pointer-events-none absolute inset-0">
        <div className="absolute -top-40 left-1/2 h-[32rem] w-[32rem] -translate-x-1/2 rounded-full bg-leaf-500/20 blur-3xl" />
        <div className="absolute bottom-0 -left-32 h-[26rem] w-[26rem] rounded-full bg-aqua-500/15 blur-3xl" />
        <div className="absolute top-1/3 -right-32 h-[26rem] w-[26rem] rounded-full bg-azure-500/20 blur-3xl" />
      </div>

      <header className="relative z-10 mx-auto flex w-full max-w-6xl flex-wrap items-center gap-x-4 gap-y-3 px-5 pt-5 pb-4 sm:px-8">
        <span className="bg-linear-to-r from-leaf-400 via-aqua-400 to-azure-400 bg-clip-text text-2xl leading-none font-black tracking-tight text-transparent">
          wrapped
        </span>
        {years.length > 1 ? (
          <fieldset
            aria-label="Story year"
            className="m-0 flex min-w-0 flex-wrap items-center gap-1 border-0 p-0"
          >
            {years.map((option) => (
              <button
                key={option}
                type="button"
                aria-pressed={effectiveYear === option}
                onClick={() => changeYear(option)}
                className={clsx(
                  'rounded-full px-2.5 py-1 text-xs font-semibold transition-colors focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400',
                  effectiveYear === option
                    ? 'bg-white/15 text-white'
                    : 'text-slate-400 hover:text-slate-200',
                )}
              >
                {option}
              </button>
            ))}
          </fieldset>
        ) : (
          <span className="text-xs font-semibold text-slate-400">{effectiveYear}</span>
        )}

        <div className="ml-auto flex items-center gap-2">
          <UnitToggle units={displayUnits} onChange={setDisplayUnits} />
          <button
            type="button"
            onClick={onClose}
            className="rounded-xl border border-white/10 bg-white/5 px-3 py-1.5 text-xs font-semibold text-slate-200 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400"
          >
            Skip to Dashboard
          </button>
        </div>
      </header>

      <div className="relative z-10 mx-auto w-full max-w-6xl px-5 sm:px-8">
        <div className="h-1 overflow-hidden rounded-full bg-white/5">
          <motion.div
            className="h-full rounded-full bg-linear-to-r from-leaf-400 via-aqua-400 to-azure-400"
            initial={false}
            animate={{ width: `${progress}%` }}
            transition={reduceMotion ? { duration: 0 } : { duration: 0.35, ease: 'easeOut' }}
          />
        </div>
      </div>

      <main className="relative z-10 flex min-h-0 flex-1 flex-col justify-center overflow-y-auto px-5 py-6 sm:px-8 sm:py-8">
        <motion.section
          key={`${current.id}-${effectiveYear}`}
          aria-roledescription="slide"
          aria-label={`${safeIndex + 1} of ${slides.length}: ${current.label}`}
          className="mx-auto w-full max-w-5xl"
          initial={reduceMotion ? false : { opacity: 0, x: direction * 36 }}
          animate={{ opacity: 1, x: 0 }}
          transition={reduceMotion ? { duration: 0 } : { duration: 0.35, ease: 'easeOut' }}
        >
          <SlideComponent context={context} onContinue={onClose} />
        </motion.section>
      </main>

      <footer className="relative z-10 mx-auto w-full max-w-5xl px-5 pb-6 sm:px-8">
        <div className="flex flex-wrap items-center justify-between gap-x-4 gap-y-3">
          <div className="flex items-center gap-3">
            <span className="text-xs font-medium text-slate-400 tabular-nums">
              {safeIndex + 1} / {slides.length}
            </span>
            <span className="hidden text-xs text-slate-600 md:inline">
              ← → to navigate · Esc to exit
            </span>
          </div>

          <fieldset
            aria-label="Slides"
            className="m-0 flex min-w-0 items-center gap-1.5 border-0 p-0"
          >
            {slides.map((slide, slideIndex) => (
              <button
                key={slide.id}
                type="button"
                aria-label={`Go to slide ${slideIndex + 1}: ${slide.label}`}
                aria-current={slideIndex === safeIndex ? 'step' : undefined}
                onClick={() => goTo(slideIndex)}
                className={clsx(
                  'h-2 rounded-full transition-all focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400',
                  slideIndex === safeIndex
                    ? 'w-6 bg-leaf-400'
                    : 'w-2 bg-white/20 hover:bg-white/40',
                )}
              />
            ))}
          </fieldset>

          <div className="flex items-center gap-2">
            {canAutoplay ? (
              <AutoplayControl
                isPlaying={isAutoplaying}
                startedAt={autoplayStartedAt}
                durationMs={slideDurationMs + extensionMs}
                onToggle={toggleAutoplay}
              />
            ) : null}
            <button
              type="button"
              aria-label="Previous slide"
              disabled={safeIndex === 0}
              onClick={goPrev}
              className="rounded-xl border border-white/10 bg-white/5 px-3.5 py-2 text-sm font-medium text-slate-200 transition-colors hover:bg-white/10 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400 disabled:cursor-not-allowed disabled:opacity-30 disabled:hover:bg-white/5"
            >
              ← Back
            </button>
            {safeIndex < slides.length - 1 ? (
              <button
                type="button"
                aria-label="Next slide"
                onClick={goNext}
                className="rounded-xl bg-linear-to-r from-leaf-500 via-aqua-500 to-azure-500 px-4 py-2 text-sm font-semibold text-ink-950 shadow-lg shadow-aqua-500/20 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400"
              >
                Next →
              </button>
            ) : (
              <button
                type="button"
                onClick={onClose}
                className="rounded-xl bg-linear-to-r from-leaf-500 via-aqua-500 to-azure-500 px-4 py-2 text-sm font-semibold text-ink-950 shadow-lg shadow-aqua-500/20 transition-opacity hover:opacity-90 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-leaf-400"
              >
                Continue to dashboard
              </button>
            )}
          </div>
        </div>
      </footer>
    </div>
  )
}
