import type { Activity } from '../lib/schema'

let counter = 0

/** Build a canonical activity for tests. Local `new Date(year, monthIndex, day, hour)` dates. */
export function makeActivity(overrides: Partial<Activity> & { date: Date }): Activity {
  const id = overrides.id ?? `test-${(counter += 1)}`
  return {
    type: 'Run',
    rawType: 'Running',
    source: 'garmin',
    ...overrides,
    id,
  }
}
