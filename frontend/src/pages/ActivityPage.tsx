import { useEffect, useMemo, useState } from 'react'
import { Link } from 'react-router-dom'
import { listActivities } from '../lib/api'
import { getOrCreateParticipantUUID } from '../lib/uuid'
import { fireEvent } from '../lib/tracking'

export default function ActivityPage() {
  const participantUUID = useMemo(() => getOrCreateParticipantUUID(), [])
  const [loading, setLoading] = useState(true)
  const [error, setError] = useState<string | null>(null)
  const [activities, setActivities] = useState<{ id: number; title: string; description: string; cover_image_url: string }[]>([])

  useEffect(() => {
    fireEvent({ event_name: 'page_view', page: 'activity_signup', participant_uuid: participantUUID })
  }, [participantUUID])

  useEffect(() => {
    let mounted = true
    setLoading(true)
    listActivities()
      .then((data) => {
        if (!mounted) return
        setActivities(data)
        setError(null)
      })
      .catch((e) => {
        if (!mounted) return
        setError(String(e))
      })
      .finally(() => {
        if (!mounted) return
        setLoading(false)
      })

    return () => {
      mounted = false
    }
  }, [])

  return (
    <div>
      <h1 style={{ margin: '8px 0 4px' }}>活动报名</h1>
      <div style={{ color: '#444' }}>你的参与者 UUID：<code>{participantUUID}</code></div>

      {loading && <div style={{ marginTop: 16 }}>加载中...</div>}
      {error && <div style={{ marginTop: 16, color: 'crimson' }}>{error}</div>}

      <div style={{ display: 'grid', gridTemplateColumns: 'repeat(auto-fit, minmax(260px, 1fr))', gap: 16, marginTop: 16 }}>
        {activities.map((a) => (
          <div key={a.id} style={{ border: '1px solid #ddd', borderRadius: 12, overflow: 'hidden' }}>
            {a.cover_image_url ? (
              <img src={a.cover_image_url} alt={a.title} style={{ width: '100%', height: 140, objectFit: 'cover' }} />
            ) : (
              <div style={{ height: 140, background: '#f5f5f5' }} />
            )}
            <div style={{ padding: 12 }}>
              <div style={{ fontWeight: 700 }}>{a.title}</div>
              <div style={{ marginTop: 8, color: '#444', fontSize: 14, lineHeight: 1.4 }}>{a.description}</div>
              <div style={{ marginTop: 12 }}>
                <Link
                  to={`/activity/${a.id}`}
                  onClick={() => fireEvent({ event_name: 'click_activity', page: 'activity_signup', participant_uuid: participantUUID, activity: a.id })}
                >
                  查看并报名
                </Link>
              </div>
            </div>
          </div>
        ))}
      </div>
    </div>
  )
}
