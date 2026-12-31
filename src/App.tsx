import { useState } from 'react'
import { Dashboard } from './features/dashboard/Dashboard'
import { ImportScreen } from './features/import/ImportScreen'
import { StoryDeck } from './features/story/StoryDeck'
import { availableYears } from './lib/stats'
import { ActivitiesProvider } from './state/activities'
import { useActivities } from './state/activitiesContext'

function AppContent() {
  const { result } = useActivities()
  /** Year the story is open for, or `null` while viewing the dashboard. */
  const [storyYear, setStoryYear] = useState<number | null>(null)

  if (!result) {
    // A fresh import jumps straight into the story for the newest year in the file.
    return (
      <ImportScreen
        onImported={(imported) => setStoryYear(availableYears(imported.activities)[0] ?? null)}
      />
    )
  }
  if (storyYear !== null) {
    return <StoryDeck initialYear={storyYear} onClose={() => setStoryYear(null)} />
  }
  return <Dashboard onOpenStory={setStoryYear} />
}

export default function App() {
  return (
    <ActivitiesProvider>
      <AppContent />
    </ActivitiesProvider>
  )
}
