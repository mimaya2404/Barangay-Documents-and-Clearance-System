import type { ReactNode } from 'react'
import Header from '../../components/header'
import './admin_layout.css'

type AdminSection = 'dashboard' | 'settings' | 'accounts' | 'staff-registration' | 'documents' | 'history'

interface AdminLayoutProps {
  adminEmail: string
  activeSection: AdminSection
  pageTitle: string
  pageSubtitle: string
  onGoDashboard: () => void
  onGoSettings: () => void
  onGoAccManagement: () => void
  onGoStaffRegistration: () => void
  onGoDocumentsCreate: () => void
  onGoHistory: () => void
  onLogout: () => void
  children: ReactNode
}

export default function AdminLayout({
  adminEmail,
  activeSection,
  pageTitle,
  pageSubtitle,
  onGoDashboard,
  onGoSettings,
  onGoAccManagement,
  onGoStaffRegistration,
  onGoDocumentsCreate,
  onGoHistory,
  onLogout,
  children,
}: AdminLayoutProps) {
  return (
    <div className="admin-page">
      <Header
        variant="admin"
        activePage={activeSection}
        onGoDashboard={onGoDashboard}
        onGoStaffRegistration={onGoStaffRegistration}
        onGoAccManagement={onGoAccManagement}
        onGoDocumentsCreate={onGoDocumentsCreate}
        onGoHistory={onGoHistory}
        onGoSettings={onGoSettings}
        onLogout={onLogout}
      />

      <main className="admin-content">
        <header className="admin-header">
          <div>
            <p className="admin-header__subtitle">{pageSubtitle}</p>
            <h1 className="admin-header__title">{pageTitle}</h1>
          </div>
          <div className="admin-header__profile">
            <span>Signed in as</span>
            <strong>{adminEmail}</strong>
          </div>
        </header>

        <section className="admin-body" data-section={activeSection}>
          {children}
        </section>
      </main>
    </div>
  )
}

