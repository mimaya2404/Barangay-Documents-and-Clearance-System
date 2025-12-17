import { useEffect, useMemo, useState } from 'react'
import Header from '../../components/header'
import type { StaffUser } from '../../App'
import './staff_base.css'
import './staff_dashboard.css'

const API_BASE_URL = 'http://localhost:8000'

interface StaffDashboardProps {
  staff: StaffUser
  onGoDashboard: () => void
  onGoDocuments: () => void
  onGoTodo: () => void
  onGoToClaim: () => void
  onGoHistory: () => void
  onGoSettings: () => void
  onGoDocumentsCreate: () => void
  onLogout: () => void
}

interface StaffSummary {
  total_requests: number
  pending_requests: number
  todo_requests?: number
}

export default function StaffDashboard({
  staff,
  onGoDashboard,
  onGoDocuments,
  onGoTodo,
  onGoToClaim,
  onGoHistory,
  onGoSettings,
  onGoDocumentsCreate,
  onLogout,
}: StaffDashboardProps) {
  const [summary, setSummary] = useState<StaffSummary>({
    total_requests: 0,
    pending_requests: 0,
    todo_requests: 0,
  })
  const [error, setError] = useState<string | null>(null)
  const staffFullName = useMemo(
    () => [staff.first_name, staff.last_name].filter(Boolean).join(' '),
    [staff.first_name, staff.last_name],
  )

  const loadDashboard = async () => {
    setError(null)
    try {
      const summaryResponse = await fetch(
        `${API_BASE_URL}/api/staff/summary?staff_name=${encodeURIComponent(staffFullName)}`,
        {
          headers: { Accept: 'application/json' },
        }
      )

      if (!summaryResponse.ok) {
        throw new Error('Unable to load summary information.')
      }

      const summaryData = (await summaryResponse.json()) as StaffSummary

      setSummary(summaryData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load the dashboard.')
    }
  }

  useEffect(() => {
    void loadDashboard()
  }, [])

  return (
    <div className="staff-page">
      <Header
        variant="staff"
        activePage="dashboard"
        onGoDashboard={onGoDashboard}
        onGoDocuments={onGoDocuments}
        onGoTodo={onGoTodo}
        onGoToClaim={onGoToClaim}
        onGoHistory={onGoHistory}
        onGoSettings={onGoSettings}
        onGoDocumentsCreate={onGoDocumentsCreate}
        onLogout={onLogout}
      />

      <main className="staff-main">
        <section className="staff-card staff-dashboard__welcome">
          <h2>Welcome back, {staff.first_name}!</h2>
          <p>Keep an eye on new resident submissions and recent activity.</p>

          <div className="staff-dashboard__stats">
            <article>
              <p>Total requests</p>
              <strong>{summary.total_requests}</strong>
            </article>
            <article>
              <p>Pending queue</p>
              <strong>{summary.pending_requests}</strong>
            </article>
            {summary.todo_requests !== undefined && (
              <article>
                <p>My to-do requests</p>
                <strong>{summary.todo_requests}</strong>
              </article>
            )}
          </div>
          {error && <p className="staff-dashboard__error">{error}</p>}
        </section>
      </main>
    </div>
  )
}

