import { Outlet, useMatch } from 'react-router-dom'
import SerieListPage from './SerieListPage'

export default function SerieShell() {
  const hasDetail = !!useMatch('/serie/:id')

  return (
    <div style={{ display: 'flex', height: '100%' }}>
      <div style={{
        width: hasDetail ? '45%' : '100%',
        flexShrink: 0,
        borderRight: hasDetail ? '1px solid var(--sapList_BorderColor)' : 'none',
        overflow: 'auto',
        height: '100%'
      }}>
        <SerieListPage />
      </div>
      {hasDetail && (
        <div style={{ flex: 1, overflow: 'auto', height: '100%' }}>
          <Outlet />
        </div>
      )}
    </div>
  )
}
