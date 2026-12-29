import type { StoryContext, StorySlide } from '../storyContext'
import { FirstActivitySlide } from './FirstActivitySlide'
import { MostCommonSlide } from './MostCommonSlide'
import { TotalOverviewSlide } from './TotalOverviewSlide'

/**
 * The story, in order. Add a slide by creating a component that takes `SlideProps` and listing
 * it here; the deck handles keyboard navigation, progress and skipping via `isAvailable`.
 */
export const STORY_SLIDES: StorySlide[] = [
  {
    id: 'first-activity',
    label: 'First activity',
    isAvailable: (context) => context.activities.length > 0,
    Component: FirstActivitySlide,
  },
  {
    id: 'total-overview',
    label: 'Year in numbers',
    isAvailable: (context) => context.activities.length > 0,
    Component: TotalOverviewSlide,
  },
  {
    id: 'most-common',
    label: 'Most common activity',
    isAvailable: (context) => context.activities.length > 0,
    Component: MostCommonSlide,
  },
]

/** Slides that can be shown for the given context (data-dependent slides filtered out). */
export function availableSlides(context: StoryContext): StorySlide[] {
  return STORY_SLIDES.filter((slide) => slide.isAvailable(context))
}
