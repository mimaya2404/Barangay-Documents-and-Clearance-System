import { useState, useRef, useEffect } from 'react'
import logoImage from '../assets/images/casinglotlogo.png'
import './header.css'

type HeaderVariant = 'public' | 'resident' | 'admin' | 'staff'

interface HeaderProps {
  variant?: HeaderVariant
  onGoHome?: () => void
  onGoAbout?: () => void
  onGoContact?: () => void
  activeSection?: 'home' | 'about' | 'contact'
  activePage?: string // For admin/resident/staff pages: 'dashboard', 'history', 'request', etc.
  onGoDashboard?: () => void
  onGoRequest?: () => void
  onGoDocuments?: () => void
  onGoDocumentsCreate?: () => void
  onGoTodo?: () => void
  onGoToClaim?: () => void
  onGoHistory?: () => void
  onGoSettings?: () => void
  onGoStaffRegistration?: () => void
  onGoAccManagement?: () => void
  onLogout?: () => void
}

export default function Header({
  variant = 'public',
  onGoHome,
  onGoAbout,
  onGoContact,
  activeSection,
  activePage,
  onGoDashboard,
  onGoRequest,
  onGoDocuments,
  onGoDocumentsCreate,
      onGoTodo,
  onGoToClaim,
  onGoHistory,
  onGoSettings,
  onGoStaffRegistration,
  onGoAccManagement,
  onLogout,
}: HeaderProps) {
  const [dropdownOpen, setDropdownOpen] = useState(false)
  const [mobileMenuOpen, setMobileMenuOpen] = useState(false)
  const dropdownRef = useRef<HTMLDivElement>(null)
  const mobileMenuRef = useRef<HTMLDivElement>(null)

  useEffect(() => {
    const handleClickOutside = (event: MouseEvent) => {
      if (dropdownRef.current && !dropdownRef.current.contains(event.target as Node)) {
        setDropdownOpen(false)
      }
      if (mobileMenuRef.current && !mobileMenuRef.current.contains(event.target as Node)) {
        const target = event.target as HTMLElement
        if (!target.closest('.app-header__mobile-menu-btn')) {
          setMobileMenuOpen(false)
        }
      }
    }

    if (dropdownOpen || mobileMenuOpen) {
      document.addEventListener('mousedown', handleClickOutside)
      return () => {
        document.removeEventListener('mousedown', handleClickOutside)
      }
    }
  }, [dropdownOpen, mobileMenuOpen])

  useEffect(() => {
    if (mobileMenuOpen) {
      document.body.style.overflow = 'hidden'
    } else {
      document.body.style.overflow = ''
    }
    return () => {
      document.body.style.overflow = ''
    }
  }, [mobileMenuOpen])

  const handleNavClick = (callback?: () => void) => {
    callback?.()
    setMobileMenuOpen(false)
  }

  const renderNav = (isMobile = false) => {
    switch (variant) {
      case 'public':
        return (
          <>
            <button 
              type="button" 
              onClick={() => handleNavClick(onGoHome)}
              className={activeSection === 'home' ? 'active' : ''}
            >
              Home
            </button>
            <button 
              type="button" 
              onClick={() => handleNavClick(onGoAbout)}
              className={activeSection === 'about' ? 'active' : ''}
            >
              About
            </button>
            <button 
              type="button" 
              onClick={() => handleNavClick(onGoContact)}
              className={activeSection === 'contact' ? 'active' : ''}
            >
              Contact
            </button>
          </>
        )
      case 'admin':
        return (
          <>
            <button 
              type="button" 
              onClick={() => handleNavClick(onGoDashboard)}
              className={activePage === 'dashboard' ? 'active' : ''}
            >
              Dashboard
            </button>
            <button 
              type="button" 
              onClick={() => handleNavClick(onGoAccManagement)}
              className={activePage === 'accounts' ? 'active' : ''}
            >
              Account Management
            </button>
            <button 
              type="button" 
              onClick={() => handleNavClick(onGoDocumentsCreate)}
              className={activePage === 'documents' ? 'active' : ''}
            >
              Documents
            </button>
            <button 
              type="button" 
              onClick={() => handleNavClick(onGoHistory)}
              className={activePage === 'history' ? 'active' : ''}
            >
              History
            </button>
            <button 
              type="button" 
              onClick={() => handleNavClick(onGoStaffRegistration)}
              className={activePage === 'staff-registration' ? 'active' : ''}
            >
              Staff Registration
            </button>
            {!isMobile && (
            <div className="app-header__dropdown" ref={dropdownRef}>
              <button
                type="button"
                className="app-header__settings-btn"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                aria-label="Settings menu"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
              </button>
              {dropdownOpen && (
                <div className="app-header__dropdown-menu">
                  <button type="button" onClick={() => { onGoSettings?.(); setDropdownOpen(false); }}>
                    Settings
                  </button>
                  <button type="button" onClick={() => { onLogout?.(); setDropdownOpen(false); }}>
                    Logout
                  </button>
                </div>
              )}
            </div>
            )}
            {isMobile && (
              <>
                <button type="button" onClick={() => handleNavClick(onGoSettings)}>
                  Settings
                </button>
                <button type="button" onClick={() => handleNavClick(onLogout)}>
                  Logout
                </button>
              </>
            )}
          </>
        )
      case 'staff':
        return (
          <>
            <button 
              type="button" 
              onClick={() => handleNavClick(onGoDashboard)}
              className={activePage === 'dashboard' ? 'active' : ''}
            >
              Dashboard
            </button>
            <button 
              type="button" 
              onClick={() => handleNavClick(onGoDocuments)}
              className={activePage === 'documents' ? 'active' : ''}
            >
              Requests
            </button>
            <button 
              type="button" 
              onClick={() => handleNavClick(onGoTodo)}
              className={activePage === 'todo' ? 'active' : ''}
            >
              To-Do
            </button>
            <button 
              type="button" 
              onClick={() => handleNavClick(onGoDocumentsCreate)}
              className={activePage === 'documents-create' ? 'active' : ''}
            >
              Create Document
            </button>
            <button 
              type="button" 
              onClick={() => handleNavClick(onGoToClaim)}
              className={activePage === 'to-claim' ? 'active' : ''}
            >
              To Claim
            </button>
            <button 
              type="button" 
              onClick={() => handleNavClick(onGoHistory)}
              className={activePage === 'history' ? 'active' : ''}
            >
              History
            </button>
            {!isMobile && (
            <div className="app-header__dropdown" ref={dropdownRef}>
              <button
                type="button"
                className="app-header__settings-btn"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                aria-label="Settings menu"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
              </button>
              {dropdownOpen && (
                <div className="app-header__dropdown-menu">
                  <button type="button" onClick={() => { onGoSettings?.(); setDropdownOpen(false); }}>
                    Settings
                  </button>
                  <button type="button" onClick={() => { onLogout?.(); setDropdownOpen(false); }}>
                    Logout
                  </button>
                </div>
              )}
            </div>
            )}
            {isMobile && (
              <>
                <button type="button" onClick={() => handleNavClick(onGoSettings)}>
                  Settings
                </button>
                <button type="button" onClick={() => handleNavClick(onLogout)}>
                  Logout
                </button>
              </>
            )}
          </>
        )
      case 'resident':
      default:
        return (
          <>
            <button 
              type="button" 
              onClick={() => handleNavClick(onGoDashboard)}
              className={activePage === 'dashboard' ? 'active' : ''}
            >
              Dashboard
            </button>
            <button 
              type="button" 
              onClick={() => handleNavClick(onGoRequest)}
              className={activePage === 'request' ? 'active' : ''}
            >
              Requests
            </button>
            <button 
              type="button" 
              onClick={() => handleNavClick(onGoHistory)}
              className={activePage === 'history' ? 'active' : ''}
            >
              History
            </button>
            {!isMobile && (
            <div className="app-header__dropdown" ref={dropdownRef}>
              <button
                type="button"
                className="app-header__settings-btn"
                onClick={() => setDropdownOpen(!dropdownOpen)}
                aria-label="Settings menu"
              >
                <svg
                  width="20"
                  height="20"
                  viewBox="0 0 24 24"
                  fill="none"
                  stroke="currentColor"
                  strokeWidth="2"
                  strokeLinecap="round"
                  strokeLinejoin="round"
                >
                  <path d="M12 15a3 3 0 1 0 0-6 3 3 0 0 0 0 6z" />
                  <path d="M19.4 15a1.65 1.65 0 0 0 .33 1.82l.06.06a2 2 0 0 1 0 2.83 2 2 0 0 1-2.83 0l-.06-.06a1.65 1.65 0 0 0-1.82-.33 1.65 1.65 0 0 0-1 1.51V21a2 2 0 0 1-2 2 2 2 0 0 1-2-2v-.09A1.65 1.65 0 0 0 9 19.4a1.65 1.65 0 0 0-1.82.33l-.06.06a2 2 0 0 1-2.83 0 2 2 0 0 1 0-2.83l.06-.06a1.65 1.65 0 0 0 .33-1.82 1.65 1.65 0 0 0-1.51-1H3a2 2 0 0 1-2-2 2 2 0 0 1 2-2h.09A1.65 1.65 0 0 0 4.6 9a1.65 1.65 0 0 0-.33-1.82l-.06-.06a2 2 0 0 1 0-2.83 2 2 0 0 1 2.83 0l.06.06a1.65 1.65 0 0 0 1.82.33H9a1.65 1.65 0 0 0 1-1.51V3a2 2 0 0 1 2-2 2 2 0 0 1 2 2v.09a1.65 1.65 0 0 0 1 1.51 1.65 1.65 0 0 0 1.82-.33l.06-.06a2 2 0 0 1 2.83 0 2 2 0 0 1 0 2.83l-.06.06a1.65 1.65 0 0 0-.33 1.82V9a1.65 1.65 0 0 0 1.51 1H21a2 2 0 0 1 2 2 2 2 0 0 1-2 2h-.09a1.65 1.65 0 0 0-1.51 1z" />
                </svg>
              </button>
              {dropdownOpen && (
                <div className="app-header__dropdown-menu">
                  <button type="button" onClick={() => { onGoSettings?.(); setDropdownOpen(false); }}>
                    Settings
                  </button>
                  <button type="button" onClick={() => { onLogout?.(); setDropdownOpen(false); }}>
                    Logout
                  </button>
                </div>
              )}
            </div>
            )}
            {isMobile && (
              <>
                <button type="button" onClick={() => handleNavClick(onGoSettings)}>
                  Settings
                </button>
                <button type="button" onClick={() => handleNavClick(onLogout)}>
                  Logout
                </button>
              </>
            )}
          </>
        )
    }
  }

  return (
    <>
    <header className="app-header" style={{ background: '#8b5cf6' }}>
      <div className="app-header__brand">
        <img 
          src={logoImage} 
          alt="Barangay Casinglot Logo" 
          className="app-header__logo"
        />
          <div className="app-header__brand-text">
          <h1>Barangay Casinglot Portal</h1>
          <p>Documents & Certificates</p>
        </div>
      </div>

      <nav className="app-header__nav">{renderNav()}</nav>
        
        <button
          type="button"
          className="app-header__mobile-menu-btn"
          onClick={() => setMobileMenuOpen(!mobileMenuOpen)}
          aria-label="Toggle mobile menu"
        >
          {mobileMenuOpen ? (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="18" y1="6" x2="6" y2="18"></line>
              <line x1="6" y1="6" x2="18" y2="18"></line>
            </svg>
          ) : (
            <svg width="24" height="24" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
              <line x1="3" y1="12" x2="21" y2="12"></line>
              <line x1="3" y1="6" x2="21" y2="6"></line>
              <line x1="3" y1="18" x2="21" y2="18"></line>
            </svg>
          )}
        </button>
    </header>

      {mobileMenuOpen && (
        <>
          <div className="app-header__mobile-overlay" onClick={() => setMobileMenuOpen(false)}></div>
          <div className="app-header__mobile-menu" ref={mobileMenuRef}>
            <nav className="app-header__mobile-nav">{renderNav(true)}</nav>
          </div>
        </>
      )}
    </>
  )
}
