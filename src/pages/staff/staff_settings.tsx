import { type FormEvent, useState } from 'react'
import Header from '../../components/header'
import type { StaffUser } from '../../App'
import './staff_base.css'
import './staff_settings.css'

const API_BASE_URL = 'http://localhost:8000'

interface StaffSettingsProps {
  staff: StaffUser
  onStaffUpdated: (staff: StaffUser) => void
  onGoDashboard: () => void
  onGoDocuments: () => void
  onGoTodo: () => void
  onGoToClaim: () => void
  onGoHistory: () => void
  onGoDocumentsCreate: () => void
  onGoSettings: () => void
  onLogout: () => void
}

export default function StaffSettings({
  staff,
  onStaffUpdated,
  onGoDashboard,
  onGoDocuments,
  onGoTodo,
  onGoToClaim,
  onGoHistory,
  onGoDocumentsCreate,
  onGoSettings,
  onLogout,
}: StaffSettingsProps) {
  const [profile, setProfile] = useState({
    first_name: staff.first_name,
    middle_name: staff.middle_name ?? '',
    last_name: staff.last_name,
    phone_number: staff.phone_number,
    email: staff.email,
  })
  const [profileSubmitting, setProfileSubmitting] = useState(false)
  const [profileMessage, setProfileMessage] = useState<string | null>(null)
  const [profileError, setProfileError] = useState<string | null>(null)

  const [passwordForm, setPasswordForm] = useState({
    current_password: '',
    password: '',
    password_confirmation: '',
  })
  const [passwordSubmitting, setPasswordSubmitting] = useState(false)
  const [passwordMessage, setPasswordMessage] = useState<string | null>(null)
  const [passwordError, setPasswordError] = useState<string | null>(null)

  const handleProfileChange = (field: keyof typeof profile, value: string) => {
    setProfile((prev) => ({ ...prev, [field]: value }))
  }

  const handlePasswordChange = (field: keyof typeof passwordForm, value: string) => {
    setPasswordForm((prev) => ({ ...prev, [field]: value }))
  }

  const handleProfileSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setProfileMessage(null)
    setProfileError(null)
    setProfileSubmitting(true)

    try {
      const response = await fetch(`${API_BASE_URL}/api/staff/${staff.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(profile),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        if (data?.errors) {
          const firstError = Object.values<string[]>(data.errors)[0][0]
          throw new Error(firstError)
        }
        throw new Error('Failed to update profile.')
      }

      const updated = (await response.json()) as StaffUser
      onStaffUpdated(updated)
      setProfileMessage('Profile updated successfully.')
    } catch (err) {
      setProfileError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setProfileSubmitting(false)
    }
  }

  const handlePasswordSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setPasswordMessage(null)
    setPasswordError(null)

    if (passwordForm.password !== passwordForm.password_confirmation) {
      setPasswordError('New passwords do not match.')
      return
    }

    setPasswordSubmitting(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/staff/${staff.id}/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(passwordForm),
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        if (data?.message) {
          throw new Error(data.message)
        }
        throw new Error('Failed to update password.')
      }

      setPasswordMessage(data?.message ?? 'Password updated successfully.')
      setPasswordForm({
        current_password: '',
        password: '',
        password_confirmation: '',
      })
    } catch (err) {
      setPasswordError(err instanceof Error ? err.message : 'Something went wrong.')
    } finally {
      setPasswordSubmitting(false)
    }
  }

  return (
    <div className="staff-page">
      <Header
        variant="staff"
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
        <section className="staff-card">
          <h2>Account Settings</h2>
          <p>Edit your profile or update your password.</p>

          <form className="staff-settings__form" onSubmit={handleProfileSubmit}>
            <div className="staff-settings__grid">
              <label>
                First Name
                <input
                  type="text"
                  required
                  value={profile.first_name}
                  onChange={(e) => handleProfileChange('first_name', e.target.value)}
                />
              </label>
              <label>
                Middle Name
                <input
                  type="text"
                  value={profile.middle_name}
                  onChange={(e) => handleProfileChange('middle_name', e.target.value)}
                />
              </label>
              <label>
                Last Name
                <input
                  type="text"
                  required
                  value={profile.last_name}
                  onChange={(e) => handleProfileChange('last_name', e.target.value)}
                />
              </label>
            </div>

            <div className="staff-settings__grid">
              <label>
                Phone Number
                <input
                  type="tel"
                  required
                  value={profile.phone_number}
                  onChange={(e) => handleProfileChange('phone_number', e.target.value)}
                />
              </label>
              <label>
                Email Address
                <input
                  type="email"
                  required
                  value={profile.email}
                  onChange={(e) => handleProfileChange('email', e.target.value)}
                />
              </label>
            </div>

            {profileError && <p className="staff-settings__error">{profileError}</p>}
            {profileMessage && <p className="staff-settings__success">{profileMessage}</p>}

            <div className="staff-settings__actions">
              <button type="submit" disabled={profileSubmitting}>
                {profileSubmitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>

          <div className="staff-settings__password-section">
            <h3>Change Password</h3>
            <form onSubmit={handlePasswordSubmit} className="staff-settings__password-form">
              <label>
                Current Password
                <input
                  type="password"
                  required
                  value={passwordForm.current_password}
                  onChange={(e) => handlePasswordChange('current_password', e.target.value)}
                />
              </label>
              <label>
                New Password
                <input
                  type="password"
                  required
                  value={passwordForm.password}
                  onChange={(e) => handlePasswordChange('password', e.target.value)}
                />
              </label>
              <label>
                Confirm New Password
                <input
                  type="password"
                  required
                  value={passwordForm.password_confirmation}
                  onChange={(e) => handlePasswordChange('password_confirmation', e.target.value)}
                />
              </label>

              {passwordError && <p className="staff-settings__error">{passwordError}</p>}
              {passwordMessage && <p className="staff-settings__success">{passwordMessage}</p>}

              <button type="submit" disabled={passwordSubmitting}>
                {passwordSubmitting ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>

          <button type="button" className="staff-settings__logout" onClick={onLogout}>
            Logout
          </button>
        </section>
      </main>
    </div>
  )
}

