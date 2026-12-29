import { describe, expect, it } from 'vitest'
import {
  defaultUnitSystem,
  displayDistance,
  displayElevation,
  displaySpeed,
  distanceToMeters,
  elevationToMeters,
  speedToMps,
} from './units'

describe('unit conversions', () => {
  it('converts raw export values to SI', () => {
    expect(distanceToMeters(10, 'metric')).toBe(10000)
    expect(distanceToMeters(1, 'imperial')).toBeCloseTo(1609.344, 5)
    expect(elevationToMeters(100, 'metric')).toBe(100)
    expect(elevationToMeters(100, 'imperial')).toBeCloseTo(30.48, 5)
    expect(speedToMps(36, 'metric')).toBeCloseTo(10, 10)
    expect(speedToMps(1, 'imperial')).toBeCloseTo(0.44704, 6)
  })

  it('converts SI to display units', () => {
    expect(displayDistance(10000, 'metric')).toBe(10)
    expect(displayDistance(1609.344, 'imperial')).toBeCloseTo(1, 10)
    expect(displayElevation(100, 'metric')).toBe(100)
    expect(displayElevation(30.48, 'imperial')).toBeCloseTo(100, 6)
    expect(displaySpeed(10, 'metric')).toBeCloseTo(36, 10)
    expect(displaySpeed(10, 'imperial')).toBeCloseTo(22.369, 3)
  })
})

describe('defaultUnitSystem', () => {
  it('guesses imperial for US/GB locales and metric elsewhere', () => {
    expect(defaultUnitSystem('en-US')).toBe('imperial')
    expect(defaultUnitSystem('en-GB')).toBe('imperial')
    expect(defaultUnitSystem('de-CH')).toBe('metric')
    expect(defaultUnitSystem('en-AU')).toBe('metric')
    expect(defaultUnitSystem('')).toBe('metric')
    expect(defaultUnitSystem('not a locale')).toBe('metric')
  })
})
