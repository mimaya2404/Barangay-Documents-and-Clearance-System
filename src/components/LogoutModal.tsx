import './LogoutModal.css'

interface LogoutModalProps {
  isOpen: boolean
  message?: string
  onConfirm: () => void
  onCancel: () => void
}

export default function LogoutModal({ isOpen, message = 'Are you sure you want to log out?', onConfirm, onCancel }: LogoutModalProps) {
  if (!isOpen) return null

  return (
    <div className="logout-modal-overlay" onClick={onCancel}>
      <div className="logout-modal" onClick={(e) => e.stopPropagation()}>
        <div className="logout-modal__header">
          <h3>Confirm Logout</h3>
        </div>
        <div className="logout-modal__body">
          <p>{message}</p>
        </div>
        <div className="logout-modal__footer">
          <button type="button" className="logout-modal__cancel" onClick={onCancel}>
            Cancel
          </button>
          <button type="button" className="logout-modal__confirm" onClick={onConfirm}>
            Logout
          </button>
        </div>
      </div>
    </div>
  )
}

