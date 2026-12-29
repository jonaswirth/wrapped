import { describe, expect, it } from 'vitest'
import demoGarmin from '../../data/demo-garmin.csv?raw'
import demoStrava from '../../data/demo-strava.csv?raw'
import {
  checkGarminSpeedConsistency,
  detectSource,
  importCsv,
  importTable,
  parseCsv,
} from './index'

const ACTIVITY_COUNT = 308

describe('detectSource', () => {
  it('recognizes the Garmin official export', () => {
    const detection = detectSource(parseCsv(demoGarmin).normalizedHeaders)
    expect(detection.source).toBe('garmin')
    expect(detection.garminScore).toBe(1)
  })

  it('recognizes a Strava bulk export, even with a UTF-8 BOM', () => {
    const detection = detectSource(parseCsv(`\uFEFF${demoStrava}`).normalizedHeaders)
    expect(detection.source).toBe('strava')
    expect(detection.stravaScore).toBe(1)
  })

  it('recognizes a Garmin export with reordered columns', () => {
    const lines = demoGarmin.trim().split(/\r?\n/).slice(0, 3)
    const reversed = lines.map((line) => line.split(',').reverse().join(',')).join('\n')
    expect(detectSource(parseCsv(reversed).normalizedHeaders).source).toBe('garmin')
  })

  it('returns unknown for unrelated CSV files', () => {
    expect(detectSource(parseCsv('foo,bar\n1,2').normalizedHeaders).source).toBe('unknown')
    expect(detectSource([]).source).toBe('unknown')
  })
})

describe('Garmin official export import', () => {
  const result = importCsv(demoGarmin, { unitSystem: 'metric' })

  it('maps every row without issues', () => {
    expect(result.source).toBe('garmin')
    expect(result.activities).toHaveLength(ACTIVITY_COUNT)
    expect(result.totalRows).toBe(ACTIVITY_COUNT)
    expect(result.issues).toEqual([])
    expect(result.activities.every((a) => a.source === 'garmin')).toBe(true)
  })

  it('sorts activities chronologically', () => {
    for (let i = 1; i < result.activities.length; i += 1) {
      expect(result.activities[i].date.getTime()).toBeGreaterThanOrEqual(
        result.activities[i - 1].date.getTime(),
      )
    }
  })

  it('maps the marathon row across all columns', () => {
    const marathon = result.activities.find((a) => a.name === 'Zurich Marathon')
    expect(marathon).toBeDefined()
    expect(marathon?.type).toBe('Run')
    expect(marathon?.rawType).toBe('Running')
    expect(marathon?.date.getFullYear()).toBe(2026)
    expect(marathon?.date.getMonth()).toBe(4)
    expect(marathon?.date.getDate()).toBe(17)
    expect(marathon?.date.getHours()).toBe(9)
    expect(marathon?.date.getMinutes()).toBe(5)
    expect(marathon?.date.getSeconds()).toBe(12)
    expect(marathon?.distanceM).toBeCloseTo(42200, 5)
    expect(marathon?.movingTimeS).toBe(12291)
    expect(marathon?.elapsedTimeS).toBe(12507)
    expect(marathon?.elevationGainM).toBe(439)
    expect(marathon?.elevationLossM).toBe(438)
    expect(marathon?.minElevationM).toBe(433)
    expect(marathon?.maxElevationM).toBe(784)
    expect(marathon?.avgHr).toBe(155)
    expect(marathon?.maxHr).toBe(170)
    expect(marathon?.calories).toBe(2600)
    expect(marathon?.tss).toBe(422)
    expect(marathon?.aerobicTe).toBe(4.5)
    expect(marathon?.steps).toBe(35206)
    expect(marathon?.maxSpeedMps).toBeCloseTo(16.4 / 3.6, 10)
    expect(marathon?.favorite).toBe(true)
  })

  it('maps Garmin activity types to canonical types and keeps rawType', () => {
    const treadmill = result.activities.find((a) => a.rawType === 'Treadmill Running')
    expect(treadmill?.type).toBe('Run')

    const snowshoe = result.activities.find((a) => a.name === 'Snowshoe tour')
    expect(snowshoe?.type).toBe('Other')
    expect(snowshoe?.rawType).toBe('Snowshoeing')
    expect(snowshoe?.tss).toBe(109)
    expect(snowshoe?.steps).toBe(14230)

    const strength = result.activities.find((a) => a.name === 'Gym session')
    expect(strength?.type).toBe('Strength')
    expect(strength?.distanceM).toBe(0)
    expect(strength?.avgCadence).toBeUndefined()
    expect(strength?.movingTimeS).toBe(3178)
  })

  it('keeps missing cells as undefined, never zero', () => {
    const walk = result.activities.find(
      (a) =>
        a.name === 'Walk with friends' &&
        a.date.getFullYear() === 2026 &&
        a.date.getMonth() === 1 &&
        a.date.getDate() === 14,
    )
    expect(walk).toBeDefined()
    expect(walk?.avgHr).toBeUndefined()
    expect(walk?.maxHr).toBeUndefined()
    expect(walk?.aerobicTe).toBeUndefined()
    expect(walk?.tss).toBeUndefined()
    expect(walk?.distanceM).toBe(4200)
    expect(walk?.movingTimeS).toBe(3060)
    expect(walk?.steps).toBe(5100)

    const hotelGym = result.activities.find((a) => a.name === 'Hotel gym session')
    expect(hotelGym?.avgHr).toBeUndefined()
    expect(hotelGym?.distanceM).toBe(0)
    expect(hotelGym?.movingTimeS).toBe(2400)
  })

  it('reports Avg Speed consistency against distance and moving time', () => {
    const check = checkGarminSpeedConsistency(parseCsv(demoGarmin))
    expect(check.total).toBeGreaterThan(200)
    expect(check.consistent / check.total).toBeGreaterThan(0.95)
    expect(check.medianRatio).toBeGreaterThan(0.97)
    expect(check.medianRatio).toBeLessThan(1.03)
  })

  it('flags rows whose exported Avg Speed disagrees with distance ÷ time', () => {
    const csv = [
      'Date,Activity Type,Distance,Time,Moving Time,Avg Speed',
      '2026-01-01 10:00:00,Running,10,01:00:00,01:00:00,10',
      '2026-01-02 10:00:00,Cycling,20,01:00:00,01:00:00,15',
      '2026-01-03 10:00:00,Running,0,00:30:00,00:30:00,0',
    ].join('\n')
    const check = checkGarminSpeedConsistency(parseCsv(csv))
    expect(check).toEqual({ total: 2, consistent: 1, medianRatio: 0.875 })
    expect(checkGarminSpeedConsistency(parseCsv('Date,Activity Type\n')).total).toBe(0)
  })

  it('interprets raw numbers using the selected unit system', () => {
    const imperial = importCsv(demoGarmin, { unitSystem: 'imperial' })
    const marathon = imperial.activities.find((a) => a.name === 'Zurich Marathon')
    // Raw 42.2 means 42.2 miles when imperial is selected.
    expect(marathon?.distanceM).toBeCloseTo(42.2 * 1609.344, 3)
    // Raw 439 ascent means 439 feet.
    expect(marathon?.elevationGainM).toBeCloseTo(439 / 3.280839895, 3)
  })
})

describe('Strava bulk export import', () => {
  const result = importCsv(demoStrava, { unitSystem: 'metric' })

  it('maps every row without issues', () => {
    expect(result.source).toBe('strava')
    expect(result.activities).toHaveLength(ACTIVITY_COUNT)
    expect(result.issues).toEqual([])
    expect(result.activities.every((a) => a.source === 'strava')).toBe(true)
  })

  it('maps the marathon row (metric values, seconds, quoted description)', () => {
    const marathon = result.activities.find((a) => a.name === 'Zurich Marathon')
    expect(marathon).toBeDefined()
    expect(marathon?.id).toBe('18750123456')
    expect(marathon?.type).toBe('Run')
    expect(marathon?.rawType).toBe('Run')
    expect(marathon?.date.getFullYear()).toBe(2026)
    expect(marathon?.date.getMonth()).toBe(4)
    expect(marathon?.date.getDate()).toBe(17)
    expect(marathon?.date.getHours()).toBe(9)
    expect(marathon?.distanceM).toBe(42200)
    expect(marathon?.movingTimeS).toBe(12291)
    expect(marathon?.elapsedTimeS).toBe(12507)
    expect(marathon?.elevationGainM).toBe(439)
    expect(marathon?.elevationLossM).toBe(438)
    expect(marathon?.avgHr).toBe(155)
    expect(marathon?.maxHr).toBe(170)
    expect(marathon?.calories).toBe(2600)
    expect(marathon?.relativeEffort).toBe(93)
    expect(marathon?.commute).toBe(false)
    expect(marathon?.description).toBe(
      'Perfect day, crowd was unreal. "Negative split" by two minutes.',
    )
    expect(marathon?.maxSpeedMps).toBeCloseTo(4.556, 3)
  })

  it('maps Strava activity types to canonical types', () => {
    const types = new Map(result.activities.map((a) => [a.rawType, a.type]))
    expect(types.get('VirtualRide')).toBe('Ride')
    expect(types.get('TrailRun')).toBe('Run')
    expect(types.get('Snowshoe')).toBe('Other')
    expect(types.get('WeightTraining')).toBe('Strength')
    expect(types.get('Yoga')).toBe('Yoga')
    expect(types.get('Hike')).toBe('Hike')
    expect(types.get('Swim')).toBe('Swim')
  })

  it('keeps missing cells as undefined', () => {
    const manualWalk = result.activities.find(
      (a) =>
        a.name === 'Walk with friends' &&
        a.date.getFullYear() === 2026 &&
        a.date.getMonth() === 1 &&
        a.date.getDate() === 14,
    )
    expect(manualWalk?.avgHr).toBeUndefined()
    expect(manualWalk?.relativeEffort).toBeUndefined()
    expect(manualWalk?.distanceM).toBe(4200)
    expect(manualWalk?.movingTimeS).toBe(3060)
  })

  it('ignores the unit option (Strava exports are always metric)', () => {
    const withImperialOption = importCsv(demoStrava, { unitSystem: 'imperial' })
    expect(withImperialOption.unitSystem).toBe('metric')
    const marathon = withImperialOption.activities.find((a) => a.name === 'Zurich Marathon')
    expect(marathon?.distanceM).toBe(42200)
  })
})

describe('importing edge cases', () => {
  const mini = [
    'Date,Activity Type,Time,Distance,Moving Time,Elapsed Time,Avg HR,Title,Training Stress Score®',
    '2026-01-01 10:00:00,Running,01:00:00,10,,,150,Morning run,80',
    'not-a-date,Running,01:00:00,10,00:50:00,01:00:00,150,Broken row,80',
    '2026-01-02 10:00:00,Cycling,00:30:00,0,00:25:00,00:30:00,,Zero distance,',
  ].join('\n')

  it('falls back to Time when Moving Time / Elapsed Time are blank', () => {
    const result = importTable(parseCsv(mini), { source: 'garmin', unitSystem: 'metric' })
    expect(result.activities).toHaveLength(2)
    const first = result.activities[0]
    expect(first.name).toBe('Morning run')
    expect(first.distanceM).toBe(10000)
    expect(first.movingTimeS).toBe(3600)
    expect(first.elapsedTimeS).toBe(3600)
    expect(first.avgHr).toBe(150)
    expect(first.tss).toBe(80)
  })

  it('skips rows with invalid dates and reports the file row number', () => {
    const result = importTable(parseCsv(mini), { source: 'garmin', unitSystem: 'metric' })
    expect(result.issues).toHaveLength(1)
    expect(result.issues[0].row).toBe(3)
    expect(result.issues[0].message).toMatch(/Date/)
    expect(result.totalRows).toBe(3)
  })

  it('keeps zero distances and empty cells distinct', () => {
    const result = importTable(parseCsv(mini), { source: 'garmin', unitSystem: 'metric' })
    const second = result.activities[1]
    expect(second.type).toBe('Ride')
    expect(second.distanceM).toBe(0)
    expect(second.movingTimeS).toBe(1500)
    expect(second.avgHr).toBeUndefined()
    expect(second.tss).toBeUndefined()
    expect(second.calories).toBeUndefined()
  })

  it('reports unknown sources instead of guessing', () => {
    const result = importCsv('foo,bar\n1,2')
    expect(result.source).toBe('unknown')
    expect(result.activities).toEqual([])
    expect(result.issues[0]?.message).toMatch(/Unrecognized CSV headers/)
    expect(result.totalRows).toBe(1)
  })

  it('handles an empty file without throwing', () => {
    const result = importCsv('')
    expect(result.source).toBe('unknown')
    expect(result.activities).toEqual([])
    expect(result.totalRows).toBe(0)
  })
})
