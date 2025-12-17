import { useEffect, useMemo, useState } from 'react'
import Header from '../../components/header'
import type { ResidentUser } from '../../App'
import type { RequestRecord, RequestStatus } from '../../types/requests'
import { generateHistoryPDF } from '../../utils/pdfGenerator'
import './resident_history.css'

const API_BASE_URL = 'http://localhost:8000'

type FilterOption = 'all' | Extract<RequestStatus, 'claimed' | 'rejected' | 'no_arrival'>

interface ResidentHistoryProps {
  resident: ResidentUser
  onGoDashboard: () => void
  onGoRequest: () => void
  onGoHistory: () => void
  onGoSettings: () => void
  onLogout: () => void
}

const statusLabels: Record<RequestStatus, string> = {
  pending: 'Pending',
  done: 'Done',
  rejected: 'Rejected',
  claimed: 'Claimed',
  no_arrival: 'No Arrival',
}

export default function ResidentHistory({
  resident,
  onGoDashboard,
  onGoRequest,
  onGoHistory,
  onGoSettings,
  onLogout,
}: ResidentHistoryProps) {
  const [requests, setRequests] = useState<RequestRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<FilterOption>('all')
  const [certificateFilter, setCertificateFilter] = useState<string>('all')
  const [staffFilter, setStaffFilter] = useState<string>('all')
  const [dateFilter, setDateFilter] = useState<string>('')
  const [documents, setDocuments] = useState<Array<{ id: number; name: string }>>([])
  
  // Extract unique staff names from requests
  const staffNames = useMemo(() => {
    const unique = new Set<string>()
    requests.forEach((req) => {
      if (req.staff_name?.trim()) {
        unique.add(req.staff_name.trim())
      }
    })
    return Array.from(unique).sort()
  }, [requests])

  const fetchRequests = async () => {
    setError(null)
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/residents/${resident.id}/requests`, {
        headers: { Accept: 'application/json' },
      })

      if (!response.ok) {
        throw new Error('Unable to load your request history.')
      }

      const data = (await response.json()) as RequestRecord[]
      // Only show claimed, rejected, no_arrival (final statuses)
      setRequests(data.filter((item) => ['claimed', 'rejected', 'no_arrival'].includes(item.status)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load your request history.')
    } finally {
      setLoading(false)
    }
  }

  useEffect(() => {
    fetchRequests()
    // Fetch documents for certificate filter
    fetch(`${API_BASE_URL}/api/documents`, {
      headers: { Accept: 'application/json' },
    })
      .then((res) => res.json())
      .then((data) => {
        setDocuments(data.map((doc: { id: number; name: string }) => ({ id: doc.id, name: doc.name })))
      })
      .catch(() => {})
  }, [resident.id])

  const filteredRequests = useMemo(() => {
    let result = requests

    // Status filter
    if (filter !== 'all') {
      result = result.filter((item) => item.status === filter)
    }

    // Certificate filter
    if (certificateFilter !== 'all') {
      const certId = parseInt(certificateFilter, 10)
      result = result.filter((item) => item.document?.id === certId)
    }

    // Staff filter
    if (staffFilter !== 'all') {
      result = result.filter((item) => item.staff_name?.trim() === staffFilter)
    }

    // Date filter
    if (dateFilter) {
      const filterDate = new Date(dateFilter)
      filterDate.setHours(0, 0, 0, 0)
      const nextDay = new Date(filterDate)
      nextDay.setDate(nextDay.getDate() + 1)

      result = result.filter((item) => {
        const itemDate = new Date(item.created_at)
        itemDate.setHours(0, 0, 0, 0)
        return itemDate >= filterDate && itemDate < nextDay
      })
    }

    return result
  }, [requests, filter, certificateFilter, staffFilter, dateFilter])

  const totalQuantity = useMemo(() => {
    return filteredRequests.reduce((sum, request) => sum + (request.quantity || 0), 0)
  }, [filteredRequests])

  const totalClaimedAmount = useMemo(() => {
    return filteredRequests
      .filter((request) => request.status === 'claimed')
      .reduce((sum, request) => {
        const price = Number(request.document?.price) || 0
        const quantity = request.quantity || 0
        return sum + price * quantity
      }, 0)
  }, [filteredRequests])

  const dateFormatter = new Intl.DateTimeFormat('en-PH', {
    dateStyle: 'medium',
    timeStyle: 'short',
  })

  const handleDownloadPDF = () => {
    const filters: { label: string; value: string }[] = []
    
    if (filter !== 'all') {
      filters.push({ label: 'Status', value: statusLabels[filter] })
    }
    if (certificateFilter !== 'all') {
      const certName = documents.find((d) => d.id.toString() === certificateFilter)?.name || 'Unknown'
      filters.push({ label: 'Certificate', value: certName })
    }
    if (staffFilter !== 'all') {
      filters.push({ label: 'Staff', value: staffFilter })
    }
    if (dateFilter) {
      filters.push({ label: 'Date', value: new Date(dateFilter).toLocaleDateString('en-PH') })
    }

    const summary = [
      { label: 'Total Results', value: filteredRequests.length.toString() },
      { label: 'Total Quantity', value: totalQuantity.toString() },
      { label: 'Total Claimed Amount', value: `${totalClaimedAmount.toFixed(2)} Pesos` },
    ]

    const headers = ['Document', 'Quantity', 'Status', 'Price', 'Amount', 'Staff', 'Filed', 'Processed']
    
    const rows = filteredRequests.map((request) => [
      request.document?.name || 'Document Request',
      request.quantity?.toString() || '0',
      statusLabels[request.status],
      `${(Number(request.document?.price) || 0).toFixed(2)} Pesos`,
      `${((Number(request.document?.price) || 0) * (request.quantity || 0)).toFixed(2)} Pesos`,
      request.staff_name || '—',
      dateFormatter.format(new Date(request.created_at)),
      request.updated_at ? dateFormatter.format(new Date(request.updated_at)) : '—',
    ])

    generateHistoryPDF({
      title: 'Resident Request History',
      subtitle: `History for ${resident.first_name} ${resident.last_name}`,
      summary,
      headers,
      rows,
      filters: filters.length > 0 ? filters : undefined,
    })
  }

  return (
    <div className="resident-page">
      <Header
        variant="resident"
        activePage="history"
        onGoDashboard={onGoDashboard}
        onGoRequest={onGoRequest}
        onGoHistory={onGoHistory}
        onGoSettings={onGoSettings}
        onLogout={onLogout}
      />

      <main className="resident-main">
        <section className="resident-card resident-history-card">
          <div className="resident-history-card__header">
            <div>
              <p>Archive</p>
              <h2>Request History</h2>
              <span>View your completed, claimed, and declined requests</span>
            </div>
            <div className="resident-history-card__header-actions">
              <button 
                type="button" 
                onClick={handleDownloadPDF}
                className="resident-history-card__download-btn"
                disabled={loading || filteredRequests.length === 0}
              >
                📥 Download as PDF
              </button>
              <button type="button" onClick={fetchRequests}>
                Refresh list
              </button>
            </div>
          </div>

          <div className="resident-history-card__search-filters">
            <div className="resident-history-card__filter-row">
              <select
                value={certificateFilter}
                onChange={(e) => setCertificateFilter(e.target.value)}
                className="resident-history-card__filter-select"
              >
                <option value="all">All Certificates</option>
                {documents.map((doc) => (
                  <option key={doc.id} value={doc.id.toString()}>
                    {doc.name}
                  </option>
                ))}
              </select>
              <select
                value={staffFilter}
                onChange={(e) => setStaffFilter(e.target.value)}
                className="resident-history-card__filter-select"
              >
                <option value="all">All Staff</option>
                {staffNames.map((staffName) => (
                  <option key={staffName} value={staffName}>
                    {staffName}
                  </option>
                ))}
              </select>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="resident-history-card__filter-date"
              />
              <div className="resident-history-card__status-filters">
                {(['all', 'claimed', 'rejected', 'no_arrival'] as FilterOption[]).map((option) => (
                  <button
                    key={option}
                    type="button"
                    className={filter === option ? 'active' : ''}
                    onClick={() => setFilter(option)}
                  >
                    {option === 'all' ? 'All Status' : statusLabels[option]}
                  </button>
                ))}
              </div>
            </div>
          </div>

          {loading ? (
            <div className="resident-history__placeholder">Loading request history...</div>
          ) : error ? (
            <div className="resident-history__placeholder resident-history__placeholder--error">
              <p>{error}</p>
              <button type="button" onClick={fetchRequests}>
                Try again
              </button>
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="resident-history__placeholder">
              <p>No requests found in this category.</p>
            </div>
          ) : (
            <>
              <div className="resident-history__summary">
                <div className="resident-history__summary-item">
                  <span className="resident-history__summary-label">Total Results:</span>
                  <strong className="resident-history__summary-value">{filteredRequests.length}</strong>
                </div>
                <div className="resident-history__summary-item">
                  <span className="resident-history__summary-label">Total Quantity:</span>
                  <strong className="resident-history__summary-value">{totalQuantity}</strong>
                </div>
                <div className="resident-history__summary-item">
                  <span className="resident-history__summary-label">Total Claimed Amount:</span>
                  <strong className="resident-history__summary-value">{totalClaimedAmount.toFixed(2)} Pesos</strong>
                </div>
              </div>
              <div className="resident-history__table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Document</th>
                      <th>Quantity</th>
                      <th>Status</th>
                      <th>Price</th>
                      <th>Amount</th>
                      <th>Staff</th>
                      <th>Filed</th>
                      <th>Processed</th>
                    </tr>
                  </thead>
                <tbody>
                  {filteredRequests.map((request) => {
                    const title = request.document?.name || 'Document Request'
                    return (
                      <tr key={request.id}>
                        <td>
                          <strong>{title}</strong>
                        </td>
                        <td>{request.quantity}</td>
                        <td>
                          <span className={`status-pill status-pill--${request.status}`}>
                            {statusLabels[request.status]}
                          </span>
                        </td>
                        <td>
                          <p>{(Number(request.document?.price) || 0).toFixed(2)} Pesos</p>
                        </td>
                        <td>
                          <p>{((Number(request.document?.price) || 0) * (request.quantity || 0)).toFixed(2)} Pesos</p>
                        </td>
                        <td>
                          <p className="resident-history__processed">{request.staff_name ?? '—'}</p>
                        </td>
                        <td>
                          <p className="resident-history__timestamp">
                            {dateFormatter.format(new Date(request.created_at))}
                          </p>
                        </td>
                        <td>
                          <p className="resident-history__timestamp">
                            {request.updated_at ? dateFormatter.format(new Date(request.updated_at)) : '—'}
                          </p>
                        </td>
                      </tr>
                    )
                  })}
                </tbody>
              </table>
            </div>
            </>
          )}
        </section>
      </main>
    </div>
  )
}
