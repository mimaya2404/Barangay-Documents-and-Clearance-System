import { useEffect, useState, useMemo } from 'react'
import Header from '../../components/header'
import type { StaffUser } from '../../App'
import type { RequestRecord, RequestStatus } from '../../types/requests'
import './staff_base.css'
import './staff_to_claim.css'

const API_BASE_URL = 'http://localhost:8000'

interface StaffToClaimProps {
  staff: StaffUser
  onGoDashboard: () => void
  onGoDocuments: () => void
  onGoTodo: () => void
  onGoToClaim: () => void
  onGoHistory: () => void
  onGoDocumentsCreate: () => void
  onGoSettings: () => void
  onLogout: () => void
}

export default function StaffToClaim({
  staff,
  onGoDashboard,
  onGoDocuments,
  onGoTodo,
  onGoToClaim,
  onGoHistory,
  onGoDocumentsCreate,
  onGoSettings,
  onLogout,
}: StaffToClaimProps) {
  const [requests, setRequests] = useState<RequestRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const staffFullName = useMemo(
    () => [staff.first_name, staff.last_name].filter(Boolean).join(' '),
    [staff.first_name, staff.last_name],
  )

  const fetchDoneRequests = async () => {
    setError(null)
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/requests`, {
        headers: { Accept: 'application/json' },
      })

      if (!response.ok) {
        throw new Error('Unable to load done requests.')
      }

      const data = (await response.json()) as RequestRecord[]
      // Filter only done status requests
      const doneRequests = data.filter((item) => item.status === 'done')
      setRequests(doneRequests)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load done requests.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchDoneRequests()
  }, [])

  const updateStatus = async (requestId: number, status: RequestStatus) => {
    const confirmationText =
      status === 'claimed'
        ? 'Mark this request as claimed? The resident has received their document.'
        : 'Mark this request as no arrival? The resident did not claim the document.'

    const confirmed = window.confirm(confirmationText)
    if (!confirmed) return

    setUpdatingId(requestId)
    try {
      const response = await fetch(`${API_BASE_URL}/api/requests/${requestId}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          status,
          staff_name: staffFullName,
        }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        if (data?.message) {
          throw new Error(data.message)
        }
        throw new Error('Unable to update request status.')
      }

      setRequests((prev) => prev.filter((item) => item.id !== requestId))
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Unable to update request.')
    } finally {
      setUpdatingId(null)
    }
  }

  return (
    <div className="staff-page">
      <Header
        variant="staff"
        activePage="to-claim"
        onGoDashboard={onGoDashboard}
        onGoDocuments={onGoDocuments}
        onGoTodo={onGoTodo}
        onGoToClaim={onGoToClaim}
        onGoHistory={onGoHistory}
        onGoDocumentsCreate={onGoDocumentsCreate}
        onGoSettings={onGoSettings}
        onLogout={onLogout}
      />

      <main className="staff-main">
        <section className="staff-card">
          <h2>To Claim Requests</h2>
          <p>Requests marked as done. Mark them as claimed when residents receive their documents or no arrival if they didn't claim.</p>

          {loading ? (
            <div className="staff-request__placeholder">Loading...</div>
          ) : error ? (
            <div className="staff-request__placeholder staff-request__placeholder--error">
              <p>{error}</p>
              <button type="button" onClick={fetchDoneRequests}>
                Try again
              </button>
            </div>
          ) : requests.length === 0 ? (
            <div className="staff-request__placeholder">
              <p>No done requests available for claiming.</p>
            </div>
          ) : (
            <div className="staff-request__table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Document</th>
                    <th>Resident</th>
                    <th>Quantity</th>
                    <th>Status</th>
                    <th>Actions</th>
                  </tr>
                </thead>
                <tbody>
                  {requests.map((request) => (
                    <tr key={request.id}>
                      <td>
                        <strong>{request.document?.name || 'Document Request'}</strong>
                        <p className="staff-request__timestamp">
                          {new Date(request.created_at).toLocaleString('en-PH')}
                        </p>
                      </td>
                      <td>
                        <p>{request.requester_name}</p>
                        {request.resident && (
                          <small>Acct: {`${request.resident.first_name} ${request.resident.last_name}`}</small>
                        )}
                      </td>
                      <td>{request.quantity}</td>
                      <td>
                        <span className="staff-request__status status-pill--done">
                          Done
                        </span>
                      </td>
                      <td>
                        <div className="staff-to-claim__actions">
                          <button
                            type="button"
                            className="staff-to-claim__button--claimed"
                            disabled={updatingId === request.id}
                            onClick={() => updateStatus(request.id, 'claimed')}
                          >
                            Claimed
                          </button>
                          <button
                            type="button"
                            className="staff-to-claim__button--no-arrival danger"
                            disabled={updatingId === request.id}
                            onClick={() => updateStatus(request.id, 'no_arrival')}
                          >
                            No Arrival
                          </button>
                        </div>
                      </td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </div>
          )}
        </section>
      </main>
    </div>
  )
}

