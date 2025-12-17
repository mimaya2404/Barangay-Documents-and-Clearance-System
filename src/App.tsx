import { useEffect, useRef, useState } from 'react'
import './App.css'
import Home from './pages/home'
import Register from './pages/register'
import LogoutModal from './components/LogoutModal'
import ResidentDashboard from './pages/resident/resident_dashboard'
import ResidentRequest from './pages/resident/resident_request'
import ResidentHistory from './pages/resident/resident_history'
import ResidentSettings from './pages/resident/resident_settings'
import AdminDashboard from './pages/admin/admin_dashboard'
import AdminSettings from './pages/admin/admin_settings'
import AdminAccManagement from './pages/admin/admin_acc_management'
import AdminStaffRegistration from './pages/admin/admin_staff_registration'
import AdminDocCreate from './pages/admin/admin_doc_create'
import AdminHistory from './pages/admin/admin_history'
import StaffDashboard from './pages/staff/staff_dashboard'
import StaffRequest from './pages/staff/staff_request'
import StaffRequestHistory from './pages/staff/staff_req_history'
import StaffSettings from './pages/staff/staff_settings'
import StaffDocumentsCreate from './pages/staff/staff_documents_create'
import StaffTodo from './pages/staff/staff_todo'
import StaffToClaim from './pages/staff/staff_to_claim'

type View =
  | 'home'
  | 'register'
  | 'resident-dashboard'
  | 'resident-request'
  | 'resident-history'
  | 'resident-settings'
  | 'admin-dashboard'
  | 'admin-settings'
  | 'admin-acc-management'
  | 'admin-staff-registration'
  | 'admin-documents-create'
  | 'admin-history'
  | 'staff-dashboard'
  | 'staff-documents'
  | 'staff-todo'
  | 'staff-to-claim'
  | 'staff-history'
  | 'staff-settings'
  | 'staff-documents-create'

export interface ResidentUser {
  id: number
  first_name: string
  middle_name: string | null
  last_name: string
  sex?: string | null
  civil_status?: string | null
  place_of_birth?: string | null
  citizenship?: string | null
  birthday: string
  age: number | null
  zone: number
  phone_number: string
  email: string
  is_banned?: boolean
}

export interface AdminUser {
  id: number
  email: string
}

export interface StaffUser {
  id: number
  first_name: string
  middle_name: string | null
  last_name: string
  phone_number: string
  email: string
  is_banned?: boolean
}

type SavedSession =
  | { role: 'resident'; user: ResidentUser }
  | { role: 'admin'; user: AdminUser }
  | { role: 'staff'; user: StaffUser }

function App() {
  const [view, setView] = useState<View>('home')
  const [resident, setResident] = useState<ResidentUser | null>(null)
  const [admin, setAdmin] = useState<AdminUser | null>(null)
  const [staff, setStaff] = useState<StaffUser | null>(null)
  const [logoutModal, setLogoutModal] = useState<{ isOpen: boolean; message: string; onConfirm: () => void }>({
    isOpen: false,
    message: '',
    onConfirm: () => {},
  })
  const sessionRestored = useRef(false)

  useEffect(() => {
    if (sessionRestored.current) {
      return
    }
    sessionRestored.current = true

    try {
      const saved = localStorage.getItem('session')
      if (!saved) return
      const session = JSON.parse(saved) as SavedSession

      if (session.role === 'resident') {
        setResident(session.user)
        setView('resident-dashboard')
      } else if (session.role === 'staff') {
        setStaff(session.user)
        setView('staff-dashboard')
      } else if (session.role === 'admin') {
        setAdmin(session.user)
        setView('admin-dashboard')
      }
    } catch (error) {
      console.warn('Failed to restore previous session.', error)
      localStorage.removeItem('session')
    }
  }, [])

  useEffect(() => {
    if (resident) {
      localStorage.setItem('session', JSON.stringify({ role: 'resident', user: resident }))
    } else if (staff) {
      localStorage.setItem('session', JSON.stringify({ role: 'staff', user: staff }))
    } else if (admin) {
      localStorage.setItem('session', JSON.stringify({ role: 'admin', user: admin }))
    } else {
      localStorage.removeItem('session')
    }
  }, [resident, staff, admin])

  const handleResidentLogin = (user: ResidentUser) => {
    setResident(user)
    setAdmin(null)
    setStaff(null)
    setView('resident-dashboard')
  }

  const handleResidentLogout = () => {
    setLogoutModal({
      isOpen: true,
      message: 'Are you sure you want to log out?',
      onConfirm: () => {
        setResident(null)
        setView('home')
        setLogoutModal({ isOpen: false, message: '', onConfirm: () => {} })
      },
    })
  }

  const handleResidentUpdated = (updated: ResidentUser) => {
    setResident(updated)
  }

  const handleAdminLogin = (user: AdminUser) => {
    setAdmin(user)
    setResident(null)
    setStaff(null)
    setView('admin-dashboard')
  }
  const handleStaffLogin = (user: StaffUser) => {
    setStaff(user)
    setResident(null)
    setAdmin(null)
    setView('staff-dashboard')
  }

  const handleStaffLogout = () => {
    setLogoutModal({
      isOpen: true,
      message: 'Are you sure you want to log out?',
      onConfirm: () => {
        setStaff(null)
        setView('home')
        setLogoutModal({ isOpen: false, message: '', onConfirm: () => {} })
      },
    })
  }

  const handleStaffUpdated = (updated: StaffUser) => {
    setStaff(updated)
  }


  const handleAdminLogout = () => {
    setLogoutModal({
      isOpen: true,
      message: 'Sign out of the admin console?',
      onConfirm: () => {
        setAdmin(null)
        setView('home')
        setLogoutModal({ isOpen: false, message: '', onConfirm: () => {} })
      },
    })
  }

  const LogoutModalComponent = (
    <LogoutModal
      isOpen={logoutModal.isOpen}
      message={logoutModal.message}
      onConfirm={logoutModal.onConfirm}
      onCancel={() => setLogoutModal({ isOpen: false, message: '', onConfirm: () => {} })}
    />
  )

  if (view === 'register') {
    return (
      <>
        {LogoutModalComponent}
        <Register 
          onBackToLogin={() => setView('home')} 
          onGoHome={() => {
            window.location.hash = ''
            setView('home')
          }}
          onGoAbout={() => {
            window.location.hash = 'about'
            setView('home')
          }}
          onGoContact={() => {
            window.location.hash = 'contact'
            setView('home')
          }}
          onResidentLoginSuccess={handleResidentLogin} 
        />
      </>
    )
  }

  if (view === 'resident-dashboard' && resident) {
    return (
      <>
        {LogoutModalComponent}
        <ResidentDashboard
          resident={resident}
          onGoDashboard={() => setView('resident-dashboard')}
          onGoRequest={() => setView('resident-request')}
          onGoHistory={() => setView('resident-history')}
          onGoSettings={() => setView('resident-settings')}
          onLogout={handleResidentLogout}
        />
      </>
    )
  }

  if (view === 'resident-request' && resident) {
    return (
      <>
        {LogoutModalComponent}
        <ResidentRequest
          resident={resident}
          onGoDashboard={() => setView('resident-dashboard')}
          onGoRequest={() => setView('resident-request')}
          onGoHistory={() => setView('resident-history')}
          onGoSettings={() => setView('resident-settings')}
          onLogout={handleResidentLogout}
        />
      </>
    )
  }

  if (view === 'resident-history' && resident) {
    return (
      <>
        {LogoutModalComponent}
        <ResidentHistory
          resident={resident}
          onGoDashboard={() => setView('resident-dashboard')}
          onGoRequest={() => setView('resident-request')}
          onGoHistory={() => setView('resident-history')}
          onGoSettings={() => setView('resident-settings')}
          onLogout={handleResidentLogout}
        />
      </>
    )
  }

  if (view === 'resident-settings' && resident) {
    return (
      <>
        {LogoutModalComponent}
        <ResidentSettings
          resident={resident}
          onResidentUpdated={handleResidentUpdated}
          onGoDashboard={() => setView('resident-dashboard')}
          onGoRequest={() => setView('resident-request')}
          onGoHistory={() => setView('resident-history')}
          onGoSettings={() => setView('resident-settings')}
          onLogout={handleResidentLogout}
        />
      </>
    )
  }

  if (view === 'admin-dashboard' && admin) {
    return (
      <>
        {LogoutModalComponent}
        <AdminDashboard
          admin={admin}
          onGoDashboard={() => setView('admin-dashboard')}
          onGoSettings={() => setView('admin-settings')}
          onGoAccManagement={() => setView('admin-acc-management')}
          onGoStaffRegistration={() => setView('admin-staff-registration')}
          onGoDocumentsCreate={() => setView('admin-documents-create')}
          onGoHistory={() => setView('admin-history')}
          onLogout={handleAdminLogout}
        />
      </>
    )
  }

  if (view === 'admin-settings' && admin) {
    return (
      <>
        {LogoutModalComponent}
        <AdminSettings
          admin={admin}
          onGoDashboard={() => setView('admin-dashboard')}
          onGoSettings={() => setView('admin-settings')}
          onGoAccManagement={() => setView('admin-acc-management')}
          onGoStaffRegistration={() => setView('admin-staff-registration')}
          onGoDocumentsCreate={() => setView('admin-documents-create')}
          onGoHistory={() => setView('admin-history')}
          onLogout={handleAdminLogout}
        />
      </>
    )
  }

  if (view === 'admin-acc-management' && admin) {
    return (
      <>
        {LogoutModalComponent}
        <AdminAccManagement
          admin={admin}
          onGoDashboard={() => setView('admin-dashboard')}
          onGoSettings={() => setView('admin-settings')}
          onGoAccManagement={() => setView('admin-acc-management')}
          onGoStaffRegistration={() => setView('admin-staff-registration')}
          onGoDocumentsCreate={() => setView('admin-documents-create')}
          onGoHistory={() => setView('admin-history')}
          onLogout={handleAdminLogout}
        />
      </>
    )
  }

  if (view === 'admin-staff-registration' && admin) {
    return (
      <>
        {LogoutModalComponent}
        <AdminStaffRegistration
          admin={admin}
          onGoDashboard={() => setView('admin-dashboard')}
          onGoSettings={() => setView('admin-settings')}
          onGoAccManagement={() => setView('admin-acc-management')}
          onGoStaffRegistration={() => setView('admin-staff-registration')}
          onGoDocumentsCreate={() => setView('admin-documents-create')}
          onGoHistory={() => setView('admin-history')}
          onLogout={handleAdminLogout}
        />
      </>
    )
  }

  if (view === 'admin-documents-create' && admin) {
    return (
      <>
        {LogoutModalComponent}
        <AdminDocCreate
          admin={admin}
          onGoDashboard={() => setView('admin-dashboard')}
          onGoSettings={() => setView('admin-settings')}
          onGoAccManagement={() => setView('admin-acc-management')}
          onGoStaffRegistration={() => setView('admin-staff-registration')}
          onGoDocumentsCreate={() => setView('admin-documents-create')}
          onGoHistory={() => setView('admin-history')}
          onLogout={handleAdminLogout}
        />
      </>
    )
  }

  if (view === 'admin-history' && admin) {
    return (
      <>
        {LogoutModalComponent}
        <AdminHistory
          admin={admin}
          onGoDashboard={() => setView('admin-dashboard')}
          onGoSettings={() => setView('admin-settings')}
          onGoAccManagement={() => setView('admin-acc-management')}
          onGoStaffRegistration={() => setView('admin-staff-registration')}
          onGoDocumentsCreate={() => setView('admin-documents-create')}
          onGoHistory={() => setView('admin-history')}
          onLogout={handleAdminLogout}
        />
      </>
    )
  }

  if (view === 'staff-dashboard' && staff) {
    return (
      <>
        {LogoutModalComponent}
        <StaffDashboard
          staff={staff}
          onGoDashboard={() => setView('staff-dashboard')}
          onGoDocuments={() => setView('staff-documents')}
          onGoTodo={() => setView('staff-todo')}
          onGoDocumentsCreate={() => setView('staff-documents-create')}
          onGoHistory={() => setView('staff-history')}
          onGoSettings={() => setView('staff-settings')}
          onLogout={handleStaffLogout}
        />
      </>
    )
  }

  if (view === 'staff-documents' && staff) {
    return (
      <>
        {LogoutModalComponent}
        <StaffRequest
          staff={staff}
          onGoDashboard={() => setView('staff-dashboard')}
          onGoDocuments={() => setView('staff-documents')}
          onGoTodo={() => setView('staff-todo')}
          onGoToClaim={() => setView('staff-to-claim')}
          onGoHistory={() => setView('staff-history')}
          onGoDocumentsCreate={() => setView('staff-documents-create')}
          onGoSettings={() => setView('staff-settings')}
          onLogout={handleStaffLogout}
        />
      </>
    )
  }

  if (view === 'staff-todo' && staff) {
    return (
      <>
        {LogoutModalComponent}
        <StaffTodo
          staff={staff}
          onGoDashboard={() => setView('staff-dashboard')}
          onGoDocuments={() => setView('staff-documents')}
          onGoTodo={() => setView('staff-todo')}
          onGoToClaim={() => setView('staff-to-claim')}
          onGoHistory={() => setView('staff-history')}
          onGoSettings={() => setView('staff-settings')}
          onGoDocumentsCreate={() => setView('staff-documents-create')}
          onLogout={handleStaffLogout}
        />
      </>
    )
  }

  if (view === 'staff-to-claim' && staff) {
    return (
      <>
        {LogoutModalComponent}
        <StaffToClaim
          staff={staff}
          onGoDashboard={() => setView('staff-dashboard')}
          onGoDocuments={() => setView('staff-documents')}
          onGoTodo={() => setView('staff-todo')}
          onGoToClaim={() => setView('staff-to-claim')}
          onGoHistory={() => setView('staff-history')}
          onGoSettings={() => setView('staff-settings')}
          onGoDocumentsCreate={() => setView('staff-documents-create')}
          onLogout={handleStaffLogout}
        />
      </>
    )
  }

  if (view === 'staff-history' && staff) {
    return (
      <>
        {LogoutModalComponent}
        <StaffRequestHistory
          staff={staff}
          onGoDashboard={() => setView('staff-dashboard')}
          onGoDocuments={() => setView('staff-documents')}
          onGoTodo={() => setView('staff-todo')}
          onGoToClaim={() => setView('staff-to-claim')}
          onGoHistory={() => setView('staff-history')}
          onGoDocumentsCreate={() => setView('staff-documents-create')}
          onGoSettings={() => setView('staff-settings')}
          onLogout={handleStaffLogout}
        />
      </>
    )
  }

  if (view === 'staff-documents-create' && staff) {
    return (
      <>
        {LogoutModalComponent}
        <StaffDocumentsCreate
          staff={staff}
          onGoDashboard={() => setView('staff-dashboard')}
          onGoDocuments={() => setView('staff-documents')}
          onGoTodo={() => setView('staff-todo')}
          onGoToClaim={() => setView('staff-to-claim')}
          onGoSettings={() => setView('staff-settings')}
          onGoHistory={() => setView('staff-history')}
          onGoDocumentsCreate={() => setView('staff-documents-create')}
          onLogout={handleStaffLogout}
        />
      </>
    )
  }

  if (view === 'staff-settings' && staff) {
    return (
      <>
        {LogoutModalComponent}
        <StaffSettings
          staff={staff}
          onStaffUpdated={handleStaffUpdated}
          onGoDashboard={() => setView('staff-dashboard')}
          onGoDocuments={() => setView('staff-documents')}
          onGoTodo={() => setView('staff-todo')}
          onGoToClaim={() => setView('staff-to-claim')}
          onGoHistory={() => setView('staff-history')}
          onGoDocumentsCreate={() => setView('staff-documents-create')}
          onGoSettings={() => setView('staff-settings')}
          onLogout={handleStaffLogout}
        />
      </>
    )
  }

  return (
    <>
      <LogoutModal
        isOpen={logoutModal.isOpen}
        message={logoutModal.message}
        onConfirm={logoutModal.onConfirm}
        onCancel={() => setLogoutModal({ isOpen: false, message: '', onConfirm: () => {} })}
      />
      <Home
        onRegisterClick={() => setView('register')}
        onResidentLoginSuccess={handleResidentLogin}
        onAdminLoginSuccess={handleAdminLogin}
        onStaffLoginSuccess={handleStaffLogin}
      />
    </>
  )
}

export default App
