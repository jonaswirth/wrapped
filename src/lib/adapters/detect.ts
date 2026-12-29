import type { ActivitySource } from '../schema'
import { GARMIN_HEADERS } from './garmin'
import { normalizeHeader } from './headers'
import { STRAVA_HEADERS } from './strava'

const GARMIN_SIGNATURE = GARMIN_HEADERS.map(normalizeHeader)
const STRAVA_SIGNATURE = STRAVA_HEADERS.map(normalizeHeader)

/** Minimum share of known signature columns that must be present. */
const MATCH_THRESHOLD = 0.5

export interface SourceDetection {
  source: ActivitySource
  garminScore: number
  stravaScore: number
}

function signatureScore(present: Set<string>, signature: string[]): number {
  if (signature.length === 0) return 0
  let matched = 0
  for (const header of signature) {
    if (present.has(header)) matched += 1
  }
  return matched / signature.length
}

export function detectSource(normalizedHeaders: string[]): SourceDetection {
  const present = new Set(normalizedHeaders)
  const garminScore = signatureScore(present, GARMIN_SIGNATURE)
  const stravaScore = signatureScore(present, STRAVA_SIGNATURE)

  let source: ActivitySource = 'unknown'
  if (garminScore >= MATCH_THRESHOLD && garminScore >= stravaScore) {
    source = 'garmin'
  } else if (stravaScore >= MATCH_THRESHOLD) {
    source = 'strava'
  }
  return { source, garminScore, stravaScore }
}
