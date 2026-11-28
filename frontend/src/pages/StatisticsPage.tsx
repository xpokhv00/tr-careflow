import { useState } from 'react'
import {
  DynamicPage, DynamicPageTitle, DynamicPageHeader,
  Label, FlexBox, Card, CardHeader, DateRangePicker, Button,
  BusyIndicator, MessageStrip, Text
} from '@ui5/webcomponents-react'
import { BarChart } from '@ui5/webcomponents-react-charts'
import { useStatistics } from '../api/statistics'
import type { StatItem } from '../api/types'

function StatBlock({ title, items }: { title: string; items: StatItem[] }) {
  const total = items.reduce((sum, i) => sum + i.count, 0)
  return (
    <Card
      header={<CardHeader titleText={title} subtitleText={`Celkem: ${total}`} />}
      style={{ width: 520, maxWidth: '100%' }}
    >
      <div style={{ padding: '8px 12px' }}>
        {items.length === 0
          ? <Text style={{ padding: 12, display: 'block' }}>Žádná data</Text>
          : (
            <>
              <BarChart
                dataset={items}
                dimensions={[{ accessor: 'label' }]}
                measures={[{ accessor: 'count', label: 'Počet' }]}
                style={{ height: Math.max(160, items.length * 34 + 40) }}
              />
              <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13, marginTop: 8 }}>
                <thead>
                  <tr style={{ background: 'var(--sapList_HeaderBackground)' }}>
                    <th style={{ padding: '6px 10px', textAlign: 'left', borderBottom: '1px solid var(--sapList_BorderColor)' }}>Název</th>
                    <th style={{ padding: '6px 10px', textAlign: 'right', borderBottom: '1px solid var(--sapList_BorderColor)', width: 90 }}>Počet</th>
                  </tr>
                </thead>
                <tbody>
                  {items.map(i => (
                    <tr key={i.label} style={{ borderBottom: '1px solid var(--sapList_BorderColor)' }}>
                      <td style={{ padding: '6px 10px' }}>{i.label}</td>
                      <td style={{ padding: '6px 10px', textAlign: 'right' }}>{i.count}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            </>
          )}
      </div>
    </Card>
  )
}

export default function StatisticsPage() {
  const [od, setOd] = useState('')
  const [doDate, setDoDate] = useState('')
  const [resetKey, setResetKey] = useState(0)

  const { data, isLoading, isError } = useStatistics({
    zahajeniOd: od || undefined,
    zahajeniDo: doDate || undefined
  })

  const clear = () => { setOd(''); setDoDate(''); setResetKey(k => k + 1) }

  const fmt = (d: Date | null) => d
    ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
    : ''

  return (
    <DynamicPage
      titleArea={
        <DynamicPageTitle heading={<Label style={{ fontSize: 20, fontWeight: 600 }}>Statistika</Label>} />
      }
      headerArea={
        <DynamicPageHeader>
          <FlexBox gap="16px" alignItems="End" wrap="Wrap">
            <FlexBox direction="Column" gap="4px">
              <Label>Zahájení (od – do):</Label>
              <DateRangePicker
                key={resetKey}
                formatPattern="yyyy-MM-dd"
                style={{ width: 280 }}
                onChange={(e: any) => {
                  setOd(fmt(e.target.startDateValue))
                  setDoDate(fmt(e.target.endDateValue))
                }}
              />
            </FlexBox>
            {(od || doDate) && <Button design="Transparent" onClick={clear}>Zrušit filtr</Button>}
          </FlexBox>
        </DynamicPageHeader>
      }
    >
      {isLoading && <BusyIndicator active style={{ display: 'block', margin: '40px auto' }} />}
      {isError && <MessageStrip design="Negative" style={{ margin: 16 }}>Chyba při načítání statistik</MessageStrip>}
      {data && (
        <FlexBox wrap="Wrap" gap="16px" style={{ padding: 16 }}>
          <StatBlock title="Přístroje (dle kurzů)" items={data.pristroje} />
          <StatBlock title="Lokality (dle kurzů)" items={data.lokality} />
          <StatBlock title="Fyzici (dle sérií)" items={data.fyzici} />
          <StatBlock title="Lékaři (dle sérií)" items={data.lekari} />
        </FlexBox>
      )}
    </DynamicPage>
  )
}
