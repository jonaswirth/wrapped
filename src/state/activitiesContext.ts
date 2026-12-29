import { createContext, useContext } from 'react'
import type { ImportResult, UnitSystem } from '../lib/schema'

export interface CommitMeta {
  /** True when the data came from the bundled sample export. */
  isDemo?: boolean
  /** Units chosen in the confirmation step. Defaults to the file's own unit system. */
  displayUnits?: UnitSystem
}

export interface ActivitiesContextValue {
  /** The committed import, or `null` while still on the import screen. */
  result: ImportResult | null
  isDemo: boolean
  /** Units used for display. Defaults to the file's unit system on commit and can be toggled. */
  displayUnits: UnitSystem
  commit(result: ImportResult, meta?: CommitMeta): void
  setDisplayUnits(units: UnitSystem): void
  clear(): void
}

export const ActivitiesContext = createContext<ActivitiesContextValue | null>(null)

export function useActivities(): ActivitiesContextValue {
  const context = useContext(ActivitiesContext)
  if (!context) throw new Error('useActivities must be used inside <ActivitiesProvider>')
  return context
}
