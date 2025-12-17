import type { FormEvent } from 'react'
import { useState } from 'react'
import Header from '../../components/header'
import type { ResidentUser } from '../../App'
import './resident_settings.css'

const API_BASE_URL = 'http://localhost:8000'

interface ResidentSettingsProps {
  resident: ResidentUser
  onResidentUpdated: (resident: ResidentUser) => void
  onGoDashboard: () => void
  onGoRequest: () => void
  onGoHistory: () => void
  onGoSettings: () => void
  onLogout: () => void
}

export default function ResidentSettings({
  resident,
  onResidentUpdated,
  onGoDashboard,
  onGoRequest,
  onGoHistory,
  onGoSettings,
  onLogout,
}: ResidentSettingsProps) {
  const [profile, setProfile] = useState({
    first_name: resident.first_name,
    middle_name: resident.middle_name ?? '',
    last_name: resident.last_name,
    sex: resident.sex ?? 'male',
    civil_status: resident.civil_status ?? '',
    place_of_birth: resident.place_of_birth ?? '',
    citizenship: resident.citizenship ?? '',
    birthday: resident.birthday,
    zone: resident.zone.toString(),
    phone_number: resident.phone_number,
    email: resident.email,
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
    const sanitizeName = (text: string) => text.replace(/[^A-Za-z\s]/g, '').slice(0, 50)
    const sanitizePhone = (text: string) => text.replace(/[^0-9]/g, '').slice(0, 11)
    const sanitizeZone = (text: string) => text.replace(/[^0-9]/g, '').slice(0, 1)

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
    } else if (field === 'zone') {
      nextValue = sanitizeZone(value)
    }

    setProfile((prev) => ({ ...prev, [field]: nextValue }))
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
      const response = await fetch(`${API_BASE_URL}/api/residents/${resident.id}`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          ...profile,
          zone: Number(profile.zone || resident.zone),
        }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        if (data && data.errors) {
          const firstError = Object.values<string[]>(data.errors)[0][0]
          throw new Error(firstError)
        }
        throw new Error('Failed to update profile.')
      }

      const updated = (await response.json()) as ResidentUser
      onResidentUpdated(updated)
      setProfile((prev) => ({
        ...prev,
        birthday: updated.birthday,
        zone: updated.zone.toString(),
        phone_number: updated.phone_number,
        email: updated.email,
        first_name: updated.first_name,
        middle_name: updated.middle_name ?? '',
        last_name: updated.last_name,
        sex: updated.sex ?? 'male',
        civil_status: updated.civil_status ?? '',
        place_of_birth: updated.place_of_birth ?? '',
        citizenship: updated.citizenship ?? '',
      }))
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
      const response = await fetch(`${API_BASE_URL}/api/residents/${resident.id}/password`, {
        method: 'PUT',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify(passwordForm),
      })

      const data = await response.json().catch(() => null)

      if (!response.ok) {
        if (data && data.message) {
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
    <div className="resident-page">
      <Header
        variant="resident"
        activePage="settings"
        onGoDashboard={onGoDashboard}
        onGoRequest={onGoRequest}
        onGoHistory={onGoHistory}
        onGoSettings={onGoSettings}
        onLogout={onLogout}
      />

      <main className="resident-main">
        <section className="resident-card">
          <h2>Account Settings</h2>
          <p>Update your personal details and manage your account here.</p>

          <form className="resident-settings__form" onSubmit={handleProfileSubmit}>
            <div className="resident-settings__grid">
              <label>
                First Name
                <input
                  type="text"
                  maxLength={50}
                  required
                  value={profile.first_name}
                  onChange={(e) => handleProfileChange('first_name', e.target.value)}
                />
              </label>
              <label>
                Middle Name
                <input
                  type="text"
                  maxLength={50}
                  value={profile.middle_name}
                  onChange={(e) => handleProfileChange('middle_name', e.target.value)}
                />
              </label>
              <label>
                Last Name
                <input
                  type="text"
                  maxLength={50}
                  required
                  value={profile.last_name}
                  onChange={(e) => handleProfileChange('last_name', e.target.value)}
                />
              </label>
            </div>

            <div className="resident-settings__grid">
              <label>
                Sex
                <select
                  value={profile.sex}
                  onChange={(e) => handleProfileChange('sex', e.target.value)}
                >
                  <option value="male">Male</option>
                  <option value="female">Female</option>
                  <option value="other">Other</option>
                </select>
              </label>
              <label>
                Civil Status
                <input
                  type="text"
                  maxLength={30}
                  required
                  value={profile.civil_status}
                  onChange={(e) => handleProfileChange('civil_status', e.target.value)}
                />
              </label>
              <label>
                Place of Birth
                <input
                  type="text"
                  maxLength={255}
                  required
                  value={profile.place_of_birth}
                  onChange={(e) => handleProfileChange('place_of_birth', e.target.value)}
                />
              </label>
              <label>
                Citizenship
                <input
                  type="text"
                  maxLength={100}
                  required
                  value={profile.citizenship}
                  onChange={(e) => handleProfileChange('citizenship', e.target.value)}
                />
              </label>
            </div>

            <div className="resident-settings__grid">
              <label>
                Phone Number
                <input
                  type="tel"
                  maxLength={11}
                  required
                  value={profile.phone_number}
                  onChange={(e) => handleProfileChange('phone_number', e.target.value)}
                />
              </label>
              <label>
                Birthday
                <input
                  type="date"
                  required
                  value={profile.birthday}
                  onChange={(e) => handleProfileChange('birthday', e.target.value)}
                />
              </label>
              <label>
                Zone
                <select value={profile.zone} onChange={(e) => handleProfileChange('zone', e.target.value)} required>
                  {[1, 2, 3, 4, 5, 6, 7].map((zone) => (
                    <option key={zone} value={zone}>
                      {zone === 2 ? 'Zone 2C' : `Zone ${zone}`}
                    </option>
                  ))}
                </select>
              </label>
            <label>
              Age (auto)
              <input type="number" value={resident.age ?? ''} disabled />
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

            {profileError && <p className="resident-settings__error">{profileError}</p>}
            {profileMessage && <p className="resident-settings__success">{profileMessage}</p>}

            <div className="resident-settings__actions">
              <button type="submit" disabled={profileSubmitting}>
                {profileSubmitting ? 'Saving...' : 'Save Changes'}
              </button>
            </div>
          </form>

          <div className="resident-settings__password-section">
            <h3>Change Password</h3>
            <form onSubmit={handlePasswordSubmit} className="resident-settings__password-form">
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

              {passwordError && <p className="resident-settings__error">{passwordError}</p>}
              {passwordMessage && <p className="resident-settings__success">{passwordMessage}</p>}

              <button type="submit" disabled={passwordSubmitting}>
                {passwordSubmitting ? 'Updating...' : 'Update Password'}
              </button>
            </form>
          </div>

          <button type="button" className="resident-settings__logout" onClick={onLogout}>
            Logout
          </button>
        </section>
      </main>
    </div>
  )
}

