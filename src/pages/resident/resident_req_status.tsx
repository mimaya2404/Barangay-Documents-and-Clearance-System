import type { RequestRecord, RequestStatus } from '../../types/requests'
import './resident_req_status.css'

interface ResidentReqStatusProps {
  requests: RequestRecord[]
  loading: boolean
  error: string | null
  onRetry: () => void
}

const statusCopy: Record<
  RequestStatus,
  {
    label: string
    mood: string
    highlight: string | null
  }
> = {
  pending: {
    label: 'Pending',
    mood: 'Resident request received. Please wait while staff reviews it.',
    highlight: null as string | null,
  },
  done: {
    label: 'Done',
    mood: 'Available to claim at the barangay office.',
    highlight: 'available to claim',
  },
  rejected: {
    label: 'Rejected',
    mood: 'Please review requirements and submit a new request.',
    highlight: 'request again',
  },
  claimed: {
    label: 'Claimed',
    mood: 'Your document has been claimed successfully.',
    highlight: null as string | null,
  },
  no_arrival: {
    label: 'No Arrival',
    mood: 'This request was marked as no arrival. Please contact the barangay office if you need assistance.',
    highlight: 'contact office',
  },
}

const dateFormatter = new Intl.DateTimeFormat('en-PH', {
  dateStyle: 'medium',
  timeStyle: 'short',
})

export default function ResidentReqStatus({ requests, loading, error, onRetry }: ResidentReqStatusProps) {
  // Only show pending and done statuses on the request page
  const filteredRequests = requests.filter((req) => ['pending', 'done'].includes(req.status))

  if (loading) {
    return <div className="resident-status__placeholder">Loading recent requests...</div>
  }

  if (error) {
    return (
      <div className="resident-status__placeholder resident-status__placeholder--error">
        <p>{error}</p>
        <button type="button" onClick={onRetry}>
          Try again
        </button>
      </div>
    )
  }

  if (filteredRequests.length === 0) {
    return (
      <div className="resident-status__placeholder">
        <p>No active requests. Submit your first document request above.</p>
      </div>
    )
  }

  return (
    <div className="resident-status__list">
      {filteredRequests.map((request) => {
        const copy = statusCopy[request.status] || {
          label: request.status,
          mood: 'Status update available.',
          highlight: null,
        }
        const title = request.document?.name || 'Document Request'
        return (
          <article key={request.id} className="resident-status-card">
            <header>
              <div>
                <p className="resident-status-card__label">Request type</p>
                <h3>{title}</h3>
              </div>
              <span className={`status-pill status-pill--${request.status}`}>{copy.label}</span>
            </header>

            <dl>
              <div>
                <dt>Resident name</dt>
                <dd>{request.requester_name}</dd>
              </div>
              {request.quantity && (
                <div>
                  <dt>Quantity</dt>
                  <dd>{request.quantity}</dd>
                </div>
              )}
              <div>
                <dt>Filed on</dt>
                <dd>{dateFormatter.format(new Date(request.created_at))}</dd>
              </div>
            </dl>

            <footer>
              <div>
                <p>{copy.mood}</p>
                {copy.highlight && <span className="resident-status-card__highlight">{copy.highlight}</span>}
              </div>
              {request.document?.price !== undefined && (
                <div className="resident-status-card__price">
                  Prepare {((Number(request.document.price) || 0) * (request.quantity || 1)).toFixed(2)} Pesos
                </div>
              )}
            </footer>
          </article>
        )
      })}
    </div>
  )
}


