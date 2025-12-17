import { useEffect, useMemo, useState } from 'react'
import Header from '../../components/header'
import type { StaffUser } from '../../App'
import type { RequestRecord, RequestStatus } from '../../types/requests'
import './staff_base.css'
import './staff_request.css'

const API_BASE_URL = 'http://localhost:8000'

interface StaffRequestProps {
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

const statusLabels: Record<RequestStatus, string> = {
  pending: 'Pending',
  done: 'Done',
  rejected: 'Rejected',
}

export default function StaffRequest({
  staff,
  onGoDashboard,
  onGoDocuments,
  onGoTodo,
  onGoToClaim,
  onGoHistory,
  onGoDocumentsCreate,
  onGoSettings,
  onLogout,
}: StaffRequestProps) {
  const [requests, setRequests] = useState<RequestRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [updatingId, setUpdatingId] = useState<number | null>(null)
  const [purposeModal, setPurposeModal] = useState<{ open: boolean; text: string }>({ open: false, text: '' })
  const copyPurpose = async () => {
    try {
      await navigator.clipboard.writeText(purposeModal.text || '')
      window.alert('Purpose copied to clipboard.')
    } catch (err) {
      window.alert('Unable to copy. Please copy manually.')
    }
  }
  const staffFullName = useMemo(
    () => [staff.first_name, staff.last_name].filter(Boolean).join(' '),
    [staff.first_name, staff.last_name],
  )

  const fetchRequests = async () => {
    setError(null)
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/requests?mode=available`, {
        headers: { Accept: 'application/json' },
      })

      if (!response.ok) {
        throw new Error('Unable to load resident requests.')
      }

      const data = (await response.json()) as RequestRecord[]
      setRequests(data.filter((item) => item.status === 'pending'))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load resident requests.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRequests()
  }, [])

  const handleAcquire = async (requestId: number) => {
    const confirmed = window.confirm('Acquire this request? It will be assigned to you.')
    if (!confirmed) return

    setUpdatingId(requestId)
    try {
      const response = await fetch(`${API_BASE_URL}/api/requests/${requestId}/claim`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ staff_name: staffFullName }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        if (data?.message) {
          throw new Error(data.message)
        }
        throw new Error('Unable to update request status.')
      }

      await response.json()
      setRequests((prev) => prev.filter((item) => item.id !== requestId))
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Unable to acquire request.')
    } finally {
      setUpdatingId(null)
    }
  }

  const pendingCount = requests.length

  return (
    <div className="staff-page">
      <Header
        variant="staff"
        activePage="documents"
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
        <section className="staff-card staff-request-card">
          <div className="staff-request-card__header">
            <div>
              <p>Resident queue</p>
              <h2>Incoming requests</h2>
              <span>{pendingCount} pending</span>
            </div>
            <div className="staff-request-card__actions">
              <div className="staff-request-card__user">
                <small>Signed in as</small>
                <strong>
                  {staff.first_name} {staff.last_name}
                </strong>
              </div>
              <button type="button" onClick={fetchRequests}>
                Refresh list
              </button>
            </div>
          </div>

          {loading ? (
            <div className="staff-request__placeholder">Loading resident requests...</div>
          ) : error ? (
            <div className="staff-request__placeholder staff-request__placeholder--error">
              <p>{error}</p>
              <button type="button" onClick={fetchRequests}>
                Try again
              </button>
            </div>
          ) : requests.length === 0 ? (
            <div className="staff-request__placeholder">
              <p>No requests yet. Residents will appear here once they submit a form.</p>
            </div>
          ) : (
            <div className="staff-request__table-wrapper">
              <table>
                <thead>
                  <tr>
                    <th>Type</th>
                    <th>Resident</th>
                    <th>Details</th>
                    <th>Status</th>
                    <th>Action</th>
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
                      <td>
                        <p>Quantity: {request.quantity}</p>
                        <button
                          type="button"
                          className="ghost purpose-button"
                          onClick={() =>
                            setPurposeModal({
                              open: true,
                              text: request.purpose?.trim() || 'No purpose provided.',
                            })
                          }
                        >
                          View Purpose
                        </button>
                      </td>
                      <td>
                        <span className={`staff-request__status status-pill--${request.status}`}>
                          {statusLabels[request.status]}
                        </span>
                      </td>
                      <td>
                        <div className="staff-request__actions">
                          <button
                            type="button"
                            disabled={updatingId === request.id}
                            onClick={() => handleAcquire(request.id)}
                          >
                            Acquire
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
      {purposeModal.open && (
        <div className="modal-overlay">
          <div className="modal">
            <h3>Purpose</h3>
            <p className="modal-purpose-text">{purposeModal.text}</p>
            <div className="modal-actions">
              <button type="button" className="ghost" onClick={copyPurpose}>
                Copy
              </button>
              <button type="button" onClick={() => setPurposeModal({ open: false, text: '' })}>
                Close
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  )
}


