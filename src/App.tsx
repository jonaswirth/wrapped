import { Dashboard } from './features/dashboard/Dashboard'
import { ImportScreen } from './features/import/ImportScreen'
import { ActivitiesProvider } from './state/activities'
import { useActivities } from './state/activitiesContext'

function AppContent() {
  const { result } = useActivities()
  return result ? <Dashboard /> : <ImportScreen />
}

export default function App() {
  return (
    <ActivitiesProvider>
      <AppContent />
    </ActivitiesProvider>
  )
}
