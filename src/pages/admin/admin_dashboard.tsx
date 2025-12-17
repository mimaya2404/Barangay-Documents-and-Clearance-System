import { useEffect, useState } from 'react'
import type { AdminUser } from '../../App'
import AdminLayout from './admin_layout'
import './admin_dashboard.css'

const API_BASE_URL = 'http://localhost:8000'
const requestLabels: Record<'concern' | 'barangay_clearance' | 'indigency', string> = {
  concern: 'Concern',
  barangay_clearance: 'Barangay Clearance',
  indigency: 'Certificate of Indigency',
}

type RequestActivity = {
  type: 'request'
  id: number
  request_type: keyof typeof requestLabels
  status: 'pending' | 'done' | 'rejected' | 'claimed' | 'no_arrival'
  staff_name: string | null
  requester_name: string
  document_name: string | null
  updated_at: string | null
}

type ResidentSignupActivity = {
  type: 'resident_signup'
  id: number
  requester_name: string
  updated_at: string | null
}

interface AdminSummary {
  staff_count: number
  resident_count: number
  pending_requests: number
}

type AdminActivity = RequestActivity | ResidentSignupActivity

interface AdminDashboardProps {
  admin: AdminUser
  onGoDashboard: () => void
  onGoSettings: () => void
  onGoAccManagement: () => void
  onGoStaffRegistration: () => void
  onGoDocumentsCreate: () => void
  onGoHistory: () => void
  onLogout: () => void
}

export default function AdminDashboard({
  admin,
  onGoDashboard,
  onGoSettings,
  onGoAccManagement,
  onGoStaffRegistration,
  onGoDocumentsCreate,
  onGoHistory,
  onLogout,
}: AdminDashboardProps) {
  const [summary, setSummary] = useState<AdminSummary>({
    staff_count: 0,
    resident_count: 0,
    pending_requests: 0,
  })
  const [activities, setActivities] = useState<AdminActivity[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)

  const loadDashboard = async () => {
    setError(null)
    setLoading(true)
    try {
      const [summaryResponse, activityResponse] = await Promise.all([
        fetch(`${API_BASE_URL}/api/admin/summary`, {
          headers: { Accept: 'application/json' },
        }),
        fetch(`${API_BASE_URL}/api/admin/activities`, {
          headers: { Accept: 'application/json' },
        }),
      ])

      if (!summaryResponse.ok) {
        throw new Error('Unable to load summary information.')
      }
      if (!activityResponse.ok) {
        throw new Error('Unable to load latest activity.')
      }

      const [summaryData, activityData] = (await Promise.all([
        summaryResponse.json(),
        activityResponse.json(),
      ])) as [AdminSummary, AdminActivity[]]

      setSummary(summaryData)
      setActivities(activityData)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load dashboard data.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    void loadDashboard()
  }, [])

  return (
    <AdminLayout
      activeSection="dashboard"
      pageTitle="Admin Dashboard"
      pageSubtitle="Monitor requests and system activity"
      onGoDashboard={onGoDashboard}
      onGoSettings={onGoSettings}
      onGoAccManagement={onGoAccManagement}
      onGoStaffRegistration={onGoStaffRegistration}
      onGoDocumentsCreate={onGoDocumentsCreate}
      onGoHistory={onGoHistory}
      onLogout={onLogout}
      adminEmail={admin.email}
    >
      <div className="admin-cards">
        <article className="admin-card">
          <h3>Pending Requests</h3>
          <strong>{summary.pending_requests}</strong>
          <p>Awaiting staff review</p>
        </article>
        <article className="admin-card">
          <h3>Total Staff</h3>
          <strong>{summary.staff_count}</strong>
          <p>Accounts in the system</p>
        </article>
        <article className="admin-card">
          <h3>Total Residents</h3>
          <strong>{summary.resident_count}</strong>
          <p>Registered in the portal</p>
        </article>
      </div>

      <section className="admin-panel">
        <div className="admin-panel__header">
          <div>
            <h2>Latest Activity</h2>
            <p>Snapshot of the most recent staff actions.</p>
          </div>
          <button type="button" onClick={loadDashboard} disabled={loading}>
            {loading ? 'Refreshing...' : 'Refresh'}
          </button>
        </div>

        {error && <p className="admin-panel__error">{error}</p>}

        {activities.length === 0 && !loading ? (
          <p className="admin-panel__placeholder">No recent activity to display.</p>
        ) : (
          <div className="admin-activity-container">
            <ul className="admin-activity">
              {activities.map((activity) => {
                const time = activity.updated_at ? new Date(activity.updated_at).toLocaleString('en-PH') : ''

                if (activity.type === 'resident_signup') {
                  return (
                    <li
                      key={`signup-${activity.id}-${activity.updated_at}`}
                      className="admin-activity__item admin-activity__item--signup"
                    >
                      <strong>
                        Resident <span className="admin-activity__resident-name">{activity.requester_name}</span> just created an account
                      </strong>
                      {time && <span className="admin-activity__time">{time}</span>}
                    </li>
                  )
                }

                const actor = activity.staff_name?.trim() || 'A staff member'
                const action =
                  activity.status === 'done'
                    ? 'completed'
                    : activity.status === 'rejected'
                      ? 'rejected'
                      : activity.status === 'claimed'
                        ? 'marked as claimed'
                        : activity.status === 'no_arrival'
                          ? 'marked as no arrival'
                          : 'updated'
                const documentName = activity.document_name || requestLabels[activity.request_type] || 'request'

                return (
                  <li
                    key={`${activity.id}-${activity.updated_at}`}
                    className={`admin-activity__item admin-activity__item--${activity.status}`}
                  >
                    <strong>
                      <span className="admin-activity__staff-name">{actor}</span> {action}{' '}
                      <span className="admin-activity__resident-name">{activity.requester_name}</span>&apos;s {documentName}
                    </strong>
                    {time && <span className="admin-activity__time">{time}</span>}
                  </li>
                )
              })}
            </ul>
          </div>
        )}
      </section>
    </AdminLayout>
  )
}


