import { useEffect, useMemo, useState } from 'react'
import Header from '../../components/header'
import type { StaffUser } from '../../App'
import type { RequestRecord, RequestStatus } from '../../types/requests'
import './staff_base.css'
import './staff_todo.css'

const API_BASE_URL = 'http://localhost:8000'

interface StaffTodoProps {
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

export default function StaffTodo({
  staff,
  onGoDashboard,
  onGoDocuments,
  onGoTodo,
  onGoToClaim,
  onGoHistory,
  onGoSettings,
  onGoDocumentsCreate,
  onLogout,
}: StaffTodoProps) {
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

  const fetchMine = async () => {
    setError(null)
    setLoading(true)
    try {
      const response = await fetch(
        `${API_BASE_URL}/api/requests?mode=mine&staff_name=${encodeURIComponent(staffFullName)}`,
        {
          headers: { Accept: 'application/json' },
        }
      )

      if (!response.ok) {
        throw new Error('Unable to load your to-do items.')
      }

      const data = (await response.json()) as RequestRecord[]
      setRequests(data)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your to-do items.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchMine()
  }, [])

  const updateStatus = async (requestId: number, status: RequestStatus) => {
    const confirmationText =
      status === 'done'
        ? 'Mark this request as done? This action cannot be undone.'
        : status === 'rejected'
          ? 'Decline this request? The resident will be notified and can request again.'
          : 'Remove from your list and return to queue?'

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
          staff_name: status === 'pending' ? null : staffFullName,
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
        activePage="todo"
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
        <section className="staff-card">
          <h2>My To-Do Requests</h2>
          <p>Requests you acquired. Complete them or return to the queue.</p>

          {loading ? (
            <div className="staff-request__placeholder">Loading...</div>
          ) : error ? (
            <div className="staff-request__placeholder staff-request__placeholder--error">
              <p>{error}</p>
              <button type="button" onClick={fetchMine}>
                Try again
              </button>
            </div>
          ) : requests.length === 0 ? (
            <div className="staff-request__placeholder">
              <p>No items in your to-do list.</p>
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
                      <div style={{ marginTop: 6 }}>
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
                      </div>
                      </td>
                      <td>{request.quantity}</td>
                      <td>
                        <span className={`staff-request__status status-pill--${request.status}`}>
                          {request.status === 'pending' ? 'In progress' : request.status}
                        </span>
                      </td>
                      <td>
                        <div className="staff-request__actions">
                          <button
                            type="button"
                            disabled={updatingId === request.id}
                            onClick={() => updateStatus(request.id, 'done')}
                          >
                            Mark as Done
                          </button>
                          <button
                            type="button"
                            className="danger"
                            disabled={updatingId === request.id}
                            onClick={() => updateStatus(request.id, 'rejected')}
                          >
                            Decline
                          </button>
                          <button
                            type="button"
                            className="danger"
                            disabled={updatingId === request.id}
                            onClick={() => updateStatus(request.id, 'pending')}
                          >
                            Remove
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


