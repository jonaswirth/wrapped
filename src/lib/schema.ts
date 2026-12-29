export const ACTIVITY_TYPES = [
  'Run',
  'Ride',
  'Swim',
  'Hike',
  'Walk',
  'Strength',
  'Yoga',
  'Other',
] as const

export type ActivityType = (typeof ACTIVITY_TYPES)[number]

export type ActivitySource = 'strava' | 'garmin' | 'unknown'

export type UnitSystem = 'metric' | 'imperial'

/**
 * Canonical activity shape. Everything beyond `id`, `date`, `type`, `rawType` and `source` is
 * optional so sparse exports (and sparse rows) degrade gracefully.
 *
 * All measurements are stored in SI units: metres, seconds, metres per second, kcal.
 */
export interface Activity {
  id: string
  /** Local wall-clock start time from the export. No timezone conversion is applied. */
  date: Date
  name?: string
  type: ActivityType
  /** The activity type label exactly as it appeared in the export. */
  rawType: string
  source: ActivitySource
  distanceM?: number
  movingTimeS?: number
  elapsedTimeS?: number
  elevationGainM?: number
  elevationLossM?: number
  minElevationM?: number
  maxElevationM?: number
  avgHr?: number
  maxHr?: number
  maxSpeedMps?: number
  avgCadence?: number
  calories?: number
  steps?: number
  /** Training Stress Score (Garmin). */
  tss?: number
  /** Relative Effort (Strava). */
  relativeEffort?: number
  aerobicTe?: number
  commute?: boolean
  favorite?: boolean
  description?: string
}

export interface ImportIssue {
  /** 1-based row number in the CSV file (the header row is row 1). */
  row: number
  message: string
}

export interface ImportResult {
  source: ActivitySource
  /**
   * The unit system the file's raw numbers were interpreted with: how Garmin values were read
   * (metric km/km/h/m vs imperial mi/mph/ft), or always `metric` for Strava bulk exports.
   * Display preference is tracked separately in app state.
   */
  unitSystem: UnitSystem
  fileName?: string
  activities: Activity[]
  issues: ImportIssue[]
  totalRows: number
  headers: string[]
}

export interface RowMappingResult {
  activity: Activity | null
  error?: string
}
