import type { FormEvent } from 'react'
import { useState } from 'react'
import Header from '../components/header'
import casinglotImage from '../assets/images/casinglot.jpeg'
import './register.css'

interface RegisterProps {
  onBackToLogin: () => void
  onGoHome?: () => void
  onGoAbout?: () => void
  onGoContact?: () => void
  onResidentLoginSuccess?: (resident: {
    id: number
    first_name: string
    middle_name: string | null
    last_name: string
    sex?: string | null
    civil_status?: string | null
    place_of_birth?: string | null
    birthday: string
    age: number | null
    zone: number
    phone_number: string
    email: string
  }) => void
}

const API_BASE_URL = 'http://localhost:8000'

export default function Register({ onBackToLogin, onGoHome, onGoAbout, onGoContact, onResidentLoginSuccess }: RegisterProps) {
  const [submitting, setSubmitting] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const [success, setSuccess] = useState(false)
  const [form, setForm] = useState({
    first_name: '',
    middle_name: '',
    last_name: '',
    sex: 'male',
    civil_status: '',
    place_of_birth: '',
    citizenship: '',
    birthday: '',
    zone: '1',
    phone_number: '',
    email: '',
    password: '',
    password_confirmation: '',
  })

  const handleChange = (field: keyof typeof form, value: string) => {
    const sanitizeName = (text: string) => text.replace(/[^A-Za-z\s]/g, '').slice(0, 50)
    const sanitizePhone = (text: string) => text.replace(/[^0-9]/g, '').slice(0, 11)
    const sanitizePassword = (text: string) => text.slice(0, 50)

    let nextValue = value
    if (field === 'first_name' || field === 'middle_name' || field === 'last_name') {
      nextValue = sanitizeName(value)
    } else if (field === 'civil_status') {
      nextValue = value.slice(0, 30)
    } else if (field === 'place_of_birth') {
      nextValue = value.slice(0, 255)
    } else if (field === 'citizenship') {
      nextValue = value.slice(0, 100)
    } else if (field === 'phone_number') {
      nextValue = sanitizePhone(value)
    } else if (field === 'birthday') {
      nextValue = value
    } else if (field === 'password' || field === 'password_confirmation') {
      nextValue = sanitizePassword(value)
    } else if (field === 'zone') {
      // Zone can now be a string like "1a", "2b", "7 camp1", etc.
      nextValue = value
    }

    setForm((prev) => ({ ...prev, [field]: nextValue }))
  }

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setError(null)
    setSuccess(false)

    if (form.password !== form.password_confirmation) {
      setError('Passwords do not match.')
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/residents`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          first_name: form.first_name,
          middle_name: form.middle_name || null,
          last_name: form.last_name,
          sex: form.sex,
          civil_status: form.civil_status,
          place_of_birth: form.place_of_birth,
          citizenship: form.citizenship,
          birthday: form.birthday,
          zone: Number(form.zone || '1'),
          phone_number: form.phone_number,
          email: form.email,
          password: form.password,
        }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        if (data && data.errors) {
          const firstError = Object.values<string[]>(data.errors)[0][0]
          throw new Error(firstError)
        }
        if (data && data.message) {
          throw new Error(data.message)
        }
        throw new Error(`Registration failed (${response.status}). Please check if database migrations are run.`)
      }

      // Automatically log in the user after successful registration
      try {
        const loginResponse = await fetch(`${API_BASE_URL}/api/residents/login`, {
          method: 'POST',
          headers: {
            'Content-Type': 'application/json',
            Accept: 'application/json',
          },
          body: JSON.stringify({
            email: form.email,
            password: form.password,
          }),
        })

        if (loginResponse.ok) {
          const residentData = await loginResponse.json()
          if (onResidentLoginSuccess) {
            onResidentLoginSuccess(residentData)
            return // Exit early, user will be redirected to dashboard
          }
        }
      } catch (loginErr) {
        // If auto-login fails, just show success message
        console.warn('Auto-login failed after registration:', loginErr)
      }

      setSuccess(true)
      setForm({
        first_name: '',
        middle_name: '',
        last_name: '',
        sex: 'male',
        civil_status: '',
        place_of_birth: '',
        citizenship: '',
        birthday: '',
        zone: '1',
        phone_number: '',
        email: '',
        password: '',
        password_confirmation: '',
      })
    } catch (err) {
      setError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="register-page" style={{ backgroundImage: `url(${casinglotImage})` }}>
      <Header 
        variant="public"
        onGoHome={onGoHome}
        onGoAbout={onGoAbout}
        onGoContact={onGoContact}
      />

      <main className="register">
        <section className="register__card">
          <header className="register__header">
            <h2>Casinglot Resident Registration</h2>
            <p>Fill in the details below to create a resident account.</p>
          </header>

          <form className="register__form" onSubmit={handleSubmit}>
            <div className="register__grid register__grid--triple">
              <label>
                First Name
                <input
                  type="text"
                  placeholder="Juan"
                  maxLength={50}
                  required
                  value={form.first_name}
                  onChange={(e) => handleChange('first_name', e.target.value)}
                />
              </label>
              <label>
                Middle Name
                <input
                  type="text"
                  placeholder="Reyes"
                  maxLength={50}
                  value={form.middle_name}
                  onChange={(e) => handleChange('middle_name', e.target.value)}
                />
              </label>
              <label>
                Last Name
                <input
                  type="text"
                  placeholder="Dela Cruz"
                  maxLength={50}
                  required
                  value={form.last_name}
                  onChange={(e) => handleChange('last_name', e.target.value)}
                />
              </label>
            </div>

            <div className="register__grid register__grid--triple">
              <label>
                Sex
                <select value={form.sex} onChange={(e) => handleChange('sex', e.target.value)}>
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <label>
                Civil Status
                <select value={form.civil_status} onChange={(e) => handleChange('civil_status', e.target.value)} required>
                  <option value="">Select Civil Status</option>
                  <option value="Single">Single</option>
                  <option value="Married">Married</option>
                  <option value="Divorced">Divorced</option>
                  <option value="Widowed">Widowed</option>
                  <option value="Separated">Separated</option>
                </select>
              </label>
              <label>
                Place of Birth
                <input
                  type="text"
                  placeholder="City, Province"
                  maxLength={255}
                  value={form.place_of_birth}
                  onChange={(e) => handleChange('place_of_birth', e.target.value)}
                  required
                />
              </label>
              <label>
                Citizenship
                <input
                  type="text"
                  placeholder="e.g. Filipino"
                  maxLength={100}
                  value={form.citizenship}
                  onChange={(e) => handleChange('citizenship', e.target.value)}
                  required
                />
              </label>
            </div>

            <div className="register__grid register__grid--contact">
              <label>
                Phone Number
                <input
                  type="tel"
                  placeholder="09XX XXX XXXX"
                  maxLength={11}
                  required
                  value={form.phone_number}
                  onChange={(e) => handleChange('phone_number', e.target.value)}
                />
              </label>
              <label>
                Birthday
                <input
                  type="date"
                  required
                  value={form.birthday}
                  onChange={(e) => handleChange('birthday', e.target.value)}
                />
              </label>
            </div>

            <div className="register__grid">
              <label>
                Zone
                <select value={form.zone} onChange={(e) => handleChange('zone', e.target.value)} required>
                  {[1, 2, 3, 4, 5, 6, 7].map((zone) => (
                    <option key={zone} value={zone}>
                      Zone {zone}
                    </option>
                  ))}
                </select>
              </label>
            </div>

            <label>
              Email Address
              <input
                type="email"
                placeholder="you@email.com"
                required
                value={form.email}
                onChange={(e) => handleChange('email', e.target.value)}
              />
            </label>

            <label>
              Password
              <input
                type="password"
                placeholder="Create a password"
                  maxLength={50}
                required
                value={form.password}
                onChange={(e) => handleChange('password', e.target.value)}
              />
            </label>

            <label>
              Confirm Password
              <input
                type="password"
                placeholder="Repeat your password"
                  maxLength={50}
                required
                value={form.password_confirmation}
                onChange={(e) => handleChange('password_confirmation', e.target.value)}
              />
            </label>

            {error && <p className="register__error">{error}</p>}
            {success && <p className="register__success">Resident registered successfully.</p>}

            <div className="register__actions">
              <button type="button" className="register__secondary" onClick={onBackToLogin}>
                Back to Login
              </button>
              <button type="submit" className="register__primary" disabled={submitting}>
                {submitting ? 'Creating...' : 'Create Account'}
              </button>
            </div>
          </form>
        </section>
      </main>
    </div>
  )
}
