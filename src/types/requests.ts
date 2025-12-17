export type RequestType = string
export type RequestStatus = 'pending' | 'done' | 'rejected' | 'claimed' | 'no_arrival'

export interface RequestRecordResident {
  id: number
  first_name: string
  middle_name: string | null
  last_name: string
}

export interface RequestRecord {
  id: number
  resident_id: number
  request_type: RequestType
  requester_name: string
  purpose?: string | null
  quantity: number
  content: string | null
  status: RequestStatus
  staff_name: string | null
  created_at: string
  updated_at: string
  resident?: RequestRecordResident | null
  document?: {
    id: number
    name: string
    slug: string
    price?: number
  } | null
}


