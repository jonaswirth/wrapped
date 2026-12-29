import type { Activity, RowMappingResult, UnitSystem } from '../schema'
import { elevationToMeters, distanceToMeters, speedToMps } from '../units'
import { canonicalType } from './activityTypes'
import { createRowReaderFactory, type CsvTable, type RowReader } from './csv'
import { parseBool, parseDuration, parseGarminDate, parseNumber } from './parse'

/** Header row of the official Garmin Connect activity CSV export. */
export const GARMIN_HEADERS = [
  'Activity Type',
  'Date',
  'Favorite',
  'Title',
  'Distance',
  'Calories',
  'Time',
  'Avg HR',
  'Max HR',
  'Aerobic TE',
  'Avg Bike Cadence',
  'Max Bike Cadence',
  'Avg Speed',
  'Max Speed',
  'Total Ascent',
  'Total Descent',
  'Avg Stride Length',
  'Training Stress Score®',
  'Steps',
  'Min Temp',
  'Decompression',
  'Best Lap Time',
  'Number of Laps',
  'Max Temp',
  'Avg Resp',
  'Min Resp',
  'Max Resp',
  'Moving Time',
  'Elapsed Time',
  'Min Elevation',
  'Max Elevation',
] as const

export interface GarminOptions {
  /**
   * The unit system the export was generated with. Garmin writes plain numbers without units,
   * so distance/speed/elevation are interpreted as km, km/h and m (metric) or mi, mph and ft
   * (imperial).
   */
  units: UnitSystem
}

export function mapGarminRow(
  read: RowReader,
  { units }: GarminOptions,
  index: number,
): RowMappingResult {
  const date = parseGarminDate(read.raw('date'))
  if (!date) return { activity: null, error: 'Missing or invalid "Date"' }

  const rawType = read.raw('activity type')
  const distance = parseNumber(read.raw('distance'))
  const totalTime = parseDuration(read.raw('time'))
  const ascent = parseNumber(read.raw('total ascent'))
  const descent = parseNumber(read.raw('total descent'))
  const minElevation = parseNumber(read.raw('min elevation'))
  const maxElevation = parseNumber(read.raw('max elevation'))
  const maxSpeed = parseNumber(read.raw('max speed'))

  const activity: Activity = {
    id: `garmin-${index}`,
    date,
    name: read.raw('title') || undefined,
    type: canonicalType(rawType),
    rawType,
    source: 'garmin',
    distanceM: distance !== undefined ? distanceToMeters(distance, units) : undefined,
    // Prefer the specific columns; fall back to `Time` when one of them is blank.
    movingTimeS: parseDuration(read.raw('moving time')) ?? totalTime,
    elapsedTimeS: parseDuration(read.raw('elapsed time')) ?? totalTime,
    elevationGainM: ascent !== undefined ? elevationToMeters(ascent, units) : undefined,
    elevationLossM: descent !== undefined ? elevationToMeters(descent, units) : undefined,
    minElevationM: minElevation !== undefined ? elevationToMeters(minElevation, units) : undefined,
    maxElevationM: maxElevation !== undefined ? elevationToMeters(maxElevation, units) : undefined,
    avgHr: parseNumber(read.raw('avg hr')),
    maxHr: parseNumber(read.raw('max hr')),
    maxSpeedMps: maxSpeed !== undefined ? speedToMps(maxSpeed, units) : undefined,
    avgCadence: parseNumber(read.raw('avg bike cadence')),
    calories: parseNumber(read.raw('calories')),
    steps: parseNumber(read.raw('steps')),
    tss: parseNumber(read.raw('training stress score')),
    aerobicTe: parseNumber(read.raw('aerobic te')),
    favorite: parseBool(read.raw('favorite')),
  }

  return { activity }
}

export interface GarminSpeedCheck {
  /** Rows with a positive distance, at least a minute of moving time and a positive Avg Speed. */
  total: number
  /** Rows where the derived speed (distance ÷ moving time) is within 10% of the exported Avg Speed. */
  consistent: number
  /** Median ratio of exported Avg Speed to derived speed. Around 1 when units are self-consistent. */
  medianRatio?: number
}

const MIN_CONSISTENCY_SECONDS = 60
const CONSISTENCY_TOLERANCE = 0.1

/**
 * Sanity-check Garmin's `Avg Speed` column against distance ÷ moving time. Both values are in the
 * same (unknown) unit system, so the ratio should cluster around 1 whichever system was used.
 * A ratio far from 1 means rows were mixed or the speed column is not in the same system.
 */
export function checkGarminSpeedConsistency(table: CsvTable): GarminSpeedCheck {
  const readerForRow = createRowReaderFactory(table.normalizedHeaders)
  const ratios: number[] = []
  let total = 0
  let consistent = 0

  for (const row of table.rows) {
    const read = readerForRow(row)
    const distance = parseNumber(read.raw('distance'))
    const movingTime = parseDuration(read.raw('moving time')) ?? parseDuration(read.raw('time'))
    const exportedSpeed = parseNumber(read.raw('avg speed'))
    if (
      distance === undefined ||
      distance <= 0 ||
      movingTime === undefined ||
      movingTime < MIN_CONSISTENCY_SECONDS ||
      exportedSpeed === undefined ||
      exportedSpeed <= 0
    ) {
      continue
    }
    const derived = distance / (movingTime / 3600)
    const ratio = exportedSpeed / derived
    total += 1
    ratios.push(ratio)
    if (Math.abs(ratio - 1) <= CONSISTENCY_TOLERANCE) consistent += 1
  }

  ratios.sort((a, b) => a - b)
  const middle = Math.floor(ratios.length / 2)
  const medianRatio =
    ratios.length === 0
      ? undefined
      : ratios.length % 2 === 0
        ? (ratios[middle - 1] + ratios[middle]) / 2
        : ratios[middle]

  return { total, consistent, medianRatio }
}
