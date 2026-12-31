import { describe, expect, it } from 'vitest'
import { makeActivity } from '../test/factories'
import { buildBreakdown } from './breakdown'

const d = (m: number, day: number) => new Date(2026, m - 1, day, 9)

const activities = [
  makeActivity({
    date: d(1, 2),
    type: 'Run',
    rawType: 'Running',
    movingTimeS: 3600,
    distanceM: 10000,
  }),
  makeActivity({
    date: d(1, 3),
    type: 'Ride',
    rawType: 'Road Biking',
    movingTimeS: 1800,
    distanceM: 40000,
  }),
  makeActivity({ date: d(1, 4), type: 'Yoga', rawType: 'Yoga', movingTimeS: 900, distanceM: 0 }),
  makeActivity({ date: d(1, 5), type: 'Strength', rawType: 'Strength Training', movingTimeS: 600 }),
]

describe('buildBreakdown', () => {
  it('slices moving time by activity type, largest first, omitting zero values', () => {
    const slices = buildBreakdown(activities, 'time')
    expect(slices.map((slice) => slice.type)).toEqual(['Run', 'Ride', 'Yoga', 'Strength'])
    expect(slices[0]).toMatchObject({ type: 'Run', value: 3600 })
    expect(slices[0].share).toBeCloseTo(3600 / 6900)
    expect(slices.reduce((sum, slice) => sum + slice.share, 0)).toBeCloseTo(1)
  })

  it('slices distance by activity type, omitting activities without distance', () => {
    const slices = buildBreakdown(activities, 'distance')
    expect(slices).toEqual([
      { type: 'Ride', value: 40000, share: 0.8 },
      { type: 'Run', value: 10000, share: 0.2 },
    ])
  })

  it('counts activities by type, including sports without time or distance', () => {
    const moreRuns = [
      ...activities,
      makeActivity({ date: d(1, 6), type: 'Run', rawType: 'Running' }),
      makeActivity({ date: d(1, 7), type: 'Run', rawType: 'Running' }),
    ]
    const slices = buildBreakdown(moreRuns, 'count')
    expect(slices.map((slice) => slice.type)).toEqual(['Run', 'Ride', 'Strength', 'Yoga'])
    expect(slices[0]).toEqual({ type: 'Run', value: 3, share: 0.5 })
    expect(slices.reduce((sum, slice) => sum + slice.value, 0)).toBe(6)
    expect(slices.reduce((sum, slice) => sum + slice.share, 0)).toBeCloseTo(1)
  })

  it('breaks ties by canonical sport order and handles empty input', () => {
    const tied = [
      makeActivity({ date: d(1, 2), type: 'Swim', rawType: 'Swimming', movingTimeS: 1800 }),
      makeActivity({ date: d(1, 3), type: 'Run', rawType: 'Running', movingTimeS: 1800 }),
    ]
    expect(buildBreakdown(tied, 'time').map((slice) => slice.type)).toEqual(['Run', 'Swim'])
    expect(buildBreakdown([], 'time')).toEqual([])
    expect(buildBreakdown([], 'distance')).toEqual([])
  })
})
