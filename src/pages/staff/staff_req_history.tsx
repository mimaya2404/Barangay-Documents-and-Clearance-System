import { useEffect, useMemo, useState } from 'react'
import Header from '../../components/header'
import type { StaffUser } from '../../App'
import type { RequestRecord, RequestStatus } from '../../types/requests'
import { generateHistoryPDF } from '../../utils/pdfGenerator'
import './staff_base.css'
import './staff_req_history.css'

const API_BASE_URL = 'http://localhost:8000'

type FilterOption = 'all' | Extract<RequestStatus, 'claimed' | 'rejected' | 'no_arrival'>

interface StaffRequestHistoryProps {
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
  claimed: 'Claimed',
  no_arrival: 'No Arrival',
}

export default function StaffRequestHistory({
  staff,
  onGoDashboard,
  onGoDocuments,
  onGoTodo,
  onGoToClaim,
  onGoHistory,
  onGoDocumentsCreate,
  onGoSettings,
  onLogout,
}: StaffRequestHistoryProps) {
  const [requests, setRequests] = useState<RequestRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<FilterOption>('all')
  const [certificateFilter, setCertificateFilter] = useState<string>('all')
  const [residentFilter, setResidentFilter] = useState<string>('all')
  const [dateFilterMode, setDateFilterMode] = useState<'single' | 'range'>('single')
  const [dateFilter, setDateFilter] = useState<string>('')
  const [dateFilterTo, setDateFilterTo] = useState<string>('')
  const [documents, setDocuments] = useState<Array<{ id: number; name: string }>>([])
  
  // Extract unique resident names from requests
  const residentNames = useMemo(() => {
    const unique = new Set<string>()
    requests.forEach((req) => {
      if (req.requester_name?.trim()) {
        unique.add(req.requester_name.trim())
      }
    })
    return Array.from(unique).sort()
  }, [requests])

  const fetchRequests = async () => {
    setError(null)
    setLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/requests`, {
        headers: { Accept: 'application/json' },
      })

      if (!response.ok) {
        throw new Error('Unable to load request history.')
      }

      const data = (await response.json()) as RequestRecord[]
      const staffFullName = [staff.first_name, staff.last_name].filter(Boolean).join(' ').trim().toLowerCase()
      const processedByStaff = data
        .filter((item) => ['claimed', 'rejected', 'no_arrival'].includes(item.status))
        .filter((item) => {
          const itemStaffName = item.staff_name?.trim().toLowerCase() || ''
          return itemStaffName === staffFullName
        })
      setRequests(processedByStaff)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load request history.')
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
  }, [])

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

    // Resident filter
    if (residentFilter !== 'all') {
      result = result.filter((item) => item.requester_name?.trim() === residentFilter)
    }

    // Date filter
    if (dateFilterMode === 'single' && dateFilter) {
      const filterDate = new Date(dateFilter)
      filterDate.setHours(0, 0, 0, 0)
      const nextDay = new Date(filterDate)
      nextDay.setDate(nextDay.getDate() + 1)

      result = result.filter((item) => {
        const itemDate = new Date(item.created_at)
        itemDate.setHours(0, 0, 0, 0)
        return itemDate >= filterDate && itemDate < nextDay
      })
    } else if (dateFilterMode === 'range' && dateFilter && dateFilterTo) {
      const filterDateFrom = new Date(dateFilter)
      filterDateFrom.setHours(0, 0, 0, 0)
      const filterDateTo = new Date(dateFilterTo)
      filterDateTo.setHours(23, 59, 59, 999)

      result = result.filter((item) => {
        const itemDate = new Date(item.created_at)
        return itemDate >= filterDateFrom && itemDate <= filterDateTo
      })
    }

    return result
  }, [requests, filter, certificateFilter, residentFilter, dateFilterMode, dateFilter, dateFilterTo])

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

  const lastWeekStats = useMemo(() => {
    const cutoff = Date.now() - 7 * 24 * 60 * 60 * 1000
    const recent = requests.filter((item) => new Date(item.updated_at).getTime() >= cutoff)
    return {
      claimed: recent.filter((item) => item.status === 'claimed').length,
      rejected: recent.filter((item) => item.status === 'rejected').length,
      no_arrival: recent.filter((item) => item.status === 'no_arrival').length,
    }
  }, [requests])

  const handleDownloadPDF = () => {
    const filters: { label: string; value: string }[] = []
    
    if (filter !== 'all') {
      filters.push({ label: 'Status', value: statusLabels[filter] })
    }
    if (certificateFilter !== 'all') {
      const certName = documents.find((d) => d.id.toString() === certificateFilter)?.name || 'Unknown'
      filters.push({ label: 'Certificate', value: certName })
    }
    if (residentFilter !== 'all') {
      filters.push({ label: 'Resident', value: residentFilter })
    }
    if (dateFilterMode === 'single' && dateFilter) {
      filters.push({ label: 'Date', value: new Date(dateFilter).toLocaleDateString('en-PH') })
    } else if (dateFilterMode === 'range' && dateFilter && dateFilterTo) {
      filters.push({ 
        label: 'Date Range', 
        value: `${new Date(dateFilter).toLocaleDateString('en-PH')} - ${new Date(dateFilterTo).toLocaleDateString('en-PH')}` 
      })
    }

    const summary = [
      { label: 'Total Results', value: filteredRequests.length.toString() },
      { label: 'Total Quantity', value: totalQuantity.toString() },
      { label: 'Total Claimed Amount', value: `${totalClaimedAmount.toFixed(2)} Pesos` },
    ]

    const headers = ['Type', 'Resident', 'Status', 'Staff', 'Quantity', 'Price', 'Amount', 'Processed']
    
    const rows = filteredRequests.map((request) => [
      request.document?.name || 'Document Request',
      request.requester_name || '—',
      statusLabels[request.status],
      request.staff_name || '—',
      request.quantity?.toString() || '0',
      `${(Number(request.document?.price) || 0).toFixed(2)} Pesos`,
      `${((Number(request.document?.price) || 0) * (request.quantity || 0)).toFixed(2)} Pesos`,
      new Date(request.updated_at).toLocaleString('en-PH'),
    ])

    generateHistoryPDF({
      title: 'Staff Request History',
      subtitle: `Processed requests by ${staff.first_name} ${staff.last_name}`,
      summary,
      headers,
      rows,
      filters: filters.length > 0 ? filters : undefined,
    })
  }

  return (
    <div className="staff-page">
      <Header
        variant="staff"
        activePage="history"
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
        <section className="staff-card staff-history-card">
          <div className="staff-history-card__header">
            <div>
              <p>Archive</p>
              <h2>Processed requests</h2>
              <span>
                Last 7 days: {lastWeekStats.claimed} claimed · {lastWeekStats.rejected} rejected · {lastWeekStats.no_arrival} no arrival
              </span>
            </div>
            <div className="staff-history-card__meta">
              <div className="staff-request-card__user">
                <small>Signed in as</small>
                <strong>
                  {staff.first_name} {staff.last_name}
                </strong>
              </div>
              <div className="staff-history-card__header-actions">
                <button 
                  type="button" 
                  onClick={handleDownloadPDF}
                  className="staff-history-card__download-btn"
                  disabled={loading || filteredRequests.length === 0}
                >
                  📥 Download as PDF
                </button>
                <button type="button" onClick={fetchRequests}>
                  Refresh list
                </button>
              </div>
            </div>
          </div>

          <div className="staff-history-card__search-filters">
            <div className="staff-history-card__filter-row">
              <select
                value={certificateFilter}
                onChange={(e) => setCertificateFilter(e.target.value)}
                className="staff-history-card__filter-select"
              >
                <option value="all">All Certificates</option>
                {documents.map((doc) => (
                  <option key={doc.id} value={doc.id.toString()}>
                    {doc.name}
                  </option>
                ))}
              </select>
              <select
                value={residentFilter}
                onChange={(e) => setResidentFilter(e.target.value)}
                className="staff-history-card__filter-select"
              >
                <option value="all">All Residents</option>
                {residentNames.map((residentName) => (
                  <option key={residentName} value={residentName}>
                    {residentName}
                  </option>
                ))}
              </select>
              <div className="staff-history-card__date-filter">
                <select
                  value={dateFilterMode}
                  onChange={(e) => {
                    setDateFilterMode(e.target.value as 'single' | 'range')
                    if (e.target.value === 'single') {
                      setDateFilterTo('')
                    }
                  }}
                  className="staff-history-card__date-mode-select"
                >
                  <option value="single">Single Date</option>
                  <option value="range">Date Range</option>
                </select>
                <input
                  type="date"
                  value={dateFilter}
                  onChange={(e) => setDateFilter(e.target.value)}
                  className="staff-history-card__filter-date"
                  placeholder="From date"
                />
                {dateFilterMode === 'range' && (
                  <input
                    type="date"
                    value={dateFilterTo}
                    onChange={(e) => setDateFilterTo(e.target.value)}
                    className="staff-history-card__filter-date"
                    placeholder="To date"
                    min={dateFilter}
                  />
                )}
              </div>
              <div className="staff-history-card__status-filters">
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
            <div className="staff-request__placeholder">Loading processed requests...</div>
          ) : error ? (
            <div className="staff-request__placeholder staff-request__placeholder--error">
              <p>{error}</p>
              <button type="button" onClick={fetchRequests}>
                Try again
              </button>
            </div>
          ) : filteredRequests.length === 0 ? (
            <div className="staff-request__placeholder">
              <p>No requests in this category yet.</p>
            </div>
          ) : (
            <>
              <div className="staff-history__summary">
                <div className="staff-history__summary-item">
                  <span className="staff-history__summary-label">Total Results:</span>
                  <strong className="staff-history__summary-value">{filteredRequests.length}</strong>
                </div>
                <div className="staff-history__summary-item">
                  <span className="staff-history__summary-label">Total Quantity:</span>
                  <strong className="staff-history__summary-value">{totalQuantity}</strong>
                </div>
                <div className="staff-history__summary-item">
                  <span className="staff-history__summary-label">Total Claimed Amount:</span>
                  <strong className="staff-history__summary-value">{totalClaimedAmount.toFixed(2)} Pesos</strong>
                </div>
              </div>
              <div className="staff-request__table-wrapper">
                <table>
                  <thead>
                    <tr>
                      <th>Type</th>
                      <th>Resident</th>
                      <th>Status</th>
                      <th>Staff</th>
                      <th>Quantity</th>
                      <th>Price</th>
                      <th>Amount</th>
                      <th>Processed</th>
                    </tr>
                  </thead>
                <tbody>
                  {filteredRequests.map((request) => (
                    <tr key={request.id}>
                      <td>
                        <strong>{request.document?.name || 'Document Request'}</strong>
                        <p className="staff-request__timestamp">
                          Filed {new Date(request.created_at).toLocaleString('en-PH')}
                        </p>
                      </td>
                      <td>
                        <p>{request.requester_name}</p>
                        {request.resident && (
                          <small>Acct: {`${request.resident.first_name} ${request.resident.last_name}`}</small>
                        )}
                      </td>
                      <td>
                        <span className={`staff-request__status status-pill--${request.status}`}>
                          {statusLabels[request.status]}
                        </span>
                      </td>
                      <td>
                        <p className="staff-history__processed">
                          {request.staff_name ?? '—'}
                        </p>
                      </td>
                      <td>
                        <p>{request.quantity}</p>
                      </td>
                      <td>
                        <p>{(Number(request.document?.price) || 0).toFixed(2)} Pesos</p>
                      </td>
                      <td>
                        <p>{((Number(request.document?.price) || 0) * (request.quantity || 0)).toFixed(2)} Pesos</p>
                      </td>
                      <td>
                        <p className="staff-history__processed">
                          {new Date(request.updated_at).toLocaleString('en-PH')}
                        </p>
                      </td>
                    </tr>
                  ))}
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


