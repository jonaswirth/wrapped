import { describe, expect, it } from 'vitest'
import { distanceEquivalent } from './distanceEquivalents'

describe('distanceEquivalent', () => {
  it('returns undefined for zero distance or sports without a yardstick', () => {
    expect(distanceEquivalent('Run', 0)).toBeUndefined()
    expect(distanceEquivalent('Run', -100)).toBeUndefined()
    expect(distanceEquivalent('Yoga', 5000)).toBeUndefined()
    expect(distanceEquivalent('Strength', 5000)).toBeUndefined()
    expect(distanceEquivalent('Other', 5000)).toBeUndefined()
  })

  it('expresses running distance in marathons', () => {
    expect(distanceEquivalent('Run', 1_501_900)).toEqual({
      count: '35.6',
      unit: 'marathons',
      referenceLabel: '42.2 km',
      text: '35.6 marathons',
    })
  })

  it('uses the singular when the rounded ratio is 1', () => {
    expect(distanceEquivalent('Run', 42_195)).toEqual({
      count: '1',
      unit: 'marathon',
      referenceLabel: '42.2 km',
      text: '1 marathon',
    })
    // 42.02 km rounds to 1.00 marathon.
    expect(distanceEquivalent('Run', 42_020)).toEqual({
      count: '1',
      unit: 'marathon',
      referenceLabel: '42.2 km',
      text: '1 marathon',
    })
  })

  it('uses sport-specific yardsticks for rides, swims, hikes and walks', () => {
    expect(distanceEquivalent('Ride', 3_160_000)?.text).toBe('10.9 Milan–Sanremo races')
    expect(distanceEquivalent('Swim', 14_900)?.text).toBe('3.9 Ironman swims')
    expect(distanceEquivalent('Hike', 123_000)?.text).toBe('0.95 Everest Base Camp treks')
    expect(distanceEquivalent('Walk', 49_000)?.text).toBe('4.9 10K walks')
  })

  it('scales precision with the ratio', () => {
    expect(distanceEquivalent('Run', 5_000)?.text).toBe('0.12 marathons')
    expect(distanceEquivalent('Run', 4_219_500)?.text).toBe('100 marathons')
    expect(distanceEquivalent('Run', 4_219_500 * 12.34)?.text).toBe('1,234 marathons')
  })
})
