import { useEffect, useMemo, useState } from 'react'
import { useParams } from 'react-router-dom'
import { enroll, getActivity, getProgress, ProgressResponse } from '../lib/api'
import { getOrCreateParticipantUUID } from '../lib/uuid'
import { fireEvent } from '../lib/tracking'

export default function ShowcasePage() {
  const params = useParams()
  const activityId = Number(params.id)
  const participantUUID = useMemo(() => getOrCreateParticipantUUID(), [])

  const [activity, setActivity] = useState<any>(null)
  const [displayName, setDisplayName] = useState('')
  const [enrolled, setEnrolled] = useState(false)
  const [progress, setProgress] = useState<ProgressResponse | null>(null)
  const [error, setError] = useState<string | null>(null)

  useEffect(() => {
    fireEvent({ event_name: 'page_view', page: 'activity_showcase', participant_uuid: participantUUID, activity: activityId })
  }, [participantUUID, activityId])

  useEffect(() => {
    let mounted = true
    getActivity(activityId)
      .then((a) => {
        if (!mounted) return
        setActivity(a)
      })
      .catch((e) => {
        if (!mounted) return
        setError(String(e))
      })
    return () => {
      mounted = false
    }
  }, [activityId])

  useEffect(() => {
    if (!enrolled) return

    let timer: number | undefined
    let cancelled = false

    async function poll() {
      try {
        const p = await getProgress(activityId, participantUUID)
        if (cancelled) return
        setProgress(p)
        if (p.status !== 'done' && p.status !== 'failed') {
          timer = window.setTimeout(poll, 1200)
        }
      } catch (e) {
        if (cancelled) return
        setError(String(e))
      }
    }

    poll()

    return () => {
      cancelled = true
      if (timer) window.clearTimeout(timer)
    }
  }, [enrolled, activityId, participantUUID])

  async function doEnroll() {
    setError(null)
    fireEvent({ event_name: 'click_enroll', page: 'activity_showcase', participant_uuid: participantUUID, activity: activityId })
    try {
      await enroll(activityId, participantUUID, displayName)
      setEnrolled(true)
    } catch (e) {
      setError(String(e))
    }
  }

  const p = progress
  const isDone = p?.status === 'done'

  return (
    <div>
      <h1 style={{ margin: '8px 0 12px' }}>{activity?.title ?? '活动'}</h1>

      {activity?.content_image_url ? (
        <img src={activity.content_image_url} alt="content" style={{ width: '100%', maxHeight: 360, objectFit: 'cover', borderRadius: 12 }} />
      ) : null}

      <div style={{ marginTop: 12, color: '#444', lineHeight: 1.5 }}>{activity?.description}</div>

      <section style={{ marginTop: 16, padding: 12, border: '1px solid #ddd', borderRadius: 12 }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>报名</h2>
        <div style={{ marginTop: 10, display: 'flex', gap: 10, alignItems: 'center', flexWrap: 'wrap' }}>
          <input value={displayName} onChange={(e) => setDisplayName(e.target.value)} placeholder="昵称(可选)" />
          <button onClick={doEnroll} disabled={enrolled}>报名活动</button>
          <div style={{ color: '#444' }}>UUID：<code>{participantUUID}</code></div>
        </div>
      </section>

      <section style={{ marginTop: 16, padding: 12, border: '1px solid #ddd', borderRadius: 12 }}>
        <h2 style={{ margin: 0, fontSize: 16 }}>排队 / 进度</h2>
        {!enrolled && <div style={{ marginTop: 10, color: '#444' }}>请先报名后查看进度。</div>}
        {enrolled && !p && <div style={{ marginTop: 10 }}>加载进度中...</div>}

        {p && (
          <div style={{ marginTop: 10 }}>
            <div>状态：<b>{p.status}</b></div>
            <div>队列位置：{p.position} / {p.total}</div>
            <div style={{ marginTop: 8, height: 10, background: '#eee', borderRadius: 999, overflow: 'hidden' }}>
              <div style={{ width: `${p.percent}%`, height: '100%', background: '#111' }} />
            </div>
            <div style={{ marginTop: 6 }}>{p.percent}%</div>
          </div>
        )}
      </section>

      <section style={{ marginTop: 16, padding: 12, border: '1px solid #ddd', borderRadius: 12 }}>
        <h2 style={{ margin: 0, fontSize: 16, textAlign: 'center' }}>活动结果</h2>

        {!isDone && <div style={{ marginTop: 10, textAlign: 'center', color: '#444' }}>结果会在体验完成后显示在这里</div>}

        {isDone && p?.result && (
          <div style={{ marginTop: 12, display: 'grid', placeItems: 'center' }}>
            <div style={{ maxWidth: 700, width: '100%' }}>
              <div style={{ fontWeight: 700, textAlign: 'center', marginBottom: 10 }}>{p.result.title}</div>

              {p.result.result_type === 'text' && (
                <div style={{ padding: 12, borderRadius: 12, background: '#f7f7f7', whiteSpace: 'pre-wrap' }}>{p.result.text_content}</div>
              )}

              {p.result.result_type === 'image' && p.result.resource_url && (
                <img src={p.result.resource_url} alt="result" style={{ width: '100%', borderRadius: 12 }} />
              )}

              {p.result.result_type === 'video' && p.result.resource_url && (
                <video src={p.result.resource_url} controls style={{ width: '100%', borderRadius: 12 }} />
              )}

              <div style={{ display: 'flex', gap: 10, marginTop: 12, justifyContent: 'center', flexWrap: 'wrap' }}>
                {p.result.resource_url && (
                  <a
                    href={p.result.resource_url}
                    target="_blank"
                    rel="noreferrer"
                    onClick={() => fireEvent({ event_name: 'download_result', page: 'activity_showcase', participant_uuid: participantUUID, activity: activityId })}
                  >
                    下载资源
                  </a>
                )}
                <button
                  onClick={() => {
                    navigator.clipboard.writeText(window.location.href)
                    fireEvent({ event_name: 'share_result', page: 'activity_showcase', participant_uuid: participantUUID, activity: activityId })
                  }}
                >
                  复制分享链接
                </button>
              </div>
            </div>
          </div>
        )}
      </section>

      {error && <div style={{ marginTop: 16, color: 'crimson' }}>{error}</div>}
    </div>
  )
}
