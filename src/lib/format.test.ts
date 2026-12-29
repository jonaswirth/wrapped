import { describe, expect, it } from 'vitest'
import {
  formatDistance,
  formatDistanceShort,
  formatDurationClock,
  formatDurationLong,
  formatElevation,
  formatNumber,
  formatPace,
  formatPercent,
  formatSpeed,
} from './format'

describe('formatDistance', () => {
  it('formats metric and imperial distances with grouping', () => {
    expect(formatDistance(4662500, 'metric')).toBe('4,662.5 km')
    expect(formatDistance(1609.344, 'imperial')).toBe('1.0 mi')
    expect(formatDistance(42195, 'metric', 2)).toBe('42.20 km')
  })
})

describe('formatElevation', () => {
  it('formats metres and feet', () => {
    expect(formatElevation(47549, 'metric')).toBe('47,549 m')
    expect(formatElevation(304.8, 'imperial')).toBe('1,000 ft')
  })
})

describe('formatDurationLong', () => {
  it('formats aggregate durations', () => {
    expect(formatDurationLong(0)).toBe('0s')
    expect(formatDurationLong(45)).toBe('45s')
    expect(formatDurationLong(125)).toBe('2m')
    expect(formatDurationLong(3725)).toBe('1h 2m')
    expect(formatDurationLong(335 * 3600 + 12 * 60)).toBe('335h 12m')
  })
})

describe('formatDurationClock', () => {
  it('formats clock durations', () => {
    expect(formatDurationClock(0)).toBe('0:00')
    expect(formatDurationClock(2527)).toBe('42:07')
    expect(formatDurationClock(3725)).toBe('1:02:05')
    expect(formatDurationClock(12291)).toBe('3:24:51')
  })
})

describe('formatPace', () => {
  it('formats pace per km and per mile', () => {
    expect(formatPace(300, 'metric')).toBe('5:00 /km')
    expect(formatPace(324, 'metric')).toBe('5:24 /km')
    expect(formatPace(300, 'imperial')).toBe('8:03 /mi')
  })
})

describe('formatSpeed', () => {
  it('formats km/h and mph', () => {
    expect(formatSpeed(10, 'metric')).toBe('36.0 km/h')
    expect(formatSpeed(10, 'imperial')).toBe('22.4 mph')
  })
})

describe('number helpers', () => {
  it('formats numbers and percentages', () => {
    expect(formatNumber(1234567.891, { maximumFractionDigits: 1 })).toBe('1,234,567.9')
    expect(formatPercent(0.3812)).toBe('38%')
    expect(formatDistanceShort(42195, 'metric')).toBe('42.20 km')
  })
})
