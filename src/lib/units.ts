import type { UnitSystem } from './schema'

export const METERS_PER_MILE = 1609.344
export const FEET_PER_METER = 3.280839895
export const KMH_PER_MPS = 3.6
export const MPH_PER_MPS = 2.2369362920544

/**
 * Convert a raw export distance to metres.
 * Expected input unit: kilometres (metric) or miles (imperial).
 */
export function distanceToMeters(value: number, units: UnitSystem): number {
  return units === 'metric' ? value * 1000 : value * METERS_PER_MILE
}

/**
 * Convert a raw export elevation to metres.
 * Expected input unit: metres (metric) or feet (imperial).
 */
export function elevationToMeters(value: number, units: UnitSystem): number {
  return units === 'metric' ? value : value / FEET_PER_METER
}

/**
 * Convert a raw export speed to metres per second.
 * Expected input unit: km/h (metric) or mph (imperial).
 */
export function speedToMps(value: number, units: UnitSystem): number {
  return units === 'metric' ? value / KMH_PER_MPS : value / MPH_PER_MPS
}

/** Metres → kilometres (metric) or miles (imperial). */
export function displayDistance(meters: number, units: UnitSystem): number {
  return units === 'metric' ? meters / 1000 : meters / METERS_PER_MILE
}

/** Metres → metres (metric) or feet (imperial). */
export function displayElevation(meters: number, units: UnitSystem): number {
  return units === 'metric' ? meters : meters * FEET_PER_METER
}

/** Metres per second → km/h (metric) or mph (imperial). */
export function displaySpeed(mps: number, units: UnitSystem): number {
  return units === 'metric' ? mps * KMH_PER_MPS : mps * MPH_PER_MPS
}

export function distanceUnitLabel(units: UnitSystem): 'km' | 'mi' {
  return units === 'metric' ? 'km' : 'mi'
}

export function elevationUnitLabel(units: UnitSystem): 'm' | 'ft' {
  return units === 'metric' ? 'm' : 'ft'
}

export function speedUnitLabel(units: UnitSystem): 'km/h' | 'mph' {
  return units === 'metric' ? 'km/h' : 'mph'
}

const IMPERIAL_REGIONS = new Set(['US', 'GB', 'LR', 'MM'])

/**
 * Best-effort default for the unit system based on the browser locale.
 * Always shown to the user for confirmation before importing a Garmin export.
 */
export function defaultUnitSystem(
  locale: string | undefined = typeof navigator !== 'undefined' ? navigator.language : undefined,
): UnitSystem {
  if (!locale) return 'metric'
  try {
    const region = new Intl.Locale(locale).region
    if (region && IMPERIAL_REGIONS.has(region)) return 'imperial'
  } catch {
    // fall through to metric
  }
  return 'metric'
}
