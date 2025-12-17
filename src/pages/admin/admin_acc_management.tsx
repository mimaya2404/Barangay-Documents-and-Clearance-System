import { useEffect, useState } from 'react'
import type { AdminUser, ResidentUser, StaffUser } from '../../App'
import AdminLayout from './admin_layout'
import './admin_acc_management.css'

const API_BASE_URL = 'http://localhost:8000'

interface AdminAccManagementProps {
  admin: AdminUser
  onGoDashboard: () => void
  onGoSettings: () => void
  onGoAccManagement: () => void
  onGoStaffRegistration: () => void
  onGoDocumentsCreate: () => void
  onGoHistory: () => void
  onLogout: () => void
}

type StaffRecord = StaffUser & {
  created_at?: string
  updated_at?: string
  is_banned?: boolean
}

type ResidentRecord = ResidentUser & {
  created_at?: string
  updated_at?: string
  is_banned?: boolean
}

export default function AdminAccManagement({
  admin,
  onGoDashboard,
  onGoSettings,
  onGoAccManagement,
  onGoStaffRegistration,
  onGoDocumentsCreate,
  onGoHistory,
  onLogout,
}: AdminAccManagementProps) {
  const [staffRecords, setStaffRecords] = useState<StaffRecord[]>([])
  const [residentRecords, setResidentRecords] = useState<ResidentRecord[]>([])
  const [staffLoading, setStaffLoading] = useState(true)
  const [residentLoading, setResidentLoading] = useState(true)
  const [staffError, setStaffError] = useState<string | null>(null)
  const [residentError, setResidentError] = useState<string | null>(null)
  const [staffResettingId, setStaffResettingId] = useState<number | null>(null)
  const [residentResettingId, setResidentResettingId] = useState<number | null>(null)
  const [actioningId, setActioningId] = useState<string | null>(null)
  const [activeSection, setActiveSection] = useState<'staff' | 'resident'>('staff')
  const [searchTerm, setSearchTerm] = useState('')
  const [statusFilter, setStatusFilter] = useState<'all' | 'active' | 'banned'>('all')
  const [dateFilterType, setDateFilterType] = useState<'none' | 'single' | 'range'>('none')
  const [singleDate, setSingleDate] = useState('')
  const [dateRangeStart, setDateRangeStart] = useState('')
  const [dateRangeEnd, setDateRangeEnd] = useState('')
  const [confirmModal, setConfirmModal] = useState<{
    isOpen: boolean
    message: string
    onConfirm: () => void
  }>({ isOpen: false, message: '', onConfirm: () => {} })

  const loadStaff = async () => {
    setStaffLoading(true)
    setStaffError(null)
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/staff`)
      if (!response.ok) {
        throw new Error('Failed to load staff accounts.')
      }
      const data = (await response.json()) as StaffRecord[]
      setStaffRecords(data)
    } catch (err) {
      setStaffError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setStaffLoading(false)
    }
  }

  const loadResidents = async () => {
    setResidentLoading(true)
    setResidentError(null)
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/residents`)
      if (!response.ok) {
        throw new Error('Failed to load resident accounts.')
      }
      const data = (await response.json()) as ResidentRecord[]
      setResidentRecords(data)
    } catch (err) {
      setResidentError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setResidentLoading(false)
    }
  }

  useEffect(() => {
    void loadStaff()
    void loadResidents()
  }, [])

  const openConfirm = (message: string, onConfirm: () => void) => {
    setConfirmModal({ isOpen: true, message, onConfirm })
  }

  const closeConfirm = () => setConfirmModal({ isOpen: false, message: '', onConfirm: () => {} })

  const handleResetPassword = async (record: StaffRecord) => {
    const newPassword = window.prompt(`Enter a new password for ${record.first_name} ${record.last_name}`)
    if (!newPassword) {
      return
    }

    if (newPassword.length < 8) {
      window.alert('Password must be at least 8 characters long.')
      return
    }

    setStaffResettingId(record.id)
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/staff/${record.id}/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ password: newPassword }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        if (data?.message) {
          throw new Error(data.message)
        }
        throw new Error('Failed to reset password.')
      }

      window.alert('Password updated successfully.')
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Unable to reset password right now.')
    } finally {
      setStaffResettingId(null)
    }
  }

  const handleResidentResetPassword = async (record: ResidentRecord) => {
    const newPassword = window.prompt(`Enter a new password for ${record.first_name} ${record.last_name}`)
    if (!newPassword) {
      return
    }

    if (newPassword.length < 8) {
      window.alert('Password must be at least 8 characters long.')
      return
    }

    setResidentResettingId(record.id)
    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/residents/${record.id}/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ password: newPassword }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        if (data?.message) {
          throw new Error(data.message)
        }
        throw new Error('Failed to reset password.')
      }

      window.alert('Password updated successfully.')
    } catch (err) {
      window.alert(err instanceof Error ? err.message : 'Unable to reset password right now.')
    } finally {
      setResidentResettingId(null)
    }
  }

  const matchesFilters = (record: StaffRecord | ResidentRecord) => {
    const term = searchTerm.trim().toLowerCase()
    const isMatch =
      term.length === 0 ||
      `${record.first_name} ${record.middle_name ?? ''} ${record.last_name}`.toLowerCase().includes(term) ||
      record.email.toLowerCase().includes(term) ||
      record.phone_number.toLowerCase().includes(term)

    const statusOk =
      statusFilter === 'all' ||
      (statusFilter === 'banned' ? record.is_banned : !record.is_banned)

    // Date filtering
    let dateOk = true
    if (dateFilterType === 'single' && singleDate && record.created_at) {
      const recordDate = new Date(record.created_at).toISOString().split('T')[0]
      dateOk = recordDate === singleDate
    } else if (dateFilterType === 'range') {
      if (dateRangeStart && record.created_at) {
        const recordDate = new Date(record.created_at)
        const startDate = new Date(dateRangeStart)
        startDate.setHours(0, 0, 0, 0)
        if (recordDate < startDate) {
          dateOk = false
        }
      }
      if (dateRangeEnd && record.created_at) {
        const recordDate = new Date(record.created_at)
        const endDate = new Date(dateRangeEnd)
        endDate.setHours(23, 59, 59, 999)
        if (recordDate > endDate) {
          dateOk = false
        }
      }
    }

    return isMatch && statusOk && dateOk
  }

  const getFilteredCount = () => {
    if (activeSection === 'staff') {
      return filteredStaff.length
    }
    return filteredResidents.length
  }

  const filteredStaff = staffRecords.filter(matchesFilters)
  const filteredResidents = residentRecords.filter(matchesFilters)

  const handleToggleStaffBan = (record: StaffRecord, shouldBan: boolean) => {
    openConfirm(
      `Are you sure you want to ${shouldBan ? 'ban' : 'unban'} ${record.first_name} ${record.last_name}?`,
      async () => {
        setActioningId(`staff-ban-${record.id}`)
        try {
          const response = await fetch(`${API_BASE_URL}/api/admin/staff/${record.id}/${shouldBan ? 'ban' : 'unban'}`, {
            method: 'PUT',
            headers: { Accept: 'application/json' },
          })

          if (!response.ok) {
            const data = await response.json().catch(() => null)
            throw new Error(data?.message || 'Unable to update status.')
          }

          await loadStaff()
        } catch (err) {
          window.alert(err instanceof Error ? err.message : 'Unable to update status right now.')
        } finally {
          setActioningId(null)
          closeConfirm()
        }
      }
    )
  }

  const handleDeleteStaff = (record: StaffRecord) => {
    openConfirm(`Delete staff account for ${record.first_name} ${record.last_name}? This cannot be undone.`, async () => {
      setActioningId(`staff-delete-${record.id}`)
      try {
        const response = await fetch(`${API_BASE_URL}/api/admin/staff/${record.id}`, {
          method: 'DELETE',
          headers: { Accept: 'application/json' },
        })

        if (!response.ok) {
          const data = await response.json().catch(() => null)
          throw new Error(data?.message || 'Unable to delete account.')
        }

        await loadStaff()
      } catch (err) {
        window.alert(err instanceof Error ? err.message : 'Unable to delete account right now.')
      } finally {
        setActioningId(null)
        closeConfirm()
      }
    })
  }

  const handleToggleResidentBan = (record: ResidentRecord, shouldBan: boolean) => {
    openConfirm(
      `Are you sure you want to ${shouldBan ? 'ban' : 'unban'} ${record.first_name} ${record.last_name}?`,
      async () => {
        setActioningId(`resident-ban-${record.id}`)
        try {
          const response = await fetch(
            `${API_BASE_URL}/api/admin/residents/${record.id}/${shouldBan ? 'ban' : 'unban'}`,
            {
              method: 'PUT',
              headers: { Accept: 'application/json' },
            }
          )

          if (!response.ok) {
            const data = await response.json().catch(() => null)
            throw new Error(data?.message || 'Unable to update status.')
          }

          await loadResidents()
        } catch (err) {
          window.alert(err instanceof Error ? err.message : 'Unable to update status right now.')
        } finally {
          setActioningId(null)
          closeConfirm()
        }
      }
    )
  }

  const handleDeleteResident = (record: ResidentRecord) => {
    openConfirm(`Delete resident account for ${record.first_name} ${record.last_name}? This cannot be undone.`, async () => {
      setActioningId(`resident-delete-${record.id}`)
      try {
        const response = await fetch(`${API_BASE_URL}/api/admin/residents/${record.id}`, {
          method: 'DELETE',
          headers: { Accept: 'application/json' },
        })

        if (!response.ok) {
          const data = await response.json().catch(() => null)
          throw new Error(data?.message || 'Unable to delete account.')
        }

        await loadResidents()
      } catch (err) {
        window.alert(err instanceof Error ? err.message : 'Unable to delete account right now.')
      } finally {
        setActioningId(null)
        closeConfirm()
      }
    })
  }

  return (
    <AdminLayout
      activeSection="accounts"
      pageTitle="Account Management"
      pageSubtitle="Supervise resident, staff, and admin access"
      onGoDashboard={onGoDashboard}
      onGoSettings={onGoSettings}
      onGoAccManagement={onGoAccManagement}
      onGoStaffRegistration={onGoStaffRegistration}
      onGoDocumentsCreate={onGoDocumentsCreate}
      onGoHistory={onGoHistory}
      onLogout={onLogout}
      adminEmail={admin.email}
    >
      <div className="admin-acc-tabs">
        <button
          type="button"
          className={`admin-acc-tab ${activeSection === 'staff' ? 'admin-acc-tab--active' : ''}`}
          onClick={() => setActiveSection('staff')}
        >
          Staff Accounts
        </button>
        <button
          type="button"
          className={`admin-acc-tab ${activeSection === 'resident' ? 'admin-acc-tab--active' : ''}`}
          onClick={() => setActiveSection('resident')}
        >
          Resident Accounts
        </button>
      </div>

      <div className="admin-filter-bar">
        <input
          type="text"
          placeholder="Search name, email, or phone"
          value={searchTerm}
          onChange={(e) => setSearchTerm(e.target.value)}
        />
        <select value={statusFilter} onChange={(e) => setStatusFilter(e.target.value as typeof statusFilter)}>
          <option value="all">All</option>
          <option value="active">Active</option>
          <option value="banned">Banned</option>
        </select>
        <select 
          value={dateFilterType} 
          onChange={(e) => {
            setDateFilterType(e.target.value as typeof dateFilterType)
            if (e.target.value === 'none') {
              setSingleDate('')
              setDateRangeStart('')
              setDateRangeEnd('')
            }
          }}
        >
          <option value="none">No Date Filter</option>
          <option value="single">Single Date</option>
          <option value="range">Date Range</option>
        </select>
        {dateFilterType === 'single' && (
          <input
            type="date"
            value={singleDate}
            onChange={(e) => setSingleDate(e.target.value)}
          />
        )}
        {dateFilterType === 'range' && (
          <>
            <input
              type="date"
              placeholder="Start Date"
              value={dateRangeStart}
              onChange={(e) => setDateRangeStart(e.target.value)}
            />
            <input
              type="date"
              placeholder="End Date"
              value={dateRangeEnd}
              onChange={(e) => setDateRangeEnd(e.target.value)}
            />
          </>
        )}
      </div>
      {dateFilterType !== 'none' && (
        <div className="admin-filter-info">
          <p>
            Showing <strong>{getFilteredCount()}</strong> account{getFilteredCount() !== 1 ? 's' : ''} 
            {dateFilterType === 'single' && singleDate && ` created on ${new Date(singleDate).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' })}`}
            {dateFilterType === 'range' && (dateRangeStart || dateRangeEnd) && 
              ` created between ${dateRangeStart ? new Date(dateRangeStart).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' }) : 'start'} and ${dateRangeEnd ? new Date(dateRangeEnd).toLocaleDateString('en-PH', { year: 'numeric', month: 'long', day: 'numeric' }) : 'end'}`
            }
          </p>
        </div>
      )}

      {activeSection === 'staff' && (
        <section className="admin-panel">
        <div className="admin-panel__header">
          <div>
            <h2>Staff Accounts</h2>
            <p>Review active staff users, update them in settings, or reset passwords instantly.</p>
          </div>
          <div className="admin-panel__actions">
            <button type="button" onClick={loadStaff}>
              Refresh
            </button>
            <button type="button" onClick={onGoStaffRegistration}>
              + Add Staff
            </button>
          </div>
        </div>

        {staffError && <p className="admin-table__error">{staffError}</p>}

        {staffLoading ? (
          <p>Loading staff accounts...</p>
        ) : (
          <table className="admin-table admin-staff-table">
            <thead>
              <tr>
                <th>First Name</th>
                <th>Middle Name</th>
                <th>Last Name</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Created At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredStaff.length === 0 ? (
                <tr>
                  <td colSpan={7}>No staff accounts found yet.</td>
                </tr>
              ) : (
                filteredStaff.map((staff) => (
                  <tr key={staff.id} className={staff.is_banned ? 'admin-row--banned' : ''}>
                    <td>{staff.first_name}</td>
                    <td>{staff.middle_name ?? '—'}</td>
                    <td>{staff.last_name}</td>
                    <td>{staff.email}</td>
                    <td>{staff.phone_number}</td>
                    <td>
                      {staff.created_at 
                        ? new Date(staff.created_at).toLocaleDateString('en-PH', { 
                            year: 'numeric', 
                            month: 'short', 
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })
                        : '—'}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="admin-staff-table__action"
                        onClick={() => handleResetPassword(staff)}
                        disabled={staffResettingId === staff.id}
                      >
                        {staffResettingId === staff.id ? 'Saving…' : 'Reset Password'}
                      </button>
                      <button
                        type="button"
                        className="admin-staff-table__action admin-staff-table__action--warn"
                        onClick={() => handleToggleStaffBan(staff, !staff.is_banned)}
                        disabled={actioningId === `staff-ban-${staff.id}`}
                      >
                        {actioningId === `staff-ban-${staff.id}` ? 'Saving…' : staff.is_banned ? 'Unban' : 'Ban'}
                      </button>
                      <button
                        type="button"
                        className="admin-staff-table__action admin-staff-table__action--danger"
                        onClick={() => handleDeleteStaff(staff)}
                        disabled={actioningId === `staff-delete-${staff.id}`}
                      >
                        {actioningId === `staff-delete-${staff.id}` ? 'Deleting…' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
        </section>
      )}

      {activeSection === 'resident' && (
        <section className="admin-panel admin-panel--residents">
        <div className="admin-panel__header">
          <div>
            <h2>Resident Accounts</h2>
            <p>Residents registered through the portal. Reset login credentials when needed.</p>
          </div>
          <div className="admin-panel__actions">
            <button type="button" onClick={loadResidents}>
              Refresh
            </button>
          </div>
        </div>

        {residentError && <p className="admin-table__error">{residentError}</p>}

        {residentLoading ? (
          <p>Loading resident accounts...</p>
        ) : (
          <table className="admin-table admin-resident-table">
            <thead>
              <tr>
                <th>First Name</th>
                <th>Middle Name</th>
                <th>Last Name</th>
                <th>Age</th>
                <th>Zone</th>
                <th>Email</th>
                <th>Phone</th>
                <th>Created At</th>
                <th>Actions</th>
              </tr>
            </thead>
            <tbody>
              {filteredResidents.length === 0 ? (
                <tr>
                  <td colSpan={9}>No resident accounts found yet.</td>
                </tr>
              ) : (
                filteredResidents.map((residentRecord) => (
                  <tr key={residentRecord.id} className={residentRecord.is_banned ? 'admin-row--banned' : ''}>
                    <td>{residentRecord.first_name}</td>
                    <td>{residentRecord.middle_name ?? '—'}</td>
                    <td>{residentRecord.last_name}</td>
                    <td>{residentRecord.age ?? '—'}</td>
                    <td>{residentRecord.zone ? `Zone ${residentRecord.zone}` : '—'}</td>
                    <td>{residentRecord.email}</td>
                    <td>{residentRecord.phone_number}</td>
                    <td>
                      {residentRecord.created_at 
                        ? new Date(residentRecord.created_at).toLocaleDateString('en-PH', { 
                            year: 'numeric', 
                            month: 'short', 
                            day: 'numeric',
                            hour: '2-digit',
                            minute: '2-digit'
                          })
                        : '—'}
                    </td>
                    <td>
                      <button
                        type="button"
                        className="admin-staff-table__action"
                        onClick={() => handleResidentResetPassword(residentRecord)}
                        disabled={residentResettingId === residentRecord.id}
                      >
                        {residentResettingId === residentRecord.id ? 'Saving…' : 'Reset Password'}
                      </button>
                      <button
                        type="button"
                        className="admin-staff-table__action admin-staff-table__action--warn"
                        onClick={() => handleToggleResidentBan(residentRecord, !residentRecord.is_banned)}
                        disabled={actioningId === `resident-ban-${residentRecord.id}`}
                      >
                        {actioningId === `resident-ban-${residentRecord.id}` ? 'Saving…' : residentRecord.is_banned ? 'Unban' : 'Ban'}
                      </button>
                      <button
                        type="button"
                        className="admin-staff-table__action admin-staff-table__action--danger"
                        onClick={() => handleDeleteResident(residentRecord)}
                        disabled={actioningId === `resident-delete-${residentRecord.id}`}
                      >
                        {actioningId === `resident-delete-${residentRecord.id}` ? 'Deleting…' : 'Delete'}
                      </button>
                    </td>
                  </tr>
                ))
              )}
            </tbody>
          </table>
        )}
        </section>
      )}

      {confirmModal.isOpen && (
        <div className="confirm-modal__backdrop">
          <div className="confirm-modal">
            <p>{confirmModal.message}</p>
            <div className="confirm-modal__actions">
              <button type="button" className="confirm-modal__cancel" onClick={closeConfirm}>
                Cancel
              </button>
              <button type="button" className="confirm-modal__confirm" onClick={confirmModal.onConfirm}>
                Yes, proceed
              </button>
            </div>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}


