import type { Activity, ActivitySource, ImportIssue, ImportResult, UnitSystem } from '../schema'
import { createRowReaderFactory, parseCsv, type CsvTable, type RowReader } from './csv'
import { detectSource } from './detect'
import { mapGarminRow } from './garmin'
import { mapStravaRow } from './strava'

export { parseCsv, type CsvTable } from './csv'
export { detectSource, type SourceDetection } from './detect'
export { GARMIN_HEADERS, checkGarminSpeedConsistency, type GarminSpeedCheck } from './garmin'
export { STRAVA_HEADERS } from './strava'

export interface ImportOptions {
  /**
   * Metric or imperial. For Garmin exports this decides how raw numbers are interpreted; for
   * Strava it is ignored (the file itself is always metric).
   */
  unitSystem?: UnitSystem
  fileName?: string
}

const UNKNOWN_SOURCE_MESSAGE =
  'Unrecognized CSV headers. Supported exports: Strava bulk export (activities.csv) and the official Garmin Connect activity CSV export.'

export function importTable(
  table: CsvTable,
  options: ImportOptions & { source?: ActivitySource } = {},
): ImportResult {
  const source = options.source ?? detectSource(table.normalizedHeaders).source
  // Garmin writes plain numbers without units, so the chosen system decides how to read them.
  // Strava bulk exports are always metric, whatever the display preference is.
  const unitSystem: UnitSystem = source === 'garmin' ? (options.unitSystem ?? 'metric') : 'metric'
  const base: Omit<ImportResult, 'activities' | 'issues'> = {
    source,
    unitSystem,
    fileName: options.fileName,
    totalRows: table.rows.length,
    headers: table.headers,
  }

  if (source === 'unknown') {
    return {
      ...base,
      activities: [],
      issues: [{ row: 1, message: UNKNOWN_SOURCE_MESSAGE }, ...table.issues],
    }
  }

  const readerForRow = createRowReaderFactory(table.normalizedHeaders)
  const mapRow: (read: RowReader, index: number) => ReturnType<typeof mapStravaRow> =
    source === 'garmin'
      ? (read, index) => mapGarminRow(read, { units: unitSystem }, index)
      : (read, index) => mapStravaRow(read, index)

  const activities: Activity[] = []
  const issues: ImportIssue[] = [...table.issues]
  table.rows.forEach((row, index) => {
    const result = mapRow(readerForRow(row), index)
    if (result.activity) {
      activities.push(result.activity)
    } else {
      issues.push({ row: index + 2, message: result.error ?? 'Could not read row' })
    }
  })

  activities.sort((a, b) => a.date.getTime() - b.date.getTime())

  return { ...base, activities, issues }
}

/** Detect the source and map all rows of a CSV export. */
export function importCsv(text: string, options: ImportOptions = {}): ImportResult {
  const table = parseCsv(text)
  return importTable(table, options)
}
