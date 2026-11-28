import { useEffect, useState } from 'react'
import { Outlet, useMatch, useNavigate } from 'react-router-dom'
import { Button, FlexBox, SplitterElement, SplitterLayout } from '@ui5/webcomponents-react'
import '@ui5/webcomponents-icons/dist/decline.js'
import SerieListPage from './SerieListPage'
import './SerieShell.css'

const compactLayout = '(max-width: 960px)'

export default function SerieShell() {
  const hasDetail = !!useMatch('/serie/:id')
  const navigate = useNavigate()
  const [compact, setCompact] = useState(() => window.matchMedia(compactLayout).matches)
  const detailOnly = hasDetail && compact

  useEffect(() => {
    const media = window.matchMedia(compactLayout)
    const resize = () => setCompact(media.matches)
    media.addEventListener('change', resize)
    resize()
    return () => media.removeEventListener('change', resize)
  }, [])

  return (
    <SplitterLayout
      style={{ width: '100%', height: '100%' }}
      options={{ resetOnSizeChange: true, resetOnCustomDepsChange: [hasDetail, compact] }}
    >
      <SplitterElement
        key="list"
        size={hasDetail && !compact ? '45%' : '100%'}
        minSize={hasDetail && !compact ? 220 : 0}
        resizable={hasDetail && !compact}
        style={detailOnly ? { display: 'none' } : undefined}
      >
        <div style={{ width: '100%', minWidth: 0, height: '100%' }}>
          <SerieListPage />
        </div>
      </SplitterElement>
      {hasDetail && (
        <SplitterElement
          key="detail"
          className="serie-detail-pane"
          size="0px"
          minSize={compact ? 0 : 400}
        >
          <FlexBox
            justifyContent="End"
            style={{ padding: '4px 12px', borderBottom: '1px solid var(--sapList_BorderColor)' }}
          >
            <Button
              icon="decline"
              design="Transparent"
              onClick={() => navigate('/serie', { replace: true })}
            >
              Zavřít detail
            </Button>
          </FlexBox>
          <div style={{ flex: 1, minHeight: 0, overflow: 'auto' }}>
            <Outlet />
          </div>
        </SplitterElement>
      )}
    </SplitterLayout>
  )
}
