import { getAccessToken } from './auth'

export type Activity = {
  id: number
  title: string
  description: string
  cover_image_url: string
  content_image_url: string
  is_active: boolean
}

export type ProgressResponse = {
  status: 'queued' | 'processing' | 'done' | 'failed'
  position: number
  total: number
  percent: number
  result: null | {
    result_type: 'video' | 'image' | 'text'
    title: string
    resource_url: string
    text_content: string
    share_url: string
    created_at: string
  }
}

async function apiFetch(path: string, init?: RequestInit) {
  const headers = new Headers(init?.headers)
  headers.set('Content-Type', 'application/json')

  const token = getAccessToken()
  if (token) headers.set('Authorization', `Bearer ${token}`)

  const res = await fetch(`/api/${path}`, {
    ...init,
    headers
  })

  if (!res.ok) {
    const text = await res.text()
    throw new Error(text || `Request failed: ${res.status}`)
  }

  return res.json()
}

export function listActivities(): Promise<Activity[]> {
  return apiFetch('activities')
}

export function getActivity(id: number): Promise<Activity> {
  return apiFetch(`activities/${id}`)
}

export function enroll(activityId: number, participant_uuid: string, display_name: string) {
  return apiFetch(`activities/${activityId}/enroll`, {
    method: 'POST',
    body: JSON.stringify({ participant_uuid, display_name })
  })
}

export function getProgress(activityId: number, participant_uuid: string): Promise<ProgressResponse> {
  const params = new URLSearchParams({ participant_uuid })
  return apiFetch(`activities/${activityId}/progress?${params.toString()}`)
}

export function register(identifier: string, password: string) {
  return apiFetch('auth/register', {
    method: 'POST',
    body: JSON.stringify({ identifier, password })
  })
}

export function login(identifier: string, password: string) {
  return apiFetch('auth/login', {
    method: 'POST',
    body: JSON.stringify({ identifier, password })
  })
}

export function trackEvent(payload: {
  event_name: string
  participant_uuid?: string
  activity?: number
  page?: string
  metadata?: Record<string, unknown>
}) {
  return apiFetch('track/events', {
    method: 'POST',
    body: JSON.stringify(payload)
  })
}
