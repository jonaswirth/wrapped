import { describe, expect, it } from 'vitest'
import { normalizeHeader } from './headers'
import { parseBool, parseDuration, parseGarminDate, parseNumber, parseStravaDate } from './parse'

describe('normalizeHeader', () => {
  it('strips BOM, trademark marks, punctuation and case', () => {
    expect(normalizeHeader('\uFEFFTraining Stress Score®')).toBe('training stress score')
    expect(normalizeHeader('Training Stress Score™')).toBe('training stress score')
    expect(normalizeHeader('Avg. Bike Cadence')).toBe('avg bike cadence')
    expect(normalizeHeader('  Activity   Type ')).toBe('activity type')
    expect(normalizeHeader('Max HR')).toBe('max hr')
  })
})

describe('parseNumber', () => {
  it('parses plain numbers', () => {
    expect(parseNumber('42.195')).toBe(42.195)
    expect(parseNumber(' 7 ')).toBe(7)
    expect(parseNumber('.5')).toBe(0.5)
    expect(parseNumber('0')).toBe(0)
    expect(parseNumber('-12.5')).toBe(-12.5)
  })

  it('handles thousands separators and decimal commas', () => {
    expect(parseNumber('1,234.5')).toBe(1234.5)
    expect(parseNumber('1,234')).toBe(1234)
    expect(parseNumber('12,5')).toBe(12.5)
    expect(parseNumber('1.234,5')).toBe(1234.5)
    expect(parseNumber("1'234.5")).toBe(1234.5)
    expect(parseNumber('1 234,5')).toBe(1234.5)
    expect(parseNumber('1\u00a0234')).toBe(1234)
  })

  it('tolerates trailing unit text', () => {
    expect(parseNumber('10.5 km')).toBe(10.5)
  })

  it('returns undefined for empty or non-numeric cells (never 0)', () => {
    expect(parseNumber('')).toBeUndefined()
    expect(parseNumber('   ')).toBeUndefined()
    expect(parseNumber(undefined)).toBeUndefined()
    expect(parseNumber(null)).toBeUndefined()
    expect(parseNumber('-')).toBeUndefined()
    expect(parseNumber('--')).toBeUndefined()
    expect(parseNumber('abc')).toBeUndefined()
    expect(parseNumber('N/A')).toBeUndefined()
  })
})

describe('parseDuration', () => {
  it('parses hh:mm:ss and mm:ss', () => {
    expect(parseDuration('01:02:13')).toBe(3733)
    expect(parseDuration('30:05')).toBe(1805)
    expect(parseDuration('00:00:00')).toBe(0)
  })

  it('handles hour values of 24 and above', () => {
    expect(parseDuration('26:15:00')).toBe(26 * 3600 + 15 * 60)
    expect(parseDuration('123:59:59')).toBe(123 * 3600 + 59 * 60 + 59)
  })

  it('treats bare numbers as seconds', () => {
    expect(parseDuration('3600')).toBe(3600)
    expect(parseDuration('3529')).toBe(3529)
  })

  it('rejects empty and malformed values', () => {
    expect(parseDuration('')).toBeUndefined()
    expect(parseDuration(undefined)).toBeUndefined()
    expect(parseDuration('abc')).toBeUndefined()
    expect(parseDuration('1:2:3:4')).toBeUndefined()
    expect(parseDuration('-05:00')).toBeUndefined()
    expect(parseDuration('1:xx')).toBeUndefined()
  })
})

describe('parseGarminDate', () => {
  it('parses YYYY-MM-DD HH:mm:ss as local wall-clock time', () => {
    const date = parseGarminDate('2026-03-14 07:31:02')
    expect(date).toBeInstanceOf(Date)
    expect(date?.getFullYear()).toBe(2026)
    expect(date?.getMonth()).toBe(2)
    expect(date?.getDate()).toBe(14)
    expect(date?.getHours()).toBe(7)
    expect(date?.getMinutes()).toBe(31)
    expect(date?.getSeconds()).toBe(2)
  })

  it('defaults missing time parts to midnight', () => {
    const date = parseGarminDate('2026-03-14')
    expect(date?.getHours()).toBe(0)
    expect(date?.getMinutes()).toBe(0)
  })

  it('rejects rolled-over dates and other formats', () => {
    expect(parseGarminDate('2026-02-30 10:00:00')).toBeUndefined()
    expect(parseGarminDate('2026-13-01 10:00:00')).toBeUndefined()
    expect(parseGarminDate('14.03.2026 07:31')).toBeUndefined()
    expect(parseGarminDate('Oct 1, 2025, 7:24:11 PM')).toBeUndefined()
    expect(parseGarminDate('')).toBeUndefined()
    expect(parseGarminDate(undefined)).toBeUndefined()
  })
})

describe('parseStravaDate', () => {
  it('parses Strava activity dates as local wall-clock time', () => {
    const date = parseStravaDate('Oct 1, 2025, 7:24:11 PM')
    expect(date?.getFullYear()).toBe(2025)
    expect(date?.getMonth()).toBe(9)
    expect(date?.getDate()).toBe(1)
    expect(date?.getHours()).toBe(19)
    expect(date?.getMinutes()).toBe(24)
    expect(date?.getSeconds()).toBe(11)
  })

  it('handles 12 AM / 12 PM correctly', () => {
    const midnight = parseStravaDate('Jan 3, 2026, 12:05:00 AM')
    expect(midnight?.getHours()).toBe(0)
    expect(midnight?.getDate()).toBe(3)

    const noon = parseStravaDate('May 17, 2026, 12:30:00 PM')
    expect(noon?.getHours()).toBe(12)
    expect(noon?.getMinutes()).toBe(30)
  })

  it('accepts full month names', () => {
    const date = parseStravaDate('September 6, 2026, 8:40:00 AM')
    expect(date?.getMonth()).toBe(8)
    expect(date?.getHours()).toBe(8)
  })

  it('rejects other formats and invalid values', () => {
    expect(parseStravaDate('2026-05-17 09:05:12')).toBeUndefined()
    expect(parseStravaDate('Foo 1, 2026, 9:05:00 AM')).toBeUndefined()
    expect(parseStravaDate('May 17, 2026, 13:00:00 PM')).toBeUndefined()
    expect(parseStravaDate('Feb 30, 2026, 9:00:00 AM')).toBeUndefined()
    expect(parseStravaDate('')).toBeUndefined()
  })
})

describe('parseBool', () => {
  it('accepts common truthy/falsy labels', () => {
    expect(parseBool('true')).toBe(true)
    expect(parseBool('TRUE')).toBe(true)
    expect(parseBool('1')).toBe(true)
    expect(parseBool('yes')).toBe(true)
    expect(parseBool('false')).toBe(false)
    expect(parseBool('0')).toBe(false)
    expect(parseBool('no')).toBe(false)
    expect(parseBool('')).toBeUndefined()
    expect(parseBool('maybe')).toBeUndefined()
  })
})
