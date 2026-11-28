import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { Button, ShellBar } from '@ui5/webcomponents-react'
import '@ui5/webcomponents-icons/dist/log.js'
import { type ReactNode } from 'react'
import SerieShell from './pages/SerieShell'
import SerieObjectPage from './pages/SerieObjectPage'
import PacientShell from './pages/PacientShell'
import PacientObjectPage from './pages/PacientObjectPage'
import StatisticsPage from './pages/StatisticsPage'
import LuDashboardPage from './pages/LuDashboardPage'
import CodebooksPage from './pages/CodebooksPage'
import ImportPage from './pages/ImportPage'
import UzivatelePage from './pages/UzivatelePage'
import ArchivPage from './pages/ArchivPage'
import LoginPage from './pages/LoginPage'
import api from './api/client'
import './App.css'

// Redirect to /login on 401
api.interceptors.response.use(
  r => r,
  err => {
    if (err.response?.status === 401) {
      localStorage.removeItem('token')
      localStorage.removeItem('user')
      window.location.href = '/login'
    }
    return Promise.reject(err)
  }
)

function RequireAuth({ children }: { children: ReactNode }) {
  const location = useLocation()
  const token = localStorage.getItem('token')
  if (!token) return <Navigate to="/login" state={{ from: location }} replace />
  return <>{children}</>
}

function AppShell() {
  const navigate = useNavigate()
  const location = useLocation()
  const userStr = localStorage.getItem('user')
  const user = userStr ? JSON.parse(userStr) : null

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/login', { replace: true })
  }

  const navItems = [
    { text: 'Serie', href: '/serie' },
    { text: 'Pacienti', href: '/pacienti' },
    { text: 'Archiv', href: '/archiv' },
    { text: 'Statistika', href: '/statistika' },
    { text: 'Dashboard', href: '/provoz-lu' },
    { text: 'Číselníky', href: '/ciselniky' },
    { text: 'Import', href: '/import' },
    ...(user?.role === 'Admin' ? [{ text: 'Uživatelé', href: '/uzivatele' }] : []),
  ]

  const ROLE: Record<string, string> = { Lekar: 'lékař', Fyzik: 'fyzik', Admin: 'administrátor' }

  return (
    <div className="app-shell">
      <header className="app-shell-header">
        <ShellBar className="app-shell-brand" primaryTitle="RT-CareFlow" secondaryTitle="Radiotherapy Workflow" />
        {user && (
          <div className="app-shell-account">
            <div className="app-shell-identity">
              <div className="app-shell-name" title={user.fullName}>{user.fullName}</div>
              <div className="app-shell-role">{ROLE[user.role] ?? user.role}</div>
            </div>
            <Button design="Transparent" icon="log" onClick={handleLogout}>Odhlásit</Button>
          </div>
        )}
      </header>
      <div className="app-shell-content">
        <nav style={{
          flexShrink: 0,
          overflowY: 'auto',
          borderRight: '1px solid var(--sapList_BorderColor)',
          paddingTop: 8,
          background: 'var(--sapBackgroundColor)',
        }}>
          {navItems.map(item => {
            const active = location.pathname.startsWith(item.href)
            return (
              <div
                key={item.href}
                onClick={() => navigate(item.href)}
                style={{
                  padding: '10px 20px 10px 14px',
                  cursor: 'pointer',
                  fontSize: 14,
                  fontWeight: active ? 600 : 400,
                  color: active ? 'var(--sapSelectedColor)' : 'var(--sapTextColor)',
                  background: active ? 'var(--sapList_SelectionBackgroundColor)' : 'transparent',
                  borderLeft: active ? '3px solid var(--sapSelectedColor)' : '3px solid transparent',
                  whiteSpace: 'nowrap',
                  userSelect: 'none',
                }}
              >
                {item.text}
              </div>
            )
          })}
        </nav>
        <div style={{ flex: 1, minWidth: 0, overflow: 'hidden' }}>
          <Routes>
            <Route path="/" element={<Navigate to="/serie" replace />} />
            <Route path="/serie" element={<RequireAuth><SerieShell /></RequireAuth>}>
              <Route index element={null} />
              <Route path=":id" element={<SerieObjectPage />} />
            </Route>
            <Route path="/pacienti" element={<RequireAuth><PacientShell /></RequireAuth>}>
              <Route index element={null} />
              <Route path=":id" element={<PacientObjectPage />} />
            </Route>
            <Route path="/statistika" element={<RequireAuth><StatisticsPage /></RequireAuth>} />
            <Route path="/provoz-lu" element={<RequireAuth><LuDashboardPage /></RequireAuth>} />
            <Route path="/ciselniky" element={<RequireAuth><CodebooksPage /></RequireAuth>} />
            <Route path="/import" element={<RequireAuth><ImportPage /></RequireAuth>} />
            <Route path="/archiv" element={<RequireAuth><ArchivPage /></RequireAuth>} />
            <Route path="/uzivatele" element={<RequireAuth>{user?.role === 'Admin' ? <UzivatelePage /> : <Navigate to="/serie" replace />}</RequireAuth>} />
          </Routes>
        </div>
      </div>
    </div>
  )
}

export default function App() {
  return (
    <BrowserRouter>
      <Routes>
        <Route path="/login" element={<LoginPage />} />
        <Route path="/*" element={<AppShell />} />
      </Routes>
    </BrowserRouter>
  )
}
