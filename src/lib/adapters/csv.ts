import Papa from 'papaparse'
import type { ImportIssue } from '../schema'
import { normalizeHeader } from './headers'

export interface CsvTable {
  /** Original header names, in column order. */
  headers: string[]
  /** Normalized header names, aligned with `headers`. */
  normalizedHeaders: string[]
  /** Raw data rows (no header row), values aligned with the headers. */
  rows: string[][]
  /** Problems reported by the CSV parser. */
  issues: ImportIssue[]
}

export function parseCsv(text: string): CsvTable {
  const result = Papa.parse<string[]>(text, { header: false, skipEmptyLines: 'greedy' })
  const nonEmpty = result.data.filter(
    (row) => Array.isArray(row) && row.some((cell) => String(cell ?? '').trim() !== ''),
  )
  if (nonEmpty.length === 0) {
    return { headers: [], normalizedHeaders: [], rows: [], issues: [] }
  }

  const headers = nonEmpty[0].map((cell) =>
    String(cell ?? '')
      .replace(/^\uFEFF/, '')
      .trim(),
  )
  const normalizedHeaders = headers.map(normalizeHeader)
  const rows = nonEmpty.slice(1).map((row) => row.map((cell) => (cell == null ? '' : String(cell))))

  const issues: ImportIssue[] = []
  for (const error of result.errors) {
    if (issues.length >= 10) break
    issues.push({ row: (error.row ?? 0) + 1, message: error.message })
  }

  return { headers, normalizedHeaders, rows, issues }
}

export interface RowReader {
  /** Trimmed cell value for a normalized header; empty string when the column is missing. */
  raw(header: string): string
  has(header: string): boolean
}

/** Build a per-row reader from the table's normalized headers. */
export function createRowReaderFactory(normalizedHeaders: string[]) {
  const indexByHeader = new Map<string, number>()
  normalizedHeaders.forEach((header, index) => {
    if (header !== '' && !indexByHeader.has(header)) indexByHeader.set(header, index)
  })

  return function readerForRow(row: string[]): RowReader {
    return {
      has: (header) => indexByHeader.has(header),
      raw: (header) => {
        const index = indexByHeader.get(header)
        if (index === undefined) return ''
        return (row[index] ?? '').trim()
      },
    }
  }
}
