import { formatNumber } from './format'
import type { ActivityType } from './schema'

export interface DistanceEquivalent {
  /** Reference distance in metres. */
  referenceM: number
  /** Singular label when the rounded ratio is 1. */
  one: string
  /** Label for every other rounded ratio. */
  many: string
  /** Human-friendly reference distance, e.g. `42.2 km`. */
  referenceLabel: string
}

/**
 * Famous per-sport yardsticks used to put a total distance in perspective.
 * Reference lengths are approximate (road-race courses vary slightly year to year);
 * sports without a meaningful distance comparison are omitted.
 */
export const DISTANCE_EQUIVALENTS: Partial<Record<ActivityType, DistanceEquivalent>> = {
  Run: {
    referenceM: 42_195,
    one: 'marathon',
    many: 'marathons',
    referenceLabel: '42.2 km',
  },
  Ride: {
    referenceM: 290_000,
    one: 'Milan–Sanremo race',
    many: 'Milan–Sanremo races',
    referenceLabel: '≈ 290 km',
  },
  Swim: {
    referenceM: 3_800,
    one: 'Ironman swim',
    many: 'Ironman swims',
    referenceLabel: '3.8 km',
  },
  Hike: {
    referenceM: 130_000,
    one: 'Everest Base Camp trek',
    many: 'Everest Base Camp treks',
    referenceLabel: '≈ 130 km',
  },
  Walk: {
    referenceM: 10_000,
    one: '10K walk',
    many: '10K walks',
    referenceLabel: '10 km',
  },
}

export interface DistanceEquivalentResult {
  /** Formatted count, e.g. `35.6`. */
  count: string
  /** Noun agreeing with the rounded count, e.g. `marathons`. */
  unit: string
  /** Reference description, e.g. `42.2 km`. */
  referenceLabel: string
  /** Sentence-ready phrase, e.g. `35.6 marathons`. */
  text: string
}

/** Compare a sport's total distance against a famous distance for that sport. */
export function distanceEquivalent(
  type: ActivityType,
  distanceM: number,
): DistanceEquivalentResult | undefined {
  const equivalent = DISTANCE_EQUIVALENTS[type]
  if (!equivalent || distanceM <= 0) return undefined

  const ratio = distanceM / equivalent.referenceM
  const decimals = ratio >= 100 ? 0 : ratio >= 1 ? 1 : 2
  const rounded = Number(ratio.toFixed(decimals))
  const count =
    rounded === 1
      ? '1'
      : formatNumber(ratio, {
          minimumFractionDigits: decimals,
          maximumFractionDigits: decimals,
        })
  const unit = rounded === 1 ? equivalent.one : equivalent.many
  return {
    count,
    unit,
    referenceLabel: equivalent.referenceLabel,
    text: `${count} ${unit}`,
  }
}
