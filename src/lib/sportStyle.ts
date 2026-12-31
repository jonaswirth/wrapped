import type { ActivityType } from './schema'

/** Canonical display order for sport types. */
export const TYPE_ORDER: ActivityType[] = [
  'Run',
  'Ride',
  'Swim',
  'Hike',
  'Walk',
  'Strength',
  'Yoga',
  'Other',
]

/** Tailwind background class used for bars, dots and other sport accents. */
export const TYPE_BAR_CLASS: Record<ActivityType, string> = {
  Run: 'bg-leaf-400',
  Ride: 'bg-azure-400',
  Swim: 'bg-aqua-400',
  Hike: 'bg-leaf-500',
  Walk: 'bg-aqua-500',
  Strength: 'bg-azure-500',
  Yoga: 'bg-fuchsia-400',
  Other: 'bg-slate-400',
}

/** Tailwind text colour class used for sport labels. */
export const TYPE_TEXT_CLASS: Record<ActivityType, string> = {
  Run: 'text-leaf-400',
  Ride: 'text-azure-400',
  Swim: 'text-aqua-400',
  Hike: 'text-leaf-500',
  Walk: 'text-aqua-500',
  Strength: 'text-azure-500',
  Yoga: 'text-fuchsia-400',
  Other: 'text-slate-400',
}

/** Playful persona phrase for a sport, including its article, e.g. "a runner". */
export const SPORT_IDENTITY: Record<ActivityType, string> = {
  Run: 'a runner',
  Ride: 'a cyclist',
  Swim: 'a swimmer',
  Hike: 'a hiker',
  Walk: 'a walker',
  Strength: 'a lifter',
  Yoga: 'a yogi',
  Other: 'an all-rounder',
}

/** CSS colour value for SVG charts, matching `TYPE_BAR_CLASS`. */
export const TYPE_COLOR: Record<ActivityType, string> = {
  Run: 'var(--color-leaf-400)',
  Ride: 'var(--color-azure-400)',
  Swim: 'var(--color-aqua-400)',
  Hike: 'var(--color-leaf-500)',
  Walk: 'var(--color-aqua-500)',
  Strength: 'var(--color-azure-500)',
  Yoga: 'var(--color-fuchsia-400)',
  Other: 'var(--color-slate-400)',
}
