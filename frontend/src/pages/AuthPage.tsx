import { useMemo, useState } from 'react'
import { login, register } from '../lib/api'
import { setAccessToken } from '../lib/auth'
import { getOrCreateParticipantUUID } from '../lib/uuid'
import { fireEvent } from '../lib/tracking'

export default function AuthPage() {
  const participantUUID = useMemo(() => getOrCreateParticipantUUID(), [])
  const [identifier, setIdentifier] = useState('')
  const [password, setPassword] = useState('')
  const [message, setMessage] = useState<string | null>(null)
  const [busy, setBusy] = useState(false)

  async function doRegister() {
    setBusy(true)
    setMessage(null)
    fireEvent({ event_name: 'auth_register_submit', page: 'auth', participant_uuid: participantUUID })
    try {
      const res = await register(identifier, password)
      setAccessToken(res.access)
      setMessage('注册成功并已登录')
    } catch (e) {
      setMessage(String(e))
    } finally {
      setBusy(false)
    }
  }

  async function doLogin() {
    setBusy(true)
    setMessage(null)
    fireEvent({ event_name: 'auth_login_submit', page: 'auth', participant_uuid: participantUUID })
    try {
      const res = await login(identifier, password)
      setAccessToken(res.access)
      setMessage('登录成功')
    } catch (e) {
      setMessage(String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div style={{ maxWidth: 520 }}>
      <h1 style={{ margin: '8px 0 4px' }}>注册 / 登录</h1>
      <div style={{ color: '#444', marginBottom: 12 }}>
        默认使用手机号/邮箱作为账号（identifier），MVP 不做短信校验。
      </div>

      <div style={{ display: 'grid', gap: 10 }}>
        <label style={{ display: 'grid', gap: 6 }}>
          <div>手机号或邮箱</div>
          <input value={identifier} onChange={(e) => setIdentifier(e.target.value)} placeholder="13800000000 / demo@xx.com" />
        </label>

        <label style={{ display: 'grid', gap: 6 }}>
          <div>密码</div>
          <input type="password" value={password} onChange={(e) => setPassword(e.target.value)} />
        </label>

        <div style={{ display: 'flex', gap: 10 }}>
          <button disabled={busy} onClick={doRegister}>注册</button>
          <button disabled={busy} onClick={doLogin}>登录</button>
        </div>

        {message && <div style={{ marginTop: 8, color: message.includes('成功') ? 'green' : 'crimson' }}>{message}</div>}
      </div>
    </div>
  )
}
