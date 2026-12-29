function buildLocalDate(
  year: number,
  month: number,
  day: number,
  hours: number,
  minutes: number,
  seconds: number,
): Date | undefined {
  if (month < 1 || month > 12 || day < 1 || day > 31) return undefined
  if (hours < 0 || hours > 23 || minutes < 0 || minutes > 59 || seconds < 0 || seconds > 59) {
    return undefined
  }
  const date = new Date(year, month - 1, day, hours, minutes, seconds)
  // Reject dates that JavaScript silently rolled over (e.g. 2026-02-31 → Mar 3).
  if (
    date.getFullYear() !== year ||
    date.getMonth() !== month - 1 ||
    date.getDate() !== day ||
    date.getHours() !== hours ||
    date.getMinutes() !== minutes ||
    date.getSeconds() !== seconds
  ) {
    return undefined
  }
  return date
}

/**
 * Parse a plain or formatted number.
 * Handles surrounding whitespace/NBSP, thousands separators and decimal commas.
 * Empty cells and non-numeric text return `undefined` (never 0).
 */
export function parseNumber(raw: string | null | undefined): number | undefined {
  if (raw == null) return undefined
  let text = raw.replace(/[\s\u00a0\u202f']/g, '')
  if (text === '' || text === '-' || text === '--') return undefined

  const hasComma = text.includes(',')
  const hasDot = text.includes('.')
  if (hasComma && hasDot) {
    // Whichever separator comes last is the decimal separator.
    if (text.lastIndexOf(',') > text.lastIndexOf('.')) {
      text = text.replace(/\./g, '').replace(',', '.')
    } else {
      text = text.replace(/,/g, '')
    }
  } else if (hasComma) {
    // "1,234" / "12,345,678" → thousands; "12,5" → decimal comma.
    if (/^[+-]?\d{1,3}(,\d{3})+$/.test(text)) {
      text = text.replace(/,/g, '')
    } else {
      text = text.replace(',', '.')
    }
  }

  const match = /^[+-]?(?:\d+\.?\d*|\.\d+)(?:[eE][+-]?\d+)?/.exec(text)
  if (!match) return undefined
  const value = Number(match[0])
  return Number.isFinite(value) ? value : undefined
}

/**
 * Parse a duration into seconds.
 * Accepts colon strings (`hh:mm:ss`, `mm:ss`, hours may exceed 24) and bare seconds.
 */
export function parseDuration(raw: string | null | undefined): number | undefined {
  if (raw == null) return undefined
  const text = raw.trim()
  if (text === '') return undefined

  if (!text.includes(':')) {
    const seconds = parseNumber(text)
    return seconds !== undefined && seconds >= 0 ? seconds : undefined
  }

  const parts = text.split(':')
  if (parts.length < 2 || parts.length > 3) return undefined
  if (parts.some((part) => !/^\d+$/.test(part.trim()))) return undefined
  const numbers = parts.map((part) => Number(part.trim()))
  if (numbers.some((n) => !Number.isFinite(n))) return undefined
  if (parts.length === 2) {
    const [minutes, seconds] = numbers
    return minutes * 60 + seconds
  }
  const [hours, minutes, seconds] = numbers
  return hours * 3600 + minutes * 60 + seconds
}

const GARMIN_DATE_RE = /^(\d{4})-(\d{1,2})-(\d{1,2})(?:[ T](\d{1,2}):(\d{2})(?::(\d{2}))?)?$/

/** Parse Garmin's `YYYY-MM-DD HH:mm:ss` as local wall-clock time. */
export function parseGarminDate(raw: string | null | undefined): Date | undefined {
  if (raw == null) return undefined
  const match = GARMIN_DATE_RE.exec(raw.trim())
  if (!match) return undefined
  return buildLocalDate(
    Number(match[1]),
    Number(match[2]),
    Number(match[3]),
    match[4] === undefined ? 0 : Number(match[4]),
    match[5] === undefined ? 0 : Number(match[5]),
    match[6] === undefined ? 0 : Number(match[6]),
  )
}

const MONTH_NAME_INDEX: Record<string, number> = {
  jan: 1,
  feb: 2,
  mar: 3,
  apr: 4,
  may: 5,
  jun: 6,
  jul: 7,
  aug: 8,
  sep: 9,
  oct: 10,
  nov: 11,
  dec: 12,
}

const STRAVA_DATE_RE =
  /^([A-Za-z]{3,9})\.?\s+(\d{1,2}),?\s+(\d{4}),?\s+(\d{1,2}):(\d{2})(?::(\d{2}))?\s*([AaPp])\.?[Mm]\.?$/

/** Parse Strava's `Oct 1, 2025, 7:24:11 PM` style date as local wall-clock time. */
export function parseStravaDate(raw: string | null | undefined): Date | undefined {
  if (raw == null) return undefined
  const match = STRAVA_DATE_RE.exec(raw.trim())
  if (!match) return undefined
  const month = MONTH_NAME_INDEX[match[1].slice(0, 3).toLowerCase()]
  if (!month) return undefined
  const hour12 = Number(match[4])
  if (hour12 < 1 || hour12 > 12) return undefined
  const isPm = match[7].toLowerCase() === 'p'
  const hours = isPm ? (hour12 === 12 ? 12 : hour12 + 12) : hour12 === 12 ? 0 : hour12
  return buildLocalDate(
    Number(match[3]),
    month,
    Number(match[2]),
    hours,
    Number(match[5]),
    match[6] === undefined ? 0 : Number(match[6]),
  )
}

/** Parse typical boolean cells (`true`/`false`, `1`/`0`, `yes`/`no`). */
export function parseBool(raw: string | null | undefined): boolean | undefined {
  if (raw == null) return undefined
  const text = raw.trim().toLowerCase()
  if (text === 'true' || text === '1' || text === 'yes' || text === 'y') return true
  if (text === 'false' || text === '0' || text === 'no' || text === 'n') return false
  return undefined
}
