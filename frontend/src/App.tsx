import { BrowserRouter, Routes, Route, Navigate } from 'react-router-dom'
import { ShellBar, SideNavigation, SideNavigationItem } from '@ui5/webcomponents-react'
import SerieListPage from './pages/SerieListPage'
import SerieObjectPage from './pages/SerieObjectPage'
import PacientListPage from './pages/PacientListPage'
import PacientObjectPage from './pages/PacientObjectPage'

export default function App() {
  return (
    <BrowserRouter>
      <ShellBar
        primaryTitle="RT-CareFlow"
        secondaryTitle="Radiotherapy Workflow"
      />
      <div style={{ display: 'flex', height: 'calc(100vh - 44px)' }}>
        <div style={{ width: 220, borderRight: '1px solid var(--sapList_BorderColor)', paddingTop: 8 }}>
          <SideNavigation>
            <SideNavigationItem text="Serie" icon="list" href="/serie" />
            <SideNavigationItem text="Pacienti" icon="person-placeholder" href="/pacienti" />
          </SideNavigation>
        </div>
        <div style={{ flex: 1, overflow: 'auto' }}>
          <Routes>
            <Route path="/" element={<Navigate to="/serie" replace />} />
            <Route path="/serie" element={<SerieListPage />} />
            <Route path="/serie/:id" element={<SerieObjectPage />} />
            <Route path="/pacienti" element={<PacientListPage />} />
            <Route path="/pacienti/:id" element={<PacientObjectPage />} />
          </Routes>
        </div>
      </div>
    </BrowserRouter>
  )
}
