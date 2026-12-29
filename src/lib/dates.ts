export const MONTH_LABELS = [
  'Jan',
  'Feb',
  'Mar',
  'Apr',
  'May',
  'Jun',
  'Jul',
  'Aug',
  'Sep',
  'Oct',
  'Nov',
  'Dec',
] as const

export const MONTH_FULL_LABELS = [
  'January',
  'February',
  'March',
  'April',
  'May',
  'June',
  'July',
  'August',
  'September',
  'October',
  'November',
  'December',
] as const

/** Weekday labels in display order (Monday first). */
export const WEEKDAY_LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'] as const

export function pad2(value: number): string {
  return String(value).padStart(2, '0')
}

/** Local calendar day key, e.g. `2026-03-14`. */
export function toDayKey(date: Date): string {
  return `${date.getFullYear()}-${pad2(date.getMonth() + 1)}-${pad2(date.getDate())}`
}

/** e.g. `Mar 14` */
export function formatDayMonth(date: Date): string {
  return `${MONTH_LABELS[date.getMonth()]} ${date.getDate()}`
}

/** e.g. `Mar 14, 2026` */
export function formatDateMedium(date: Date): string {
  return `${MONTH_LABELS[date.getMonth()]} ${date.getDate()}, ${date.getFullYear()}`
}

/** Monday-first weekday index (0 = Monday … 6 = Sunday). */
export function weekdayIndex(date: Date): number {
  return (date.getDay() + 6) % 7
}

/** e.g. `Saturday` (from a Monday-first index). */
export function weekdayNameFromIndex(index: number): string {
  const full = [
    'Monday',
    'Tuesday',
    'Wednesday',
    'Thursday',
    'Friday',
    'Saturday',
    'Sunday',
  ] as const
  return full[((index % 7) + 7) % 7]
}
