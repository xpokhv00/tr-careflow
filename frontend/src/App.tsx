import { BrowserRouter, Routes, Route, Navigate, useNavigate, useLocation } from 'react-router-dom'
import { ShellBar, SideNavigation, SideNavigationItem } from '@ui5/webcomponents-react'
import { type ReactNode } from 'react'
import SerieShell from './pages/SerieShell'
import SerieObjectPage from './pages/SerieObjectPage'
import PacientShell from './pages/PacientShell'
import PacientObjectPage from './pages/PacientObjectPage'
import StatisticsPage from './pages/StatisticsPage'
import ImportPage from './pages/ImportPage'
import LoginPage from './pages/LoginPage'
import api from './api/client'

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
  const userStr = localStorage.getItem('user')
  const user = userStr ? JSON.parse(userStr) : null

  const handleLogout = () => {
    localStorage.removeItem('token')
    localStorage.removeItem('user')
    navigate('/login', { replace: true })
  }

  return (
    <>
      <ShellBar
        primaryTitle="RT-CareFlow"
        secondaryTitle="Radiotherapy Workflow"
        profile={user ? <div slot="profile" onClick={handleLogout} style={{ cursor: 'pointer' }}>{user.fullName}</div> : undefined}
      />
      <div style={{ display: 'flex', height: 'calc(100vh - 44px)' }}>
        <div style={{ width: 220, borderRight: '1px solid var(--sapList_BorderColor)', paddingTop: 8 }}>
          <SideNavigation>
            <SideNavigationItem text="Serie" icon="list" href="/serie" />
            <SideNavigationItem text="Pacienti" icon="person-placeholder" href="/pacienti" />
            <SideNavigationItem text="Statistika" icon="bar-chart" href="/statistika" />
            <SideNavigationItem text="Import" icon="download" href="/import" />
          </SideNavigation>
        </div>
        <div style={{ flex: 1, overflow: 'hidden' }}>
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
            <Route path="/import" element={<RequireAuth><ImportPage /></RequireAuth>} />
          </Routes>
        </div>
      </div>
    </>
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
