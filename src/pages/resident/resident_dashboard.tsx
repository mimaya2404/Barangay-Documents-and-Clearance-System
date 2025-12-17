import { useCallback, useEffect, useState } from 'react'
import Header from '../../components/header'
import type { ResidentUser } from '../../App'
import type { RequestStatus, RequestType } from '../../types/requests'
import './resident_dashboard.css'

const API_BASE_URL = 'http://localhost:8000'

const requestLabels: Record<RequestType, string> = {
  concern: 'Concern',
  barangay_clearance: 'Barangay Clearance',
  indigency: 'Certificate of Indigency',
}

interface ResidentDashboardProps {
  resident: ResidentUser
  onGoDashboard: () => void
  onGoRequest: () => void
  onGoHistory: () => void
  onGoSettings: () => void
  onLogout: () => void
}

interface ResidentSummary {
  counts: {
    pending: number
    done: number
    rejected: number
  }
  activities: ResidentActivity[]
}

interface ResidentActivity {
  id: number
  request_type: RequestType
  status: RequestStatus
  message: string
  updated_at: string | null
}

export default function ResidentDashboard({
  resident,
  onGoDashboard,
  onGoRequest,
  onGoHistory,
  onGoSettings,
  onLogout,
}: ResidentDashboardProps) {
  const [summary, setSummary] = useState<ResidentSummary>({
    counts: { pending: 0, done: 0, rejected: 0 },
    activities: [],
  })
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadSummary = useCallback(async () => {
    setError(null)
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/residents/${resident.id}/requests/summary`, {
        headers: { Accept: 'application/json' },
      })

      if (!response.ok) {
        throw new Error('Unable to load your dashboard right now.')
      }

      const data = (await response.json()) as ResidentSummary
      setSummary(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your dashboard right now.')
    } finally {
      setLoading(false)
    }
  }, [resident.id])

  useEffect(() => {
    void loadSummary()
  }, [loadSummary])

  return (
    <div className="resident-page">
      <Header
        variant="resident"
        activePage="dashboard"
        onGoDashboard={onGoDashboard}
        onGoRequest={onGoRequest}
        onGoHistory={onGoHistory}
        onGoSettings={onGoSettings}
        onLogout={onLogout}
      />

      <main className="resident-main">
        <section className="resident-card resident-dashboard__card">
          <h2>Welcome, {resident.first_name}!</h2>
          <p>Track your documents below or create a new request anytime.</p>

          <div className="resident-dashboard__stats">
            <article>
              <p>Pending</p>
              <strong>{summary.counts.pending}</strong>
            </article>
            <article>
              <p>Completed</p>
              <strong>{summary.counts.done}</strong>
            </article>
            <article>
              <p>Rejected</p>
              <strong>{summary.counts.rejected}</strong>
            </article>
          </div>
        </section>

        <section className="resident-card resident-dashboard__activity">
          <div className="resident-dashboard__activity-header">
            <div>
              <p>Updates</p>
              <h2>Latest activity</h2>
            </div>
            <button type="button" onClick={loadSummary} disabled={loading}>
              {loading ? 'Refreshing...' : 'Refresh'}
            </button>
          </div>

          {error && <p className="resident-dashboard__error">{error}</p>}

          {!error && summary.activities.length === 0 && !loading ? (
            <p className="resident-dashboard__placeholder">No updates yet. Submit a request to get started.</p>
          ) : (
            <div className="resident-dashboard__activity-container">
              <ul className="resident-dashboard__activity-list">
                {summary.activities.map((activity) => (
                <li key={`${activity.id}-${activity.updated_at}`}>
                  <div>
                    <strong>{requestLabels[activity.request_type]}</strong>
                    <p
                      className={
                        activity.status === 'done'
                          ? 'resident-dashboard__activity-message--done'
                          : activity.status === 'rejected'
                            ? 'resident-dashboard__activity-message--rejected'
                            : activity.status === 'claimed'
                              ? 'resident-dashboard__activity-message--claimed'
                              : activity.status === 'no_arrival'
                                ? 'resident-dashboard__activity-message--no_arrival'
                                : ''
                      }
                    >
                      {activity.message}
                    </p>
                  </div>
                  {activity.updated_at && (
                    <span>{new Date(activity.updated_at).toLocaleString('en-PH')}</span>
                  )}
                </li>
              ))}
              </ul>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}


