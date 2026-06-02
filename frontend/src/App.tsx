import { Link, Route, Routes } from 'react-router-dom'
import ActivityPage from './pages/ActivityPage'
import AuthPage from './pages/AuthPage'
import ShowcasePage from './pages/ShowcasePage'

export default function App() {
  return (
    <div style={{ fontFamily: 'system-ui, -apple-system, Segoe UI, Roboto, Arial', padding: 16, maxWidth: 980, margin: '0 auto' }}>
      <header style={{ display: 'flex', alignItems: 'center', justifyContent: 'space-between', marginBottom: 16 }}>
        <Link to="/" style={{ textDecoration: 'none', color: '#111', fontWeight: 700 }}>BeeFlix MVP</Link>
        <nav style={{ display: 'flex', gap: 12 }}>
          <Link to="/" style={{ color: '#111' }}>活动报名</Link>
          <Link to="/auth" style={{ color: '#111' }}>注册/登录</Link>
        </nav>
      </header>

      <Routes>
        <Route path="/" element={<ActivityPage />} />
        <Route path="/auth" element={<AuthPage />} />
        <Route path="/activity/:id" element={<ShowcasePage />} />
      </Routes>
    </div>
  )
}
