import Papa from 'papaparse'
import { describe, expect, it } from 'vitest'
import demoGarmin from './demo-garmin.csv?raw'
import demoStrava from './demo-strava.csv?raw'

/** Header set of the official Garmin Connect activity CSV export. */
const GARMIN_HEADERS = [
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
]

/** Header set of a Strava bulk export (`activities.csv`). */
const STRAVA_HEADERS = [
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
]

function parse(csv: string) {
  return Papa.parse<Record<string, string>>(csv, { header: true, skipEmptyLines: true })
}

describe('Garmin demo fixture', () => {
  const parsed = parse(demoGarmin)

  it('parses without errors', () => {
    expect(parsed.errors).toEqual([])
  })

  it('matches the official export headers', () => {
    expect(parsed.meta.fields).toEqual(GARMIN_HEADERS)
  })

  it('contains a plausible synthetic year', () => {
    expect(parsed.data.length).toBeGreaterThan(100)
    for (const row of parsed.data) {
      expect(row.Date).toMatch(/^\d{4}-\d{2}-\d{2} \d{2}:\d{2}:\d{2}$/)
      if (row.Time) expect(row.Time).toMatch(/^\d{2}:\d{2}:\d{2}$/)
      if (row['Moving Time']) expect(row['Moving Time']).toMatch(/^\d{2}:\d{2}:\d{2}$/)
      if (row.Distance) expect(row.Distance).toMatch(/^\d+(\.\d+)?$/)
    }
  })

  it('keeps empty cells empty instead of zero', () => {
    const strength = parsed.data.find((row) => row['Activity Type'] === 'Strength Training')
    expect(strength).toBeDefined()
    expect(strength?.['Avg Bike Cadence']).toBe('')
    expect(strength?.Distance).toBe('0')
  })
})

describe('Strava demo fixture', () => {
  const parsed = parse(demoStrava)

  it('parses without errors', () => {
    expect(parsed.errors).toEqual([])
  })

  it('matches a Strava bulk export header row', () => {
    expect(parsed.meta.fields).toEqual(STRAVA_HEADERS)
  })

  it('contains a plausible synthetic year', () => {
    expect(parsed.data.length).toBeGreaterThan(100)
    for (const row of parsed.data) {
      expect(row['Activity Date']).toMatch(
        /^[A-Z][a-z]{2} \d{1,2}, \d{4}, \d{1,2}:\d{2}:\d{2} (AM|PM)$/,
      )
      expect(row['Elapsed Time']).toMatch(/^\d+$/)
      expect(row['Moving Time']).toMatch(/^\d+$/)
    }
  })

  it('handles quoted descriptions containing commas and quotes', () => {
    const marathon = parsed.data.find((row) => row['Activity Name'] === 'Zurich Marathon')
    expect(marathon?.['Activity Description']).toBe(
      'Perfect day, crowd was unreal. "Negative split" by two minutes.',
    )
  })
})
