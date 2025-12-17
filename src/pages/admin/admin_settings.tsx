import type { AdminUser } from '../../App'
import AdminLayout from './admin_layout'
import './admin_settings.css'

interface AdminSettingsProps {
  admin: AdminUser
  onGoDashboard: () => void
  onGoSettings: () => void
  onGoAccManagement: () => void
  onGoStaffRegistration: () => void
  onGoDocumentsCreate: () => void
  onGoHistory: () => void
  onLogout: () => void
}

export default function AdminSettings({
  admin,
  onGoDashboard,
  onGoSettings,
  onGoAccManagement,
  onGoStaffRegistration,
  onGoDocumentsCreate,
  onGoHistory,
  onLogout,
}: AdminSettingsProps) {
  return (
    <AdminLayout
      adminEmail={admin.email}
      activeSection="settings"
      pageTitle="System Settings"
      pageSubtitle="Control portal behavior and security"
      onGoDashboard={onGoDashboard}
      onGoSettings={onGoSettings}
      onGoAccManagement={onGoAccManagement}
      onGoStaffRegistration={onGoStaffRegistration}
      onGoDocumentsCreate={onGoDocumentsCreate}
      onGoHistory={onGoHistory}
      onLogout={onLogout}
    >
      <section className="admin-panel">
        <h2>Update Admin Password</h2>
        <p>Keep the default password secure by rotating it regularly.</p>
        <form
          className="admin-form"
          onSubmit={(event) => {
            event.preventDefault()
            alert('Password update wiring will be implemented later.')
          }}
        >
          <label>
            Current Password
            <input type="password" placeholder="••••••••" required />
          </label>
          <label>
            New Password
            <input type="password" placeholder="Use 8+ characters" required />
          </label>
          <label>
            Confirm New Password
            <input type="password" placeholder="Repeat new password" required />
          </label>
          <button type="submit">Save Changes</button>
        </form>
      </section>

      <section className="admin-panel admin-alerts">
        <h2>Notification Preferences</h2>
        <p>Choose which system events should send alerts to the admin email.</p>
        <div className="admin-alerts__grid">
          <label>
            <input type="checkbox" defaultChecked />
            New document request submitted
          </label>
          <label>
            <input type="checkbox" defaultChecked />
            Staff uploads supporting files
          </label>
          <label>
            <input type="checkbox" />
            Resident feedback received
          </label>
          <label>
            <input type="checkbox" defaultChecked />
            Failed login attempts
          </label>
        </div>
      </section>
    </AdminLayout>
  )
}


