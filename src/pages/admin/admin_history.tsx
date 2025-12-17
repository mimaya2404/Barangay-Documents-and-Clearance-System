import { useEffect, useMemo, useState } from 'react'
import type { AdminUser } from '../../App'
import type { RequestRecord, RequestStatus } from '../../types/requests'
import AdminLayout from './admin_layout'
import { generateHistoryPDF } from '../../utils/pdfGenerator'
import './admin_history.css'

const API_BASE_URL = 'http://localhost:8000'

type FilterOption = 'all' | Extract<RequestStatus, 'done' | 'claimed' | 'rejected' | 'no_arrival'>

interface AdminHistoryProps {
  admin: AdminUser
  onGoDashboard: () => void
  onGoSettings: () => void
  onGoAccManagement: () => void
  onGoStaffRegistration: () => void
  onGoDocumentsCreate: () => void
  onGoHistory: () => void
  onLogout: () => void
}

const statusLabels: Record<RequestStatus, string> = {
  pending: 'Pending',
  done: 'Done',
  rejected: 'Rejected',
  claimed: 'Claimed',
  no_arrival: 'No Arrival',
}

export default function AdminHistory({
  admin,
  onGoDashboard,
  onGoSettings,
  onGoAccManagement,
  onGoStaffRegistration,
  onGoDocumentsCreate,
  onGoHistory,
  onLogout,
}: AdminHistoryProps) {
  const [requests, setRequests] = useState<RequestRecord[]>([])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [filter, setFilter] = useState<FilterOption>('all')
  const [residentFilter, setResidentFilter] = useState<string>('all')
  const [staffFilter, setStaffFilter] = useState<string>('all')
  const [certificateFilter, setCertificateFilter] = useState<string>('all')
  const [dateFilterMode, setDateFilterMode] = useState<'single' | 'range'>('single')
  const [dateFilter, setDateFilter] = useState<string>('')
  const [dateFilterTo, setDateFilterTo] = useState<string>('')
  const [residents, setResidents] = useState<Array<{ id: number; first_name: string; last_name: string }>>([])
  const [staffList, setStaffList] = useState<Array<{ id: number; first_name: string; last_name: string }>>([])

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
      // Show done, claimed, rejected, no_arrival statuses
      setRequests(data.filter((item) => ['done', 'claimed', 'rejected', 'no_arrival'].includes(item.status)))
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Unable to load request history.')
    } finally {
      setLoading(false)
    }
  }

  const [documents, setDocuments] = useState<Array<{ id: number; name: string }>>([])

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

    // Fetch residents for resident filter
    fetch(`${API_BASE_URL}/api/admin/residents`, {
      headers: { Accept: 'application/json' },
    })
      .then((res) => res.json())
      .then((data) => {
        setResidents(
          data.map((resident: { id: number; first_name: string; last_name: string }) => ({
            id: resident.id,
            first_name: resident.first_name,
            last_name: resident.last_name,
          })),
        )
      })
      .catch(() => {})

    // Fetch staff for staff filter
    fetch(`${API_BASE_URL}/api/admin/staff`, {
      headers: { Accept: 'application/json' },
    })
      .then((res) => res.json())
      .then((data) => {
        setStaffList(
          data.map((staff: { id: number; first_name: string; last_name: string }) => ({
            id: staff.id,
            first_name: staff.first_name,
            last_name: staff.last_name,
          })),
        )
      })
      .catch(() => {})
  }, [])

  const filteredRequests = useMemo(() => {
    let result = requests

    // Status filter
    if (filter !== 'all') {
      result = result.filter((item) => item.status === filter)
    }

    // Resident filter
    if (residentFilter !== 'all') {
      const residentId = parseInt(residentFilter, 10)
      result = result.filter((item) => item.resident?.id === residentId)
    }

    // Staff filter
    if (staffFilter !== 'all') {
      const staffName = staffList.find((s) => s.id.toString() === staffFilter)
      if (staffName) {
        const fullName = `${staffName.first_name} ${staffName.last_name}`.trim()
        result = result.filter((item) => item.staff_name?.trim() === fullName)
      }
    }

    // Certificate filter
    if (certificateFilter !== 'all') {
      const certId = parseInt(certificateFilter, 10)
      result = result.filter((item) => item.document?.id === certId)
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
  }, [requests, filter, residentFilter, staffFilter, certificateFilter, dateFilterMode, dateFilter, dateFilterTo, staffList])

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
      done: recent.filter((item) => item.status === 'done').length,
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
    if (residentFilter !== 'all') {
      const resident = residents.find((r) => r.id.toString() === residentFilter)
      if (resident) {
        filters.push({ label: 'Resident', value: `${resident.first_name} ${resident.last_name}` })
      }
    }
    if (staffFilter !== 'all') {
      const staff = staffList.find((s) => s.id.toString() === staffFilter)
      if (staff) {
        filters.push({ label: 'Staff', value: `${staff.first_name} ${staff.last_name}` })
      }
    }
    if (certificateFilter !== 'all') {
      const certName = documents.find((d) => d.id.toString() === certificateFilter)?.name || 'Unknown'
      filters.push({ label: 'Certificate', value: certName })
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
      title: 'Admin Request History',
      subtitle: 'All processed requests by staff members',
      summary,
      headers,
      rows,
      filters: filters.length > 0 ? filters : undefined,
    })
  }

  return (
    <AdminLayout
      activeSection="history"
      pageTitle="Request History"
      pageSubtitle="Review all processed requests by every staff member"
      onGoDashboard={onGoDashboard}
      onGoSettings={onGoSettings}
      onGoAccManagement={onGoAccManagement}
      onGoStaffRegistration={onGoStaffRegistration}
      onGoDocumentsCreate={onGoDocumentsCreate}
      onGoHistory={onGoHistory}
      onLogout={onLogout}
      adminEmail={admin.email}
    >
      <section className="admin-history-card">
        <div className="admin-history-card__header">
          <div>
            <p>Archive</p>
            <h2>Processed requests</h2>
            <span>
              Last 7 days: {lastWeekStats.done} done · {lastWeekStats.claimed} claimed · {lastWeekStats.rejected} rejected · {lastWeekStats.no_arrival} no arrival
            </span>
          </div>
          <div className="admin-history-card__meta">
            <div className="admin-history-card__user">
              <small>Signed in as</small>
              <strong>{admin.email}</strong>
            </div>
            <div className="admin-history-card__header-actions">
              <button 
                type="button" 
                onClick={handleDownloadPDF}
                className="admin-history-card__download-btn"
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

        <div className="admin-history-card__search-filters">
          <div className="admin-history-card__filter-row">
            <select
              value={residentFilter}
              onChange={(e) => setResidentFilter(e.target.value)}
              className="admin-history-card__filter-select"
            >
              <option value="all">All Residents</option>
              {residents.map((resident) => (
                <option key={resident.id} value={resident.id.toString()}>
                  {resident.first_name} {resident.last_name}
                </option>
              ))}
            </select>
            <select
              value={staffFilter}
              onChange={(e) => setStaffFilter(e.target.value)}
              className="admin-history-card__filter-select"
            >
              <option value="all">All Staff</option>
              {staffList.map((staff) => (
                <option key={staff.id} value={staff.id.toString()}>
                  {staff.first_name} {staff.last_name}
                </option>
              ))}
            </select>
            <select
              value={certificateFilter}
              onChange={(e) => setCertificateFilter(e.target.value)}
              className="admin-history-card__filter-select"
            >
              <option value="all">All Certificates</option>
              {documents.map((doc) => (
                <option key={doc.id} value={doc.id.toString()}>
                  {doc.name}
                </option>
              ))}
            </select>
            <div className="admin-history-card__date-filter">
              <select
                value={dateFilterMode}
                onChange={(e) => {
                  setDateFilterMode(e.target.value as 'single' | 'range')
                  if (e.target.value === 'single') {
                    setDateFilterTo('')
                  }
                }}
                className="admin-history-card__date-mode-select"
              >
                <option value="single">Single Date</option>
                <option value="range">Date Range</option>
              </select>
              <input
                type="date"
                value={dateFilter}
                onChange={(e) => setDateFilter(e.target.value)}
                className="admin-history-card__filter-date"
                placeholder="From date"
              />
              {dateFilterMode === 'range' && (
                <input
                  type="date"
                  value={dateFilterTo}
                  onChange={(e) => setDateFilterTo(e.target.value)}
                  className="admin-history-card__filter-date"
                  placeholder="To date"
                  min={dateFilter}
                />
              )}
            </div>
            <div className="admin-history-card__status-filters">
              {(['all', 'done', 'claimed', 'rejected', 'no_arrival'] as FilterOption[]).map((option) => (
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
          <div className="admin-history__placeholder">Loading processed requests...</div>
        ) : error ? (
          <div className="admin-history__placeholder admin-history__placeholder--error">
            <p>{error}</p>
            <button type="button" onClick={fetchRequests}>
              Try again
            </button>
          </div>
        ) : filteredRequests.length === 0 ? (
          <div className="admin-history__placeholder">
            <p>No requests in this category yet.</p>
          </div>
        ) : (
          <>
            <div className="admin-history__summary">
              <div className="admin-history__summary-item">
                <span className="admin-history__summary-label">Total Results:</span>
                <strong className="admin-history__summary-value">{filteredRequests.length}</strong>
              </div>
              <div className="admin-history__summary-item">
                <span className="admin-history__summary-label">Total Quantity:</span>
                <strong className="admin-history__summary-value">{totalQuantity}</strong>
              </div>
              <div className="admin-history__summary-item">
                <span className="admin-history__summary-label">Total Claimed Amount:</span>
                <strong className="admin-history__summary-value">{totalClaimedAmount.toFixed(2)} Pesos</strong>
              </div>
            </div>
            <div className="admin-history__table-wrapper">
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
                      <p className="admin-history__timestamp">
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
                      <span className={`admin-history__status status-pill--${request.status}`}>
                        {statusLabels[request.status]}
                      </span>
                    </td>
                    <td>
                      <p className="admin-history__processed">{request.staff_name ?? '—'}</p>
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
                      <p className="admin-history__processed">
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
    </AdminLayout>
  )
}


