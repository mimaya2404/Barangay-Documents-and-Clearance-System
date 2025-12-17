import { type FormEvent, useEffect, useMemo, useState } from 'react'
import Header from '../../components/header'
import type { StaffUser } from '../../App'
import './staff_base.css'
import './staff_documents_create.css'

const API_BASE_URL = 'http://localhost:8000'

interface StaffDocumentsCreateProps {
  staff: StaffUser
  onGoDashboard: () => void
  onGoDocuments: () => void
  onGoTodo: () => void
  onGoToClaim: () => void
  onGoHistory: () => void
  onGoDocumentsCreate: () => void
  onGoSettings: () => void
  onLogout: () => void
}

interface DocumentTemplate {
  id: number
  name: string
  slug: string
  category: string | null
  description: string | null
  template_html: string
  docx_path?: string | null
  placeholders: string[]
  bold_placeholders?: boolean
  disabled?: boolean
}

export default function StaffDocumentsCreate({
  staff,
  onGoDashboard,
  onGoDocuments,
  onGoTodo,
  onGoToClaim,
  onGoHistory,
  onGoDocumentsCreate,
  onGoSettings,
  onLogout,
}: StaffDocumentsCreateProps) {
  const [form, setForm] = useState({
    requestant_name: '',
    document_id: 0,
    nameMode: 'dropdown' as 'dropdown' | 'custom' | 'todo',
  })
  const [message, setMessage] = useState<string | null>(null)
  const [templates, setTemplates] = useState<DocumentTemplate[]>([])
  const [residentsMap, setResidentsMap] = useState<Record<string, { age?: number; birthday?: string; zone?: string | number; sex?: string; civil_status?: string; place_of_birth?: string }>>({})
  const [purpose, setPurpose] = useState('')
  const [templateHtmlPreview, setTemplateHtmlPreview] = useState('')
  const [customBirthday, setCustomBirthday] = useState('')
  const [customCivilStatus, setCustomCivilStatus] = useState('')
  const [customPlaceOfBirth, setCustomPlaceOfBirth] = useState('')
  const [customSex, setCustomSex] = useState('male')
  const [search, setSearch] = useState('')
  const [requestantNames, setRequestantNames] = useState<string[]>([])
  const [todoRequestantNames, setTodoRequestantNames] = useState<string[]>([])
  const [loading, setLoading] = useState(true)
  const [loadingNames, setLoadingNames] = useState(true)
  const [loadingTodoNames, setLoadingTodoNames] = useState(true)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    const fetchTemplates = async () => {
      try {
        setLoading(true)
        const response = await fetch(`${API_BASE_URL}/api/documents`)
        if (!response.ok) {
          throw new Error('Unable to load document templates.')
        }
        const data = (await response.json()) as DocumentTemplate[]
        // show only active templates
        const active = data.filter((d) => !d.disabled)
        setTemplates(active)
        if (active.length > 0) {
          setForm((prev) => ({ ...prev, document_id: active[0].id }))
        }
      } catch (err) {
        setError(err instanceof Error ? err.message : 'Failed to load templates.')
      } finally {
        setLoading(false)
      }
    }

    fetchTemplates()
  }, [])

  useEffect(() => {
    const fetchRequestantNames = async () => {
      try {
        setLoadingNames(true)
        const response = await fetch(`${API_BASE_URL}/api/requests/requestant-names`)
        if (!response.ok) {
          throw new Error('Unable to load requestant names.')
        }
        const data = (await response.json()) as string[]
        setRequestantNames(data)
      } catch (err) {
        console.warn('Failed to load requestant names:', err)
      } finally {
        setLoadingNames(false)
      }
    }

    fetchRequestantNames()
    // also fetch residents for age lookup
    const fetchResidents = async () => {
      try {
        const resp = await fetch(`${API_BASE_URL}/api/admin/residents`)
        if (!resp.ok) {
          if (resp.status === 401) console.warn('Unable to fetch residents: admin authentication required.')
          return
        }
        const data = (await resp.json()) as { first_name: string; middle_name?: string | null; last_name: string; birthday?: string | null; age?: number; zone?: string | number; sex?: string | null; civil_status?: string | null; place_of_birth?: string | null }[]
        const map: Record<string, { age?: number; birthday?: string; zone?: string | number; sex?: string; civil_status?: string; place_of_birth?: string }> = {}
        data.forEach((r) => {
          const fn = r.first_name?.trim() || ''
          const mn = r.middle_name?.trim() || ''
          const ln = r.last_name?.trim() || ''
          const variants = []
          if (fn || ln) variants.push(`${fn} ${ln}`.trim())
          if (fn || mn || ln) variants.push(`${fn} ${mn} ${ln}`.trim())
          variants.forEach((n) => {
            map[n.toLowerCase()] = {
              age: r.age,
              birthday: r.birthday ?? undefined,
              zone: r.zone,
              sex: r.sex ?? undefined,
              civil_status: r.civil_status ?? undefined,
              place_of_birth: r.place_of_birth ?? undefined,
            }
          })
        })
        setResidentsMap(map)
      } catch (err) {
        console.warn('Failed to load residents for age lookup', err)
      }
    }

    fetchResidents()
  }, [])

  useEffect(() => {
    const fetchTodoRequestants = async () => {
      try {
        setLoadingTodoNames(true)
        const staffName = `${staff.first_name} ${staff.last_name}`.trim()
        const response = await fetch(
          `${API_BASE_URL}/api/requests?mode=mine&staff_name=${encodeURIComponent(staffName)}`
        )
        if (!response.ok) {
          throw new Error('Unable to load to-do requestants.')
        }
        const data = (await response.json()) as { requester_name: string }[]
        const names = Array.from(new Set(data.map((item) => item.requester_name).filter(Boolean)))
        setTodoRequestantNames(names)
      } catch (err) {
        console.warn('Failed to load to-do requestants', err)
      } finally {
        setLoadingTodoNames(false)
      }
    }

    fetchTodoRequestants()
  }, [staff.first_name, staff.last_name])

  useEffect(() => {
    if (form.nameMode === 'dropdown' && requestantNames.length > 0 && !form.requestant_name) {
      setForm((prev) => ({ ...prev, requestant_name: requestantNames[0] }))
    }
  }, [form.nameMode, requestantNames])

  useEffect(() => {
    if (form.nameMode === 'todo' && todoRequestantNames.length > 0 && !form.requestant_name) {
      setForm((prev) => ({ ...prev, requestant_name: todoRequestantNames[0] }))
    }
  }, [form.nameMode, todoRequestantNames])

  const selectedTemplate = useMemo(
    () => templates.find((tpl) => tpl.id === form.document_id) || null,
    [templates, form.document_id]
  )

  useEffect(() => {
    if (selectedTemplate) {
      setTemplateHtmlPreview(selectedTemplate.template_html)
    } else {
      setTemplateHtmlPreview('')
    }
  }, [selectedTemplate])

  const filteredTemplates = useMemo(() => {
    const term = search.trim().toLowerCase()
    if (!term) return templates
    return templates.filter((tpl) => tpl.name.toLowerCase().includes(term))
  }, [templates, search])

  const handleSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (!selectedTemplate) {
      setMessage('Select a document template before generating.')
      return
    }
    try {
      await generateDocument(selectedTemplate)
      setMessage('Document generated and downloaded. Ready to print!')
      setForm((prev) => ({
        requestant_name: prev.nameMode === 'dropdown' && requestantNames.length > 0 ? requestantNames[0] : '',
        document_id: prev.document_id,
        nameMode: prev.nameMode,
      }))
    } catch (err) {
      setMessage(err instanceof Error ? err.message : 'Failed to generate document.')
    }
  }

  const generateDocument = async (template: DocumentTemplate) => {
    const now = new Date()
    const formattedDate = now.toLocaleString('en-PH', {
      dateStyle: 'long',
      timeStyle: 'short',
    })

    // compute age if we have a matching resident
    const lookupName = form.requestant_name.trim().toLowerCase()
    const residentInfo = residentsMap[lookupName]
    let ageValue: number | undefined
    let zoneValue: string | undefined
    let sexValue: string | undefined
    let birthdayValue: string | undefined
    let placeOfBirthValue: string | undefined
    let civilStatusValue: string | undefined
    let purposeValue = form.nameMode === 'custom' ? purpose : ''
    if (residentInfo?.age != null) {
      ageValue = residentInfo.age
    } else if (residentInfo?.birthday) {
      // compute age from birthday (YYYY-MM-DD)
      try {
        const b = new Date(residentInfo.birthday)
        if (!Number.isNaN(b.getTime())) {
          const diff = new Date().getTime() - b.getTime()
          ageValue = Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25))
        }
      } catch (err) {
        // ignore
      }
    }
    if (residentInfo?.zone != null) {
      zoneValue = String(residentInfo.zone)
    }
    sexValue = residentInfo?.sex
    birthdayValue = residentInfo?.birthday
    placeOfBirthValue = residentInfo?.place_of_birth
    civilStatusValue = residentInfo?.civil_status

    // If we couldn't determine age from preloaded residents, try finding it from existing requests
    if (ageValue == null) {
      try {
        const resp = await fetch(`${API_BASE_URL}/api/requests`)
        if (resp.ok) {
          const all = await resp.json() as Array<any>
          const match = all.find((r) => r.requester_name?.toLowerCase?.() === lookupName && r.resident)
          if (match?.resident) {
            if (match.resident.age != null) ageValue = match.resident.age
            else if (match.resident.birthday) {
              const b = new Date(match.resident.birthday)
              if (!Number.isNaN(b.getTime())) {
                const diff = new Date().getTime() - b.getTime()
                ageValue = Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25))
              }
            }
            if (match.resident.zone != null) zoneValue = String(match.resident.zone)
            sexValue = sexValue ?? match.resident.sex
            birthdayValue = birthdayValue ?? match.resident.birthday
            placeOfBirthValue = placeOfBirthValue ?? match.resident.place_of_birth
            civilStatusValue = civilStatusValue ?? match.resident.civil_status
            if (!purposeValue && match.purpose) {
              purposeValue = match.purpose
            }
            // enrich resident info when the initial map missed it
            if (!residentInfo) {
              residentsMap[lookupName] = {
                age: ageValue,
                birthday: match.resident.birthday,
                zone: match.resident.zone,
                sex: match.resident.sex,
                civil_status: match.resident.civil_status,
                place_of_birth: match.resident.place_of_birth,
              }
            }
          }
        }
      } catch (err) {
        console.warn('Failed to lookup resident from requests for age', err)
      }
    }

    // Custom mode overrides demographics
    if (form.nameMode === 'custom') {
      birthdayValue = customBirthday || undefined
      if (customBirthday) {
        const b = new Date(customBirthday)
        if (!Number.isNaN(b.getTime())) {
          const diff = new Date().getTime() - b.getTime()
          ageValue = Math.floor(diff / (1000 * 60 * 60 * 24 * 365.25))
        }
      }
      placeOfBirthValue = customPlaceOfBirth || undefined
      civilStatusValue = customCivilStatus || undefined
      sexValue = customSex || undefined
    }

    const payload = {
      requestant_name: form.requestant_name.trim(),
      staff_name: `${staff.first_name} ${staff.last_name}`,
      timestamp: formattedDate,
      age: ageValue != null ? String(ageValue) : '',
      zone: zoneValue ?? '',
      purpose: purposeValue || purpose || '',
      sex: sexValue ?? '',
      dob: birthdayValue ?? '',
      pob: placeOfBirthValue ?? '',
      civil_status: civilStatusValue ?? '',
      citizenship: residentInfo?.citizenship ?? '',
    }

    if (template.docx_path) {
      const response = await fetch(`${API_BASE_URL}/api/documents/${template.id}/generate`, {
        method: 'POST',
        headers: {
          'Content-Type': 'application/json',
          Accept: 'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
        },
        body: JSON.stringify(payload),
      })

      if (!response.ok) {
        const errJson = await response.json().catch(() => null)
        throw new Error(errJson?.message || 'Unable to generate document.')
      }

      const blob = await response.blob()
      const url = URL.createObjectURL(blob)
      const downloadLink = document.createElement('a')
      const safeName = form.requestant_name.replace(/\s+/g, '_') || 'document'
      downloadLink.href = url
      downloadLink.download = `${template.slug || 'document'}-${safeName}.docx`
      document.body.appendChild(downloadLink)
      downloadLink.click()
      document.body.removeChild(downloadLink)
      URL.revokeObjectURL(url)
      return
    }

    // fallback to HTML-based export if docx template is not present
    const filledTemplate = fillTemplatePlaceholders({
      templateHtml: template.template_html,
      requestantName: form.requestant_name.trim(),
      staffName: `${staff.first_name} ${staff.last_name}`,
      timestamp: formattedDate,
      age: ageValue,
      zone: zoneValue,
      purpose: purposeValue || purpose,
      sex: sexValue,
      birthday: birthdayValue,
      placeOfBirth: placeOfBirthValue,
      civilStatus: civilStatusValue,
      citizenship: residentInfo?.citizenship,
      boldPlaceholders: !!template.bold_placeholders,
    })

    const blob = new Blob([filledTemplate], { type: 'application/msword' })
    const url = URL.createObjectURL(blob)
    const downloadLink = document.createElement('a')
    const safeName = form.requestant_name.replace(/\s+/g, '_') || 'document'

    downloadLink.href = url
    downloadLink.download = `${selectedTemplate?.slug || 'document'}-${safeName}.doc`
    document.body.appendChild(downloadLink)
    downloadLink.click()
    document.body.removeChild(downloadLink)
    URL.revokeObjectURL(url)
  }

  const fillTemplatePlaceholders = ({
    templateHtml,
    requestantName,
    staffName,
    timestamp,
    age,
    zone,
    purpose: requestPurpose,
    sex,
    birthday,
    placeOfBirth,
    civilStatus,
    citizenship,
    boldPlaceholders,
  }: {
    templateHtml: string
    requestantName: string
    staffName: string
    timestamp: string
    age?: number | undefined
    zone?: string | undefined
    purpose?: string | undefined
    sex?: string | undefined
    birthday?: string | undefined
    placeOfBirth?: string | undefined
    civilStatus?: string | undefined
    citizenship?: string | undefined
    boldPlaceholders: boolean
  }) => {
    const applyBold = (value: string) => {
      if (!value) return ''
      return boldPlaceholders ? `<strong>${value}</strong>` : value
    }

    const replacements: Record<string, string> = {
      '[RESIDENT_NAME]': applyBold(requestantName),
      '[PREPARED_BY]': applyBold(staffName),
      '[ISSUE_DATE]': applyBold(timestamp),
      '[ISSUED_DATE]': applyBold(timestamp),
    }

    // Always replace [AGE] token; use empty string when unknown
    replacements['[AGE]'] = typeof age === 'number' ? applyBold(String(age)) : ''
    // Replace [ZONE] token; use empty string when unknown.
    // Use typeof checks to avoid ReferenceError if 'zone' isn't declared in older bundles.
    const zoneStr = typeof zone !== 'undefined' && zone != null ? String(zone) : ''
    replacements['[ZONE]'] = applyBold(zoneStr)
    replacements['[PURPOSE]'] = applyBold(requestPurpose ? requestPurpose : '')
    replacements['[SEX]'] = applyBold(sex ? sex : '')
    const dobValue = birthday ? new Date(birthday).toLocaleDateString('en-PH', { dateStyle: 'long' }) : ''
    replacements['[DOB]'] = applyBold(dobValue)
    replacements['[POB]'] = applyBold(placeOfBirth ? placeOfBirth : '')
    replacements['[CIVIL_STATUS]'] = applyBold(civilStatus ? civilStatus : '')
    replacements['[CITIZENSHIP]'] = applyBold(citizenship ? citizenship : '')

    let html = templateHtml
    Object.entries(replacements).forEach(([token, value]) => {
      html = html.replaceAll(token, value)
    })

    return html
  }

  return (
    <div className="staff-page">
      <Header
        variant="staff"
        activePage="documents-create"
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
          <h2>Create Printable Document</h2>
          <p>Select the document template, enter the requestant name, and the system will automatically generate a ready-to-print file.</p>

          {loading ? (
            <p className="staff-doc-form__info">Loading document templates…</p>
          ) : error ? (
            <p className="staff-doc-form__info">{error}</p>
          ) : templates.length === 0 ? (
            <p className="staff-doc-form__info">No document templates available. Ask the admin to add one.</p>
          ) : (
            <form className="staff-doc-form" onSubmit={handleSubmit}>
              <label>
                Search templates
                <input
                  type="text"
                  placeholder="Search by name"
                  value={search}
                  onChange={(e) => setSearch(e.target.value)}
                />
              </label>

              <label>
                Document Template
                <select
                  value={form.document_id}
                  onChange={(e) =>
                    setForm((prev) => ({ ...prev, document_id: Number(e.target.value) }))
                  }
                >
                  {filteredTemplates.length === 0 && <option>No matching templates</option>}
                  {filteredTemplates.map((tpl) => (
                    <option key={tpl.id} value={tpl.id}>
                      {tpl.name}
                    </option>
                  ))}
                </select>
              </label>

              {selectedTemplate?.description && (
                <p className="staff-doc-form__info">{selectedTemplate.description}</p>
              )}

              {selectedTemplate && (
                <div className="staff-doc-form__info">
                  Document body is fixed from the template. Placeholders will be auto-filled using the resident’s data and request purpose.
                </div>
              )}

              <label>
                Requestant Name
                <div style={{ marginBottom: '8px', display: 'flex', gap: '8px' }}>
                  <button
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({
                        ...prev,
                        nameMode: 'todo',
                        requestant_name: todoRequestantNames.length > 0 ? todoRequestantNames[0] : '',
                      }))
                      setPurpose('')
                    }}
                    style={{
                      padding: '6px 12px',
                      fontSize: '14px',
                      border: form.nameMode === 'todo' ? '2px solid #8b5cf6' : '1px solid #ddd',
                      background: form.nameMode === 'todo' ? '#f3f4f6' : '#fff',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      color: '#111',
                    }}
                  >
                    Todo Requestant
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({
                        ...prev,
                        nameMode: 'dropdown',
                        requestant_name: requestantNames.length > 0 ? requestantNames[0] : '',
                      }))
                      setPurpose('')
                    }}
                    style={{
                      padding: '6px 12px',
                      fontSize: '14px',
                      border: form.nameMode === 'dropdown' ? '2px solid #8b5cf6' : '1px solid #ddd',
                      background: form.nameMode === 'dropdown' ? '#f3f4f6' : '#fff',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      color: '#111',
                    }}
                  >
                    Requestant Name
                  </button>
                  <button
                    type="button"
                    onClick={() => {
                      setForm((prev) => ({
                        ...prev,
                        nameMode: 'custom',
                        requestant_name: '',
                      }))
                      setPurpose('')
                      setCustomBirthday('')
                      setCustomPlaceOfBirth('')
                      setCustomCivilStatus('')
                      setCustomSex('male')
                    }}
                    style={{
                      padding: '6px 12px',
                      fontSize: '14px',
                      border: form.nameMode === 'custom' ? '2px solid #8b5cf6' : '1px solid #ddd',
                      background: form.nameMode === 'custom' ? '#f3f4f6' : '#fff',
                      borderRadius: '4px',
                      cursor: 'pointer',
                      color: '#111',
                    }}
                  >
                    Custom Resident
                  </button>
                </div>
                {form.nameMode === 'dropdown' ? (
                  <select
                    value={form.requestant_name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, requestant_name: e.target.value }))
                    }
                    required
                    disabled={loadingNames || requestantNames.length === 0}
                  >
                    {loadingNames ? (
                      <option>Loading names...</option>
                    ) : requestantNames.length === 0 ? (
                      <option>No requestants found</option>
                    ) : (
                      <>
                        <option value="">Select a requestant...</option>
                        {requestantNames.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                ) : form.nameMode === 'todo' ? (
                  <select
                    value={form.requestant_name}
                    onChange={(e) =>
                      setForm((prev) => ({ ...prev, requestant_name: e.target.value }))
                    }
                    required
                    disabled={loadingTodoNames || todoRequestantNames.length === 0}
                  >
                    {loadingTodoNames ? (
                      <option>Loading to-do names...</option>
                    ) : todoRequestantNames.length === 0 ? (
                      <option>No to-do requestants found</option>
                    ) : (
                      <>
                        <option value="">Select a to-do requestant...</option>
                        {todoRequestantNames.map((name) => (
                          <option key={name} value={name}>
                            {name}
                          </option>
                        ))}
                      </>
                    )}
                  </select>
                ) : (
                  <input
                    type="text"
                    required
                    placeholder="e.g. Juan Dela Cruz"
                    value={form.requestant_name}
                    onChange={(e) => setForm((prev) => ({ ...prev, requestant_name: e.target.value }))}
                  />
                )}
              </label>

              {form.nameMode === 'custom' && (
                <p className="staff-doc-form__info">
                  Fill resident details below. Age auto-computes from Birthdate. These feed [RESIDENT_NAME], [AGE], [DOB], [POB], [CIVIL_STATUS], [SEX], and [PURPOSE].
                </p>
              )}
              <label>
                Purpose
                <div style={{ display: 'flex', gap: '0.5rem' }}>
                  <input
                    type="text"
                    placeholder="e.g. Job application, scholarship, ID processing"
                    value={purpose}
                    onChange={(e) => setPurpose(e.target.value)}
                    style={{ flex: 1 }}
                  />
                  <button
                    type="button"
                    className="ghost"
                    onClick={async () => {
                      try {
                        const text = await navigator.clipboard.readText()
                        if (text) setPurpose(text)
                      } catch {
                        // ignore; browser may block clipboard
                      }
                    }}
                    style={{ whiteSpace: 'nowrap' }}
                  >
                    Paste
                  </button>
                </div>
                <small className="staff-doc-form__info">
                  Optional. Leave empty if the request has no specific purpose.
                </small>
              </label>

              {form.nameMode === 'custom' && (
                <>
                  <label>
                    Birthdate
                    <input
                      type="date"
                      value={customBirthday}
                      onChange={(e) => setCustomBirthday(e.target.value)}
                    />
                  </label>
                  <label>
                    Place of Birth (for [POB])
                    <input
                      type="text"
                      value={customPlaceOfBirth}
                      onChange={(e) => setCustomPlaceOfBirth(e.target.value)}
                      placeholder="City, Province"
                    />
                  </label>
                  <label>
                    Civil Status
                    <input
                      type="text"
                      value={customCivilStatus}
                      onChange={(e) => setCustomCivilStatus(e.target.value)}
                      placeholder="Single, Married, etc."
                    />
                  </label>
                  <label>
                    Sex
                    <select value={customSex} onChange={(e) => setCustomSex(e.target.value)}>
                      <option value="male">Male</option>
                      <option value="female">Female</option>
                      <option value="other">Other</option>
                    </select>
                  </label>
                </>
              )}

              {message && <p className="staff-doc-form__info">{message}</p>}

              <button type="submit" disabled={!form.requestant_name.trim()}>
                Create & Download
              </button>
            </form>
          )}
        </section>
      </main>
    </div>
  )
}
