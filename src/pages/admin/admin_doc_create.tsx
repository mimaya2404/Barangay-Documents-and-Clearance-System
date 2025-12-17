import { useEffect, useState } from 'react'
import type { AdminUser } from '../../App'
import Header from '../../components/header'
import './admin_doc_create.css'

const API_BASE_URL = 'http://localhost:8000'

interface AdminDocCreateProps {
  admin: AdminUser
  onGoDashboard: () => void
  onGoSettings: () => void
  onGoAccManagement: () => void
  onGoStaffRegistration: () => void
  onGoDocumentsCreate: () => void
  onGoHistory: () => void
  onLogout: () => void
}

type TemplateCategory = 'certificate' | 'clearance' | 'custom'

export default function AdminDocCreate({
  admin,
  onGoDashboard,
  onGoSettings,
  onGoAccManagement,
  onGoStaffRegistration,
  onGoDocumentsCreate,
  onGoHistory,
  onLogout,
}: AdminDocCreateProps) {
  const [form, setForm] = useState({
    name: '',
    category: 'certificate' as TemplateCategory,
    description: '',
    price: 0,
    boldPlaceholders: false,
  })
  const [importStatus, setImportStatus] = useState<string | null>(null)
  const [docxFile, setDocxFile] = useState<File | null>(null)
  const [importing, setImporting] = useState(false)
  const [importedHtmlPreview, setImportedHtmlPreview] = useState<string | null>(null)

  const [documents, setDocuments] = useState<Array<{ id: number; name: string; category?: string | null; price?: number | null; disabled?: boolean }>>([])
  const [loadingDocs, setLoadingDocs] = useState(false)
  const [docsStatus, setDocsStatus] = useState<string | null>(null)

  useEffect(() => {
    fetchDocuments()
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [])

  async function fetchDocuments() {
    setLoadingDocs(true)
    setDocsStatus(null)
    try {
      const res = await fetch(`${API_BASE_URL}/api/documents`)
      if (!res.ok) throw new Error('Failed to fetch documents')
      const data = await res.json()
      setDocuments(data)
    } catch (err) {
      setDocsStatus(err instanceof Error ? err.message : 'Failed to load documents')
    } finally {
      setLoadingDocs(false)
    }
  }

  async function deleteDocument(id: number, name: string) {
    // Use built-in browser confirmation
    const ok = window.confirm(`Are you sure you want to delete the document "${name}"? This action cannot be undone.`)
    if (!ok) return

    try {
      const res = await fetch(`${API_BASE_URL}/api/documents/${id}`, { method: 'DELETE' })
      if (!res.ok) throw new Error('Failed to delete document')
      setDocsStatus('Document deleted')
      fetchDocuments()
    } catch (err) {
      setDocsStatus(err instanceof Error ? err.message : 'Failed to delete document')
    }
  }

  async function toggleDisableDocument(id: number, currentlyDisabled?: boolean) {
    try {
      const action = currentlyDisabled ? 'enable' : 'disable'
      const res = await fetch(`${API_BASE_URL}/api/documents/${id}/${action}`, { method: 'PUT' })
      if (!res.ok) throw new Error('Failed to update document status')
      setDocsStatus(currentlyDisabled ? 'Document enabled' : 'Document disabled')
      fetchDocuments()
    } catch (err) {
      setDocsStatus(err instanceof Error ? err.message : 'Failed to update document')
    }
  }

  const handleImportDocx = async () => {
    setImportStatus(null)
    setImportedHtmlPreview(null)

    if (!docxFile) {
      setImportStatus('Select a .docx file to import.')
      return
    }

    if (!form.name.trim()) {
      setImportStatus('Add a document name before importing.')
      return
    }

    const formData = new FormData()
    formData.append('docx_file', docxFile)
    formData.append('name', form.name.trim())
    formData.append('category', form.category)
    formData.append('description', form.description)
    formData.append('price', String(form.price))
    formData.append('created_by', String(admin.id))
    formData.append('bold_placeholders', String(form.boldPlaceholders ? 1 : 0))

    setImporting(true)
    try {
      const response = await fetch(`${API_BASE_URL}/api/documents/import`, {
        method: 'POST',
        body: formData,
      })

      if (!response.ok) {
        const error = await response.json().catch(() => null)
        const detail = error?.error ? ` Details: ${error.error}` : ''
        throw new Error((error?.message || 'Unable to import the Word file.') + detail)
      }

      const saved = await response.json() as { template_html?: string }
      setImportStatus('Word template imported and saved. Staff can now use it.')
      if (saved?.template_html) {
        setImportedHtmlPreview(saved.template_html)
      }
      setDocxFile(null)
    } catch (error) {
      setImportStatus(error instanceof Error ? error.message : 'Failed to import Word template.')
    } finally {
      setImporting(false)
    }
  }

  const handleReset = () => {
    setForm({
      name: '',
      category: 'certificate',
      description: '',
      price: 0,
      boldPlaceholders: false,
    })
    setDocxFile(null)
    setImportedHtmlPreview(null)
    setImportStatus(null)
  }

  return (
    <div className="doc-create-page">
      <Header
        variant="admin"
        activePage="documents"
        onGoDashboard={onGoDashboard}
        onGoSettings={onGoSettings}
        onGoAccManagement={onGoAccManagement}
        onGoStaffRegistration={onGoStaffRegistration}
        onGoDocumentsCreate={onGoDocumentsCreate}
        onGoHistory={onGoHistory}
        onLogout={onLogout}
      />
      <div className="doc-create">
        <section className="doc-create__grid">
          <form className="doc-create__form" onSubmit={(e) => e.preventDefault()}>
            <div className="doc-create__section">
              <div className="doc-create__section-header">
                <h2>Document Details</h2>
                <p>Provide the basic info then import your .docx template.</p>
              </div>
              <label>
                Document Name
                <input
                  value={form.name}
                  onChange={(e) => setForm((prev) => ({ ...prev, name: e.target.value }))}
                  placeholder="e.g. Certificate of Residency"
                  required
                />
              </label>

              <label>
                Category
                <select
                  value={form.category}
                  onChange={(e) => setForm((prev) => ({ ...prev, category: e.target.value as TemplateCategory }))}
                >
                  <option value="certificate">Certificate</option>
                  <option value="clearance">Clearance</option>
                  <option value="custom">Custom</option>
                </select>
              </label>

              <label>
                Description (optional)
                <textarea
                  value={form.description}
                  onChange={(e) => setForm((prev) => ({ ...prev, description: e.target.value }))}
                  placeholder="Briefly explain when this document is used."
                  rows={3}
                />
              </label>

              <label>
                Price (in Pesos)
                <input
                  type="number"
                  min="0"
                  step="0.01"
                  value={form.price}
                  onChange={(e) => setForm((prev) => ({ ...prev, price: parseFloat(e.target.value) || 0 }))}
                  placeholder="0.00"
                />
                <small>Enter 0 for free documents</small>
              </label>

              <label className="doc-create__checkbox-row">
                <input
                  type="checkbox"
                  checked={form.boldPlaceholders}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, boldPlaceholders: e.target.checked }))
                  }
                />
                <span>
                  Bold filled placeholders for staff outputs
                  <small className="doc-create__hint">
                    When enabled, all placeholder values (e.g., names, dates, purposes) will be bold in the
                    generated staff documents.
                  </small>
                </span>
              </label>
            </div>

            <div className="doc-create__section">
              <div className="doc-create__section-header">
                <h2>Import Word (.docx)</h2>
                <p>Upload a Word template with placeholders like [RESIDENT_NAME], [AGE], [ZONE]. It will be converted to HTML and saved for staff use.</p>
              </div>

              <label>
                Word Template File (.docx)
                <input
                  type="file"
                  accept=".docx,application/vnd.openxmlformats-officedocument.wordprocessingml.document"
                  onChange={(e) => {
                    const file = e.target.files?.[0] ?? null
                    setDocxFile(file)
                  }}
                />
              </label>
              {docxFile && <p className="doc-create__info">Selected: {docxFile.name}</p>}
              <small className="doc-create__body-tip">
                Supported placeholders: [RESIDENT_NAME], [AGE], [ZONE], [ISSUE_DATE], [ISSUED_DATE], [PREPARED_BY], [PURPOSE], [SEX], [DOB], [POB], [CIVIL_STATUS]. These will be auto-filled when staff generate a document.
              </small>

              {importStatus && <p className="doc-create__status">{importStatus}</p>}

              <div className="doc-create__actions" style={{ marginTop: '0.5rem' }}>
                <button type="button" onClick={handleImportDocx} disabled={importing}>
                  {importing ? 'Importing…' : 'Import Word & Save'}
                </button>
                <button
                  type="button"
                  className="ghost"
                  onClick={handleReset}
                >
                  Reset
                </button>
              </div>
            </div>
          </form>

          <section className="doc-create__preview">
            <div className="doc-create__section-header">
              <h2>Imported Preview</h2>
              <p>Shows the converted HTML from the last uploaded .docx file.</p>
            </div>
            {importedHtmlPreview ? (
              <div className="doc-preview" dangerouslySetInnerHTML={{ __html: importedHtmlPreview }} />
            ) : (
              <p className="doc-create__placeholder">No imported document yet.</p>
            )}

            <div className="doc-create__saved" style={{ marginTop: '1.25rem' }}>
              <div className="doc-create__section-header">
                <div>
                  <h3>All Documents</h3>
                  <p>List of document templates stored in the system.</p>
                </div>
                <div className="doc-create__header-actions">
                  <button
                    type="button"
                    className="ghost refresh-button"
                    onClick={() => fetchDocuments()}
                    disabled={loadingDocs}
                    title="Refresh documents"
                  >
                    {loadingDocs ? 'Refreshing…' : 'Refresh'}
                  </button>
                </div>
              </div>

              {docsStatus && <p className="doc-create__status">{docsStatus}</p>}

              {loadingDocs ? (
                <p className="doc-create__placeholder">Loading documents…</p>
              ) : documents.length === 0 ? (
                <p className="doc-create__placeholder">No documents found.</p>
              ) : (
                <ul>
                  {documents.map((d) => (
                    <li key={d.id} className={d.disabled ? 'disabled' : ''} aria-disabled={d.disabled}>
                      <div>
                        <strong>{d.name}</strong>
                        <span>
                          {d.category ?? '—'} · {d.price ? `₱${Number(d.price).toFixed(2)}` : 'Free'}
                          {d.disabled && <span className="doc-disabled-badge">Disabled</span>}
                        </span>
                      </div>
                      <div style={{ display: 'flex', gap: '0.5rem' }}>
                        <button
                          type="button"
                          className={`ghost ${d.disabled ? 'undisable-button' : ''}`}
                          onClick={() => toggleDisableDocument(d.id, d.disabled)}
                          title={d.disabled ? 'Undisable this document' : 'Disable this document'}
                        >
                          {d.disabled ? 'Undisable' : 'Disable'}
                        </button>

                        <button type="button" className="delete-button" onClick={() => deleteDocument(d.id, d.name)}>
                          Delete
                        </button>
                      </div>
                    </li>
                  ))}
                </ul>
              )}
            </div>


          </section>
        </section>
      </div>
    </div>
  )
}
