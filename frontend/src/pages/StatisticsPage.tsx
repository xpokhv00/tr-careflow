import { useState } from 'react'
import {
  Label, FlexBox, Card, CardHeader, DateRangePicker, Button,
  BusyIndicator, MessageStrip, SegmentedButton, SegmentedButtonItem
} from '@ui5/webcomponents-react'
import { BarChart } from '@ui5/webcomponents-react-charts'
import { useStatistics, usePlanStatistics } from '../api/statistics'
import type { StatItem } from '../api/types'
import VytizeniPristroju from '../components/VytizeniPristroju'

const TOP_LIMIT = 10

function StatBlock({ title, items }: { title: string; items: StatItem[] }) {
  const [expanded, setExpanded] = useState(false)
  const total = items.reduce((sum, i) => sum + i.count, 0)
  const hasMore = items.length > TOP_LIMIT
  const shown = expanded ? items : items.slice(0, TOP_LIMIT)
  return (
    <Card
      header={<CardHeader titleText={title} subtitleText={`Celkem: ${total}`} />}
      style={{ width: 480, maxWidth: '100%' }}
    >
      <div style={{ padding: '8px 12px' }}>
        {items.length === 0 ? (
          <Label style={{ padding: 12, display: 'block', color: 'var(--sapContent_LabelColor)' }}>Žádná data</Label>
        ) : (
          <>
            <BarChart
              dataset={shown as unknown as Record<string, unknown>[]}
              dimensions={[{ accessor: 'label' }]}
              measures={[{ accessor: 'count', label: 'Počet' }]}
              style={{ height: Math.max(160, shown.length * 34 + 40) }}
            />
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginTop: 8 }}>
              <thead>
                <tr style={{ background: 'var(--sapList_HeaderBackground)' }}>
                  <th style={{ padding: '6px 10px', textAlign: 'left', borderBottom: '1px solid var(--sapList_BorderColor)' }}>Název</th>
                  <th style={{ padding: '6px 10px', textAlign: 'right', borderBottom: '1px solid var(--sapList_BorderColor)', width: 90 }}>Počet</th>
                </tr>
              </thead>
              <tbody>
                {shown.map(i => (
                  <tr key={i.label} style={{ borderBottom: '1px solid var(--sapList_BorderColor)' }}>
                    <td style={{ padding: '6px 10px' }}>{i.label}</td>
                    <td style={{ padding: '6px 10px', textAlign: 'right' }}>{i.count}</td>
                  </tr>
                ))}
              </tbody>
            </table>
            {hasMore && (
              <Button design="Transparent" onClick={() => setExpanded(e => !e)} style={{ marginTop: 4 }}>
                {expanded ? 'Zobrazit méně' : `Zobrazit vše (${items.length})`}
              </Button>
            )}
          </>
        )}
      </div>
    </Card>
  )
}

function PlanStatisticsTable({ od, doDate, typ }: { od: string; doDate: string; typ: 'fyzici' | 'lekari' }) {
  const { data, isLoading, isError } = usePlanStatistics({ od: od || undefined, doDate: doDate || undefined, typ })

  if (isLoading) return <BusyIndicator active style={{ display: 'block', margin: 24 }} />
  if (isError) return <MessageStrip design="Negative" style={{ margin: 16 }}>Chyba při načítání statistik</MessageStrip>
  if (!data) return null

  const colStyle: React.CSSProperties = { padding: '7px 10px', textAlign: 'center', borderBottom: '1px solid var(--sapList_BorderColor)', borderRight: '1px solid var(--sapList_BorderColor)' }
  const headerStyle: React.CSSProperties = { ...colStyle, background: 'var(--sapList_HeaderBackground)', fontWeight: 600, fontSize: 12 }
  const nameStyle: React.CSSProperties = { ...colStyle, textAlign: 'left', minWidth: 160, background: 'var(--sapList_Background)' }

  return (
    <div style={{ overflowX: 'auto', margin: '0 16px' }}>
      <table style={{ borderCollapse: 'collapse', fontSize: 13, minWidth: 800, border: '1px solid var(--sapList_BorderColor)' }}>
        <thead>
          <tr>
            <th style={{ ...headerStyle, textAlign: 'left', minWidth: 160 }}>Jméno</th>
            {data.techniky.map(t => (
              <th key={t} style={{ ...headerStyle, minWidth: 70 }}>{t}</th>
            ))}
            <th style={{ ...headerStyle, minWidth: 80 }}>Nevyplněno</th>
            <th style={{ ...headerStyle, minWidth: 70, background: 'var(--sapHighlightColor)', color: '#fff' }}>Celkem</th>
          </tr>
        </thead>
        <tbody>
          {data.rows.map((row, i) => (
            <tr key={row.jmeno} style={{ background: i % 2 === 0 ? 'var(--sapList_Background)' : 'var(--sapList_AlternatingRowBackground)' }}>
              <td style={nameStyle}>{row.jmeno}</td>
              {data.techniky.map(t => (
                <td key={t} style={colStyle}>{row.technikyCounts[t] ?? 0}</td>
              ))}
              <td style={{ ...colStyle, color: row.nevyplneno > 0 ? 'var(--sapNegativeColor)' : undefined }}>{row.nevyplneno}</td>
              <td style={{ ...colStyle, fontWeight: 700, background: 'var(--sapHighlightColor)', color: '#fff' }}>{row.celkem}</td>
            </tr>
          ))}
          {data.rows.length === 0 && (
            <tr>
              <td colSpan={data.techniky.length + 3} style={{ padding: 16, color: 'var(--sapContent_LabelColor)', textAlign: 'center' }}>
                Žádná data pro vybraný filtr
              </td>
            </tr>
          )}
        </tbody>
        {data.total && data.rows.length > 1 && (
          <tfoot>
            <tr style={{ background: 'var(--sapList_FooterBackground, var(--sapHighlightColor))', fontWeight: 700 }}>
              <td style={{ ...nameStyle, background: 'var(--sapList_FooterBackground)', color: 'var(--sapContent_ContrastColor)' }}>Celkem za období:</td>
              {data.techniky.map(t => (
                <td key={t} style={{ ...colStyle, background: 'var(--sapList_FooterBackground)', color: 'var(--sapContent_ContrastColor)' }}>
                  {data.total!.technikyCounts[t] ?? 0}
                </td>
              ))}
              <td style={{ ...colStyle, background: 'var(--sapList_FooterBackground)', color: 'var(--sapContent_ContrastColor)' }}>{data.total.nevyplneno}</td>
              <td style={{ ...colStyle, fontWeight: 800, background: 'var(--sapHighlightColor)', color: '#fff' }}>{data.total.celkem}</td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}

export default function StatisticsPage() {
  const [od, setOd] = useState('')
  const [doDate, setDoDate] = useState('')
  const [resetKey, setResetKey] = useState(0)
  const [view, setView] = useState<'plan' | 'pristroje' | 'vytizeni'>('plan')
  const [typ, setTyp] = useState<'fyzici' | 'lekari'>('fyzici')

  const { data: statsData, isLoading: statsLoading, isError: statsError } = useStatistics({
    zahajeniOd: od || undefined,
    zahajeniDo: doDate || undefined
  })

  const clear = () => { setOd(''); setDoDate(''); setResetKey(k => k + 1) }

  const fmt = (d: Date | null) => d
    ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    : ''

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div style={{ padding: '12px 16px', borderBottom: '1px solid var(--sapList_BorderColor)', flexShrink: 0 }}>
        <div style={{ fontSize: 20, fontWeight: 600, marginBottom: 8 }}>Statistika</div>
        <FlexBox gap="16px" alignItems="End" wrap="Wrap">
          <FlexBox direction="Column" gap="4px">
            <Label>Zahájení (od – do):</Label>
            <DateRangePicker
              key={resetKey}
              formatPattern="yyyy-MM-dd"
              placeholder="od – do"
              style={{ width: 180 }}
              onChange={(e: any) => {
                setOd(fmt(e.target.startDateValue))
                setDoDate(fmt(e.target.endDateValue))
              }}
            />
          </FlexBox>
          {(od || doDate) && <Button design="Transparent" onClick={clear}>Zrušit filtr</Button>}
        </FlexBox>
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        <FlexBox gap="12px" alignItems="Center" style={{ padding: '12px 16px', borderBottom: '1px solid var(--sapList_BorderColor)' }}>
          <SegmentedButton onSelectionChange={(e: any) => setView(e.detail.selectedItems[0]?.dataset.key ?? 'plan')}>
            <SegmentedButtonItem data-key="plan" selected={view === 'plan'}>Plány – statistika</SegmentedButtonItem>
            <SegmentedButtonItem data-key="pristroje" selected={view === 'pristroje'}>Přístroje & Lokality</SegmentedButtonItem>
            <SegmentedButtonItem data-key="vytizeni" selected={view === 'vytizeni'}>Vytížení přístrojů</SegmentedButtonItem>
          </SegmentedButton>

          {view === 'plan' && (
            <SegmentedButton onSelectionChange={(e: any) => setTyp(e.detail.selectedItems[0]?.dataset.key ?? 'fyzici')}>
              <SegmentedButtonItem data-key="fyzici" selected={typ === 'fyzici'}>Fyzici</SegmentedButtonItem>
              <SegmentedButtonItem data-key="lekari" selected={typ === 'lekari'}>Lékaři</SegmentedButtonItem>
            </SegmentedButton>
          )}
        </FlexBox>

        {view === 'plan' && (
          <>
            <div style={{ padding: '12px 16px 4px', fontSize: 13, color: 'var(--sapContent_LabelColor)' }}>
              Ve statistice je rozhodující datum simulace, podle kterého se rozřazuje do jednotlivých měsíců/roků.
            </div>
            <PlanStatisticsTable od={od} doDate={doDate} typ={typ} />
          </>
        )}

        {view === 'pristroje' && (
          <>
            {statsLoading && <BusyIndicator active style={{ display: 'block', margin: '40px auto' }} />}
            {statsError && <MessageStrip design="Negative" style={{ margin: 16 }}>Chyba při načítání statistik</MessageStrip>}
            {statsData && (
              <FlexBox wrap="Wrap" gap="16px" style={{ padding: 16 }}>
                <StatBlock title="Přístroje (dle kurzů)" items={statsData.pristroje} />
                <StatBlock title="Lokality (dle kurzů)" items={statsData.lokality} />
              </FlexBox>
            )}
          </>
        )}

        {view === 'vytizeni' && <VytizeniPristroju />}
      </div>
    </div>
  )
}
