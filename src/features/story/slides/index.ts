import { mostActiveMonth } from '../../../lib/stats'
import type { StoryContext, StorySlide } from '../storyContext'
import { ActivityBreakdownSlide } from './ActivityBreakdownSlide'
import { BiggestMonthSlide } from './BiggestMonthSlide'
import { FirstActivitySlide } from './FirstActivitySlide'
import { GoodbyeSlide } from './GoodbyeSlide'
import { MostCommonSlide } from './MostCommonSlide'
import { TopActivitiesSlide } from './TopActivitiesSlide'
import { TotalOverviewSlide } from './TotalOverviewSlide'
import { WeeklyTrendSlide } from './WeeklyTrendSlide'

function hasTimeOrDistance(context: StoryContext): boolean {
  return context.activities.some(
    (activity) => (activity.movingTimeS ?? 0) > 0 || (activity.distanceM ?? 0) > 0,
  )
}

function hasTopActivity(context: StoryContext): boolean {
  return context.activities.some(
    (activity) =>
      (activity.movingTimeS ?? 0) > 0 ||
      (activity.distanceM ?? 0) > 0 ||
      (activity.elevationGainM ?? 0) > 0,
  )
}

/**
 * The story, in order. Add a slide by creating a component that takes `SlideProps` and listing
 * it here; the deck handles keyboard navigation, progress and skipping via `isAvailable`.
 */
export const STORY_SLIDES: StorySlide[] = [
  {
    id: 'first-activity',
    label: 'First activity',
    autoplayMs: 10_000,
    isAvailable: (context) => context.activities.length > 0,
    Component: FirstActivitySlide,
  },
  {
    id: 'active-days',
    label: 'Active days',
    autoplayMs: 15_000,
    isAvailable: (context) => context.activities.length > 0,
    Component: TotalOverviewSlide,
  },
  {
    id: 'most-common',
    label: 'Most common activity',
    autoplayMs: 10_000,
    isAvailable: (context) => context.activities.length > 0,
    Component: MostCommonSlide,
  },
  {
    id: 'activity-breakdown',
    label: 'Breakdown by activity',
    autoplayMs: 15_000,
    // Count is always available when there are activities; time/distance add more metrics.
    isAvailable: (context) => context.activities.length > 0,
    Component: ActivityBreakdownSlide,
  },
  {
    id: 'biggest-month',
    label: 'Biggest month',
    autoplayMs: 15_000,
    isAvailable: (context) => mostActiveMonth(context.activities) !== undefined,
    Component: BiggestMonthSlide,
  },
  {
    id: 'weekly-trend',
    label: 'Week by week',
    autoplayMs: 15_000,
    isAvailable: hasTimeOrDistance,
    Component: WeeklyTrendSlide,
  },
  {
    id: 'top-activities',
    label: 'Top activities',
    autoplayMs: 10_000,
    isAvailable: hasTopActivity,
    Component: TopActivitiesSlide,
  },
  {
    id: 'goodbye',
    label: 'See you next year',
    autoplayMs: 0,
    isAvailable: (context) => context.activities.length > 0,
    Component: GoodbyeSlide,
  },
]

/** Slides that can be shown for the given context (data-dependent slides filtered out). */
export function availableSlides(context: StoryContext): StorySlide[] {
  return STORY_SLIDES.filter((slide) => slide.isAvailable(context))
}
