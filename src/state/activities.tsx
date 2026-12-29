import { useCallback, useMemo, useState, type ReactNode } from 'react'
import type { ImportResult, UnitSystem } from '../lib/schema'
import {
  ActivitiesContext,
  type ActivitiesContextValue,
  type CommitMeta,
} from './activitiesContext'

export function ActivitiesProvider({ children }: { children: ReactNode }) {
  const [result, setResult] = useState<ImportResult | null>(null)
  const [isDemo, setIsDemo] = useState(false)
  const [displayUnits, setDisplayUnits] = useState<UnitSystem>('metric')

  const commit = useCallback((next: ImportResult, meta: CommitMeta = {}) => {
    setResult(next)
    setIsDemo(meta.isDemo ?? false)
    setDisplayUnits(meta.displayUnits ?? next.unitSystem)
  }, [])

  const clear = useCallback(() => {
    setResult(null)
    setIsDemo(false)
  }, [])

  const value = useMemo<ActivitiesContextValue>(
    () => ({ result, isDemo, displayUnits, commit, setDisplayUnits, clear }),
    [result, isDemo, displayUnits, commit, clear],
  )

  return <ActivitiesContext.Provider value={value}>{children}</ActivitiesContext.Provider>
}
