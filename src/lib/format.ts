import type { UnitSystem } from './schema'
import {
  METERS_PER_MILE,
  displayDistance,
  displayElevation,
  displaySpeed,
  distanceUnitLabel,
  elevationUnitLabel,
  speedUnitLabel,
} from './units'

const NUMBER_LOCALE = 'en-US'

export function formatNumber(value: number, options: Intl.NumberFormatOptions = {}): string {
  return value.toLocaleString(NUMBER_LOCALE, options)
}

/** Metres → e.g. `4,662.5 km` or `2,896.8 mi`. */
export function formatDistance(meters: number, units: UnitSystem, decimals = 1): string {
  const value = displayDistance(meters, units)
  return `${formatNumber(value, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })} ${distanceUnitLabel(units)}`
}

/** Metres → e.g. `47,549 m` or `156,000 ft`. */
export function formatElevation(meters: number, units: UnitSystem, decimals = 0): string {
  const value = displayElevation(meters, units)
  return `${formatNumber(value, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })} ${elevationUnitLabel(units)}`
}

/** Whole-duration summary: `335h 12m`, `42m`, `45s`. */
export function formatDurationLong(seconds: number): string {
  const total = Math.max(0, Math.round(seconds))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  if (hours > 0) return `${formatNumber(hours)}h ${minutes}m`
  if (minutes > 0) return `${minutes}m`
  return `${total}s`
}

/** Clock-style duration: `3:25:41` or `42:07`. */
export function formatDurationClock(seconds: number): string {
  const total = Math.max(0, Math.round(seconds))
  const hours = Math.floor(total / 3600)
  const minutes = Math.floor((total % 3600) / 60)
  const secs = total % 60
  const mm = String(minutes).padStart(2, '0')
  const ss = String(secs).padStart(2, '0')
  return hours > 0 ? `${hours}:${mm}:${ss}` : `${minutes}:${ss}`
}

/** Seconds per km → e.g. `5:24 /km` or `8:41 /mi`. */
export function formatPace(secondsPerKm: number, units: UnitSystem): string {
  const perUnit = units === 'metric' ? secondsPerKm : secondsPerKm * (METERS_PER_MILE / 1000)
  const rounded = Math.round(perUnit)
  const minutes = Math.floor(rounded / 60)
  const secs = rounded % 60
  return `${minutes}:${String(secs).padStart(2, '0')} /${distanceUnitLabel(units)}`
}

/** Metres per second → e.g. `27.3 km/h` or `17.0 mph`. */
export function formatSpeed(mps: number, units: UnitSystem, decimals = 1): string {
  return `${formatNumber(displaySpeed(mps, units), {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })} ${speedUnitLabel(units)}`
}

/** Metres (absolute) → e.g. `42.195` km or `26.22` mi (for compact labels). */
export function formatDistanceShort(meters: number, units: UnitSystem, decimals = 2): string {
  return `${displayDistance(meters, units).toFixed(decimals)} ${distanceUnitLabel(units)}`
}

/** Percentage between 0 and 1 → e.g. `38%`. */
export function formatPercent(fraction: number, decimals = 0): string {
  return `${formatNumber(fraction * 100, {
    minimumFractionDigits: decimals,
    maximumFractionDigits: decimals,
  })}%`
}
