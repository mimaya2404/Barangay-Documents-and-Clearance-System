import type { FormEvent } from 'react'
import { useCallback, useEffect, useMemo, useState } from 'react'
import Header from '../../components/header'
import type { ResidentUser } from '../../App'
import ResidentReqStatus from './resident_req_status'
import type { RequestRecord } from '../../types/requests'
import './resident_request.css'

const API_BASE_URL = 'http://localhost:8000'

interface ResidentRequestProps {
  resident: ResidentUser
  onGoDashboard: () => void
  onGoRequest: () => void
  onGoHistory: () => void
  onGoSettings: () => void
  onLogout: () => void
}

interface DocumentTemplate {
  id: number
  name: string
  slug: string
  description: string | null
  price: number
  disabled?: boolean
}

export default function ResidentRequest({
  resident,
  onGoDashboard,
  onGoRequest,
  onGoHistory,
  onGoSettings,
  onLogout,
}: ResidentRequestProps) {
  const registeredName = useMemo(() => {
    return [resident.first_name, resident.middle_name, resident.last_name].filter(Boolean).join(' ')
  }, [resident])

  const [requesterName, setRequesterName] = useState(registeredName)
  const [purpose, setPurpose] = useState('')
  const [quantity, setQuantity] = useState(1)
  const [submitting, setSubmitting] = useState(false)
  const [submitMessage, setSubmitMessage] = useState<string | null>(null)
  const [submitError, setSubmitError] = useState<string | null>(null)
  const [documents, setDocuments] = useState<DocumentTemplate[]>([])
  const [selectedDocumentId, setSelectedDocumentId] = useState<number | null>(null)
  const [docsLoading, setDocsLoading] = useState(true)
  const [docsError, setDocsError] = useState<string | null>(null)

  const [requests, setRequests] = useState<RequestRecord[]>([])
  const [requestError, setRequestError] = useState<string | null>(null)
  const [requestsLoading, setRequestsLoading] = useState(true)

  const loadRequests = useCallback(async () => {
    setRequestError(null)
    setRequestsLoading(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/residents/${resident.id}/requests`, {
        headers: {
          Accept: 'application/json',
        },
      })

      if (!response.ok) {
        throw new Error('Unable to load your requests right now.')
      }

      const data = (await response.json()) as RequestRecord[]
      setRequests(data)
    } catch (err) {
      setRequestError(err instanceof Error ? err.message : 'Unable to load your requests right now.')
    } finally {
      setRequestsLoading(false)
    }
  }, [resident.id])

  useEffect(() => {
    loadRequests()
  }, [loadRequests])

  useEffect(() => {
    setRequesterName(registeredName)
  }, [registeredName])

  useEffect(() => {
    const fetchDocuments = async () => {
      setDocsError(null)
      setDocsLoading(true)
      try {
        const response = await fetch(`${API_BASE_URL}/api/documents`)
        if (!response.ok) {
          throw new Error('Unable to load documents right now.')
        }
        const data = (await response.json()) as DocumentTemplate[]
        // Filter out disabled templates so residents can't request them
        const active = data.filter((d) => !d.disabled)
        setDocuments(active)
        if (active.length > 0) {
          setSelectedDocumentId(active[0].id)
        }
      } catch (err) {
        setDocsError(err instanceof Error ? err.message : 'Unable to load documents right now.')
      } finally {
        setDocsLoading(false)
      }
    }

    fetchDocuments()
  }, [])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    setSubmitMessage(null)
    setSubmitError(null)

    if (!selectedDocumentId) {
      setSubmitError('Please choose a document to request.')
      return
    }

    if (requesterName.trim().length === 0) {
      setSubmitError('Please provide the name that should appear on the document.')
      return
    }

    setSubmitting(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/requests`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/json',
        },
        body: JSON.stringify({
          resident_id: resident.id,
          document_id: selectedDocumentId,
          requester_name: requesterName.trim(),
          purpose: purpose.trim(),
          quantity,
        }),
      })

      if (!response.ok) {
        const data = await response.json().catch(() => null)
        if (data?.errors) {
          const firstError = Object.values<string[]>(data.errors)[0][0]
          throw new Error(firstError)
        }
        if (data?.message) {
          throw new Error(data.message)
        }
        throw new Error('Unable to submit your request. Please try again.')
      }

      setSubmitMessage('Request submitted! We will notify you once it is processed.')
      setRequesterName(registeredName)
      setPurpose('')
      setQuantity(1)
      await loadRequests()
    } catch (err) {
      setSubmitError(err instanceof Error ? err.message : 'Unable to submit your request.')
    } finally {
      setSubmitting(false)
    }
  }

  return (
    <div className="resident-page">
      <Header
        variant="resident"
        activePage="request"
        onGoDashboard={onGoDashboard}
        onGoRequest={onGoRequest}
        onGoHistory={onGoHistory}
        onGoSettings={onGoSettings}
        onLogout={onLogout}
      />

      <main className="resident-main">
        <section className="resident-card resident-request">
          <header className="resident-request__header">
            <div>
              <p>Submit a request</p>
              <h2>Which document do you need?</h2>
            </div>
          </header>

          <form className="resident-request__form" onSubmit={handleSubmit}>
            {docsLoading ? (
              <p className="resident-request__info">Loading documents…</p>
            ) : docsError ? (
              <p className="resident-request__error">{docsError}</p>
            ) : documents.length === 0 ? (
              <p className="resident-request__info">No documents available right now.</p>
            ) : (
              <>
                <label>
                  Select document
                  <select
                    value={selectedDocumentId ?? ''}
                    onChange={(e) => setSelectedDocumentId(Number(e.target.value))}
                    required
                  >
                    {documents.map((doc) => (
                      <option key={doc.id} value={doc.id}>
                        {doc.name}
                      </option>
                    ))}
                  </select>
                  {selectedDocumentId && (
                    <>
                      {documents.find((doc) => doc.id === selectedDocumentId)?.description && (
                        <p className="resident-request__info">
                          {documents.find((doc) => doc.id === selectedDocumentId)?.description}
                        </p>
                      )}
                      {documents.find((doc) => doc.id === selectedDocumentId) && (() => {
                        const selectedDoc = documents.find((doc) => doc.id === selectedDocumentId)
                        const price = selectedDoc?.price ?? 0
                        const numPrice = typeof price === 'string' ? parseFloat(price) : (typeof price === 'number' ? price : 0)
                        const formattedPrice = isNaN(numPrice) ? '0.00' : numPrice.toFixed(2)
                        return (
                          <p className="resident-request__price">
                            Prepare {formattedPrice} Pesos
                          </p>
                        )
                      })()}
                    </>
                  )}
                </label>

                <label>
                  Quantity (number of copies)
                  <input
                    type="number"
                    min={1}
                    max={10}
                    value={quantity}
                    onChange={(e) => setQuantity(Number(e.target.value))}
                    required
                  />
                </label>

                <label>
                  Name to appear on the document
                  <div className="resident-request__name-field">
                    <input
                      type="text"
                      placeholder="Full name"
                      value={requesterName}
                      onChange={(e) => setRequesterName(e.target.value)}
                      required
                    />
                    <button type="button" onClick={() => setRequesterName(registeredName)}>
                      Use my registered name
                    </button>
                  </div>
                </label>

                <label>
                  Purpose
                  <input
                    type="text"
                    placeholder="e.g. Job application, scholarship, travel requirements"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    required
                  />
                </label>
              </>
            )}

            {submitError && <p className="resident-request__error">{submitError}</p>}
            {submitMessage && <p className="resident-request__success">{submitMessage}</p>}

            <div className="resident-request__actions">
              <button type="submit" disabled={submitting || docsLoading || documents.length === 0}>
                {submitting ? 'Submitting...' : 'Send request'}
              </button>
            </div>
          </form>
        </section>

        <section className="resident-card resident-status">
          <header className="resident-request__header">
            <div>
              <p>Status updates</p>
              <h2>Track your recent requests</h2>
            </div>
          </header>

          <ResidentReqStatus
            requests={requests}
            loading={requestsLoading}
            error={requestError}
            onRetry={loadRequests}
          />
        </section>
      </main>
    </div>
  )
}

