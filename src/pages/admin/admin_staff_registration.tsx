import { type ChangeEvent, type FormEvent, useState, useEffect } from 'react'
import type { AdminUser } from '../../App'
import AdminLayout from './admin_layout'
import './admin_staff_registration.css'

const API_BASE_URL = 'http://localhost:8000'

interface AdminStaffRegistrationProps {
  admin: AdminUser
  onGoDashboard: () => void
  onGoSettings: () => void
  onGoAccManagement: () => void
  onGoStaffRegistration: () => void
  onGoDocumentsCreate: () => void
  onGoHistory: () => void
  onLogout: () => void
}

interface StaffFormState {
  first_name: string
  middle_name: string
  last_name: string
  phone_number: string
  email: string
  password: string
  password_confirmation: string
}

const initialForm: StaffFormState = {
  first_name: '',
  middle_name: '',
  last_name: '',
  phone_number: '',
  email: '',
  password: '',
  password_confirmation: '',
}

export default function AdminStaffRegistration({
  admin,
  onGoDashboard,
  onGoSettings,
  onGoAccManagement,
  onGoStaffRegistration,
  onGoDocumentsCreate,
  onGoHistory,
  onLogout,
}: AdminStaffRegistrationProps) {
  const [form, setForm] = useState<StaffFormState>(initialForm)
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [showSuccessModal, setShowSuccessModal] = useState(false)
  const [isFadingOut, setIsFadingOut] = useState(false)

  const handleChange = (event: ChangeEvent<HTMLInputElement>) => {
    const { name, value } = event.target
    const sanitizeName = (text: string) => text.replace(/[^A-Za-z\s]/g, '').slice(0, 255)
    const sanitizePhone = (text: string) => text.replace(/[^0-9]/g, '').slice(0, 11)

    let nextValue = value
    if (name === 'first_name' || name === 'middle_name' || name === 'last_name') {
      nextValue = sanitizeName(value)
    } else if (name === 'phone_number') {
      nextValue = sanitizePhone(value)
    }

    setForm((prev) => ({ ...prev, [name]: nextValue }))
  }

  useEffect(() => {
    if (showSuccessModal) {
      const timer = setTimeout(() => {
        setIsFadingOut(true)
        setTimeout(() => {
          setShowSuccessModal(false)
          setIsFadingOut(false)
        }, 300) // Match fade out animation duration
      }, 3000) // Show modal for 3 seconds

      return () => clearTimeout(timer)
    }
  }, [showSuccessModal])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setSubmitting(true)

    try {
      const response = await fetch(`${API_BASE_URL}/api/admin/staff`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(form),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        if (data?.message) {
          throw new Error(data.message)
        }

        const errors = data?.errors
        if (errors) {
          const firstError = Object.values(errors).flat()[0] as string
          throw new Error(firstError)
        }

        throw new Error('Registration failed. Please try again.')
      }

      setForm(initialForm)
      setShowSuccessModal(true)
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSubmitting(false)
    }
  }

  const handleCloseModal = () => {
    setIsFadingOut(true)
    setTimeout(() => {
      setShowSuccessModal(false)
      setIsFadingOut(false)
    }, 300)
  }

  return (
    <AdminLayout
      activeSection="staff-registration"
      pageTitle="Staff Registration"
      pageSubtitle="Create accounts for staff members who will manage requests"
      onGoDashboard={onGoDashboard}
      onGoSettings={onGoSettings}
      onGoAccManagement={onGoAccManagement}
      onGoStaffRegistration={onGoStaffRegistration}
      onGoDocumentsCreate={onGoDocumentsCreate}
      onGoHistory={onGoHistory}
      onLogout={onLogout}
      adminEmail={admin.email}
    >
      <section className="admin-panel staff-registration">
        <h2>Register a Staff Member</h2>
        <p>Fill out the form below to provision access to the staff console.</p>

        <form className="staff-form" onSubmit={handleSubmit}>
          <div className="staff-form__row">
            <label>
              First Name
              <input
                name="first_name"
                value={form.first_name}
                onChange={handleChange}
                required
                pattern="[A-Za-z\s]+"
                title="Use letters and spaces only"
              />
            </label>
            <label>
              Middle Name
              <input
                name="middle_name"
                value={form.middle_name}
                onChange={handleChange}
                pattern="[A-Za-z\s]*"
                title="Use letters and spaces only"
              />
            </label>
            <label>
              Last Name
              <input
                name="last_name"
                value={form.last_name}
                onChange={handleChange}
                required
                pattern="[A-Za-z\s]+"
                title="Use letters and spaces only"
              />
            </label>
          </div>

          <div className="staff-form__row">
            <label>
              Phone Number
              <input
                type="tel"
                name="phone_number"
                value={form.phone_number}
                onChange={handleChange}
                required
                pattern="\d{11}"
                maxLength={11}
                placeholder="09XXXXXXXXX"
                title="Enter 11-digit number"
              />
            </label>
            <label>
              Email Address
              <input type="email" name="email" value={form.email} onChange={handleChange} required />
            </label>
          </div>

          <div className="staff-form__row">
            <label>
              Password
              <input
                type="password"
                name="password"
                value={form.password}
                onChange={handleChange}
                required
                minLength={8}
              />
            </label>
            <label>
              Confirm Password
              <input
                type="password"
                name="password_confirmation"
                value={form.password_confirmation}
                onChange={handleChange}
                required
              />
            </label>
          </div>

          {error && <p className="staff-form__error">{error}</p>}

          <button type="submit" disabled={submitting}>
            {submitting ? 'Registering...' : 'Register Staff'}
          </button>
        </form>
      </section>

      {showSuccessModal && (
        <div 
          className={`success-modal-overlay ${isFadingOut ? 'fade-out' : 'fade-in'}`}
          onClick={handleCloseModal}
        >
          <div 
            className={`success-modal ${isFadingOut ? 'fade-out' : 'fade-in'}`}
            onClick={(e) => e.stopPropagation()}
          >
            <div className="success-modal__icon">
              <svg width="48" height="48" viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2" strokeLinecap="round" strokeLinejoin="round">
                <path d="M22 11.08V12a10 10 0 1 1-5.93-9.14"></path>
                <polyline points="22 4 12 14.01 9 11.01"></polyline>
              </svg>
            </div>
            <h3>Staff Account Successfully Created</h3>
            <p>The staff account has been registered and is ready to use.</p>
            <button 
              type="button" 
              className="success-modal__close"
              onClick={handleCloseModal}
            >
              Close
            </button>
          </div>
        </div>
      )}
    </AdminLayout>
  )
}

