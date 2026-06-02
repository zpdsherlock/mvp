export function getOrCreateParticipantUUID(): string {
  const key = 'beeflix_participant_uuid'
  const existing = localStorage.getItem(key)
  if (existing) return existing

  const uuid = crypto.randomUUID()
  localStorage.setItem(key, uuid)
  return uuid
}
