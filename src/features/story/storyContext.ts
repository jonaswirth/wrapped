import type { ComponentType } from 'react'
import type { Activity, UnitSystem } from '../../lib/schema'

/** Everything a slide may read. Slides must stay pure functions of this context. */
export interface StoryContext {
  /** Activities in scope: one calendar year, sorted chronologically. */
  activities: Activity[]
  /** Every activity from the import, e.g. for future cross-year comparisons. */
  allActivities: Activity[]
  year: number
  units: UnitSystem
}

export interface SlideProps {
  context: StoryContext
  /** Close the story and continue to the dashboard (used by the goodbye slide). */
  onContinue?: () => void
}

/** A story step. Register new slides in `slides/index.ts`. */
export interface StorySlide {
  id: string
  /** Short label used by progress dots, screen readers and tests. */
  label: string
  /** How long this slide stays on screen in auto-play; 0 disables auto-advance. */
  autoplayMs: number
  /** Data-dependent slides opt out here when their required fields are missing. */
  isAvailable(context: StoryContext): boolean
  Component: ComponentType<SlideProps>
}
