import { trackEvent } from './api'

export async function fireEvent(e: {
  event_name: string
  participant_uuid?: string
  activity?: number
  page?: string
  metadata?: Record<string, unknown>
}) {
  try {
    await trackEvent(e)
  } catch {
  }
}
