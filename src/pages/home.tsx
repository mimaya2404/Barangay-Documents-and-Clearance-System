import { type FormEvent, useState, useEffect, useRef } from 'react'
import Header from '../components/header'
import type { ResidentUser, AdminUser, StaffUser } from '../App'
import casinglotImage from '../assets/images/casinglot.jpeg'
import './home.css'

type LoginRole = 'resident' | 'staff' | 'admin'

const roleTitles: Record<LoginRole, string> = {
  resident: 'Resident Login',
  staff: 'Staff Login',
  admin: 'Admin Login',
}

const API_BASE_URL = 'http://localhost:8000'

interface HomeProps {
  onRegisterClick: () => void
  onResidentLoginSuccess: (resident: ResidentUser) => void
  onAdminLoginSuccess: (admin: AdminUser) => void
  onStaffLoginSuccess: (staff: StaffUser) => void
}

export default function Home({
  onRegisterClick,
  onResidentLoginSuccess,
  onAdminLoginSuccess,
  onStaffLoginSuccess,
}: HomeProps) {
  const [role, setRole] = useState<LoginRole>('resident')
  const [email, setEmail] = useState('')
  const [password, setPassword] = useState('')
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [activeSection, setActiveSection] = useState<'home' | 'about' | 'contact'>('home')
  
  const homeRef = useRef<HTMLDivElement>(null)
  const aboutRef = useRef<HTMLElement>(null)
  const contactRef = useRef<HTMLElement>(null)

  const scrollToSection = (section: 'home' | 'about' | 'contact') => {
    const ref = section === 'home' ? homeRef : section === 'about' ? aboutRef : contactRef
    if (ref.current) {
      const headerOffset = 80
      const elementPosition = ref.current.getBoundingClientRect().top
      const offsetPosition = elementPosition + window.pageYOffset - headerOffset

      window.scrollTo({
        top: offsetPosition,
        behavior: 'smooth',
      })
    }
  }

  useEffect(() => {
    // Check for hash on mount and scroll to section
    const hash = window.location.hash.replace('#', '')
    if (hash === 'about' || hash === 'contact') {
      setTimeout(() => {
        scrollToSection(hash as 'about' | 'contact')
      }, 100)
    }

    const handleScroll = () => {
      const scrollPosition = window.scrollY + 150 // Offset for sticky header

      if (contactRef.current && aboutRef.current && homeRef.current) {
        const contactTop = contactRef.current.offsetTop
        const aboutTop = aboutRef.current.offsetTop
        const homeTop = homeRef.current.offsetTop

        if (scrollPosition >= contactTop) {
          setActiveSection('contact')
        } else if (scrollPosition >= aboutTop) {
          setActiveSection('about')
        } else if (scrollPosition >= homeTop) {
          setActiveSection('home')
        }
      }
    }

    // Check on mount
    handleScroll()
    
    window.addEventListener('scroll', handleScroll, { passive: true })
    return () => window.removeEventListener('scroll', handleScroll)
  }, [])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)

    setSubmitting(true)
    try {
      const endpoint =
        role === 'resident'
          ? '/api/residents/login'
          : role === 'staff'
            ? '/api/staff/login'
            : '/api/admin/login'
      const response = await fetch(`${API_BASE_URL}${endpoint}`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({ email, password }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        if (data && data.message) {
          throw new Error(data.message)
        }
        throw new Error('Login failed. Please try again.')
      }

      const payload = await response.json()

      if (role === 'resident') {
        onResidentLoginSuccess(payload as ResidentUser)
      } else if (role === 'staff') {
        onStaffLoginSuccess(payload as StaffUser)
      } else {
        onAdminLoginSuccess(payload as AdminUser)
      }
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="home-page" style={{ backgroundImage: `url(${casinglotImage})` }}>
      <Header 
        onGoHome={() => scrollToSection('home')}
        onGoAbout={() => scrollToSection('about')}
        onGoContact={() => scrollToSection('contact')}
        activeSection={activeSection}
      />

      <main className="home" ref={homeRef} id="home">
        <section className="home__hero">
          <h1>Casinglot Document & Certificate Portal</h1>
          <p className="home__subtitle">
            Request documents, manage certifications, and keep residents updated from one place.
          </p>
          <div className="home__hero-box">
            <ul>
              <li>Track request status in real-time</li>
              <li>Secure staff management tools</li>
              <li>Admin oversight for all barangay activities</li>
            </ul>
            <div className="home__stats">
              <div className="home__stat">
                <span className="home__stat-number">24/7</span>
                <span className="home__stat-label">Online access</span>
              </div>
              <div className="home__stat">
                <span className="home__stat-number">5 min</span>
                <span className="home__stat-label">Avg. approval review</span>
              </div>
              <div className="home__stat">
                <span className="home__stat-number">Secured</span>
                <span className="home__stat-label">Data protection</span>
              </div>
            </div>
            <div className="home__cta">
              <button type="button" onClick={() => setRole('resident')}>
                Start a request
              </button>
              <button
                type="button"
                className="home__cta-secondary"
                onClick={() => setRole('admin')}
              >
                Admin access
              </button>
            </div>
          </div>
        </section>

        <section className="home__auth">
          <div className="auth__tabs">
            {(['resident', 'staff', 'admin'] as LoginRole[]).map((option) => (
              <button
                key={option}
                className={role === option ? 'active' : ''}
                onClick={() => setRole(option)}
                type="button"
              >
                {roleTitles[option].replace(' Login', '')}
              </button>
            ))}
          </div>

          <form className="auth__form" onSubmit={handleSubmit}>
            <h2>{roleTitles[role]}</h2>
            <label>
              Email
              <input
                type="email"
                placeholder="you@email.com"
                required
                value={email}
                onChange={(e) => setEmail(e.target.value)}
              />
            </label>
            <label>
              Password
              <input
                type="password"
                placeholder="••••••••"
                required
                value={password}
                onChange={(e) => setPassword(e.target.value)}
              />
            </label>
            {error && <p className="auth__error">{error}</p>}
            <button type="submit" disabled={submitting}>
              {submitting ? 'Signing in...' : 'Sign In'}
            </button>
            {role === 'resident' && (
              <p className="auth__register-hint">
                No account?{' '}
                <button
                  type="button"
                  className="auth__register-link"
                  onClick={onRegisterClick}
                >
                  Register here
                </button>
              </p>
            )}
          </form>
        </section>
      </main>

      <section className="home__about" ref={aboutRef} id="about" style={{ backgroundImage: `url(${casinglotImage})` }}>
        <div className="home__about-container">
          <div className="home__about-content">
            <p className="home__about-eyebrow">About Us</p>
            <h2>Barangay Casinglot Document Management System</h2>
            <p className="home__about-description">
              Our digital platform streamlines document requests and certificate management for residents of Barangay Casinglot, 
              Tagoloan, Misamis Oriental. We provide efficient, secure, and transparent services to serve our community better.
            </p>
            <div className="home__about-features">
              <div className="home__about-feature">
                <div className="home__about-feature-icon">📋</div>
                <h3>Easy Document Requests</h3>
                <p>Submit requests for certificates and clearances online with just a few clicks.</p>
              </div>
              <div className="home__about-feature">
                <div className="home__about-feature-icon">⚡</div>
                <h3>Fast Processing</h3>
                <p>Our staff processes requests efficiently, keeping you updated every step of the way.</p>
              </div>
              <div className="home__about-feature">
                <div className="home__about-feature-icon">🔒</div>
                <h3>Secure & Private</h3>
                <p>Your personal information is protected with industry-standard security measures.</p>
              </div>
              <div className="home__about-feature">
                <div className="home__about-feature-icon">📱</div>
                <h3>24/7 Access</h3>
                <p>Access your requests and track status anytime, anywhere from any device.</p>
              </div>
            </div>
          </div>
        </div>
      </section>

      <section className="home__contact" ref={contactRef} id="contact" style={{ backgroundImage: `url(${casinglotImage})` }}>
        <div className="home__contact-container">
          <div className="home__contact-content">
            <p className="home__contact-eyebrow">Get in Touch</p>
            <h2>Contact Barangay Casinglot</h2>
            <p className="home__contact-description">
              Have questions or need assistance? Reach out to us through the following channels.
            </p>
            <div className="home__contact-info">
              <div className="home__contact-item">
                <div className="home__contact-icon">📍</div>
                <div>
                  <h3>Address</h3>
                  <p>Barangay Casinglot, Tagoloan, Misamis Oriental, Philippines</p>
                </div>
              </div>
              <div className="home__contact-item">
                <div className="home__contact-icon">📞</div>
                <div>
                  <h3>Phone</h3>
                  <p>Contact the barangay office during business hours</p>
                  <p>0963 558 4187</p>
                </div>
              </div>
              <div className="home__contact-item">
                <div className="home__contact-icon">✉️</div>
                <div>
                  <h3>Email</h3>
                  <p>barangay.casinglot@gmail.com</p>
                  <p>For inquiries, please visit the barangay office</p>
                </div>
              </div>
              <div className="home__contact-item">
                <div className="home__contact-icon">🕒</div>
                <div>
                  <h3>Office Hours</h3>
                  <p>Monday - Friday: <br/>8:00 AM - 5:00 PM</p>
                </div>
              </div>
            </div>
          </div>
        </div>
      </section>
    </div>
  )
}
