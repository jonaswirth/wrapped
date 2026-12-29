import type { RowMappingResult } from '../schema'
import { canonicalType } from './activityTypes'
import type { RowReader } from './csv'
import { parseBool, parseDuration, parseNumber, parseStravaDate } from './parse'

/** Header row of a Strava bulk export (`activities.csv`). */
export const STRAVA_HEADERS = [
  'Activity ID',
  'Activity Date',
  'Activity Name',
  'Activity Type',
  'Activity Description',
  'Elapsed Time',
  'Moving Time',
  'Distance',
  'Max Heart Rate',
  'Average Heart Rate',
  'Max Speed',
  'Average Speed',
  'Elevation Gain',
  'Elevation Loss',
  'Elevation Low',
  'Elevation High',
  'Max Grade',
  'Average Grade',
  'Calories',
  'Relative Effort',
  'Commute',
  'Hashtags',
  'Gear',
  'Filename',
  'Media',
] as const

/**
 * Strava's bulk export is always metric, regardless of the account's unit preference:
 * distance and elevation in metres, speeds in m/s, times in seconds.
 */
export function mapStravaRow(read: RowReader, index: number): RowMappingResult {
  const date = parseStravaDate(read.raw('activity date'))
  if (!date) return { activity: null, error: 'Missing or invalid "Activity Date"' }

  const rawType = read.raw('activity type')

  return {
    activity: {
      id: read.raw('activity id') || `strava-${index}`,
      date,
      name: read.raw('activity name') || undefined,
      type: canonicalType(rawType),
      rawType,
      source: 'strava',
      distanceM: parseNumber(read.raw('distance')),
      movingTimeS: parseDuration(read.raw('moving time')),
      elapsedTimeS: parseDuration(read.raw('elapsed time')),
      elevationGainM: parseNumber(read.raw('elevation gain')),
      elevationLossM: parseNumber(read.raw('elevation loss')),
      minElevationM: parseNumber(read.raw('elevation low')),
      maxElevationM: parseNumber(read.raw('elevation high')),
      avgHr: parseNumber(read.raw('average heart rate')),
      maxHr: parseNumber(read.raw('max heart rate')),
      maxSpeedMps: parseNumber(read.raw('max speed')),
      calories: parseNumber(read.raw('calories')),
      relativeEffort: parseNumber(read.raw('relative effort')),
      commute: parseBool(read.raw('commute')),
      description: read.raw('activity description') || undefined,
    },
  }
}
