import { useState } from 'react'
import {
  DynamicPage, DynamicPageTitle, DynamicPageHeader,
  Label, FlexBox, Card, CardHeader, DatePicker, Button,
  BusyIndicator, MessageStrip, Text
} from '@ui5/webcomponents-react'
import { BarChart } from '@ui5/webcomponents-react-charts'
import { useStatistics } from '../api/statistics'
import type { StatItem } from '../api/types'

function StatBlock({ title, items, maxCount }: { title: string; items: StatItem[]; maxCount: number }) {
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
                chartConfig={{ xAxisConfig: { domain: [0, maxCount] } }}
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

  const { data, isLoading, isError } = useStatistics({
    zahajeniOd: od || undefined,
    zahajeniDo: doDate || undefined
  })

  const clear = () => { setOd(''); setDoDate('') }

  return (
    <DynamicPage
      titleArea={
        <DynamicPageTitle heading={<Label style={{ fontSize: 20, fontWeight: 600 }}>Statistika</Label>} />
      }
      headerArea={
        <DynamicPageHeader>
          <FlexBox gap="16px" alignItems="End" wrap="Wrap">
            <FlexBox direction="Column" gap="4px">
              <Label>Zahájení od:</Label>
              <DatePicker
                key={`od-${od}`}
                value={od}
                formatPattern="yyyy-MM-dd"
                onChange={(e: any) => setOd(e.detail.value ?? '')}
              />
            </FlexBox>
            <FlexBox direction="Column" gap="4px">
              <Label>Zahájení do:</Label>
              <DatePicker
                key={`do-${doDate}`}
                value={doDate}
                formatPattern="yyyy-MM-dd"
                onChange={(e: any) => setDoDate(e.detail.value ?? '')}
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
          {(() => {
            const globalMax = Math.max(
              1,
              ...data.pristroje.map(i => i.count),
              ...data.lokality.map(i => i.count),
              ...data.fyzici.map(i => i.count),
              ...data.lekari.map(i => i.count)
            )
            return (
              <>
                <StatBlock title="Přístroje (dle kurzů)" items={data.pristroje} maxCount={globalMax} />
                <StatBlock title="Lokality (dle kurzů)" items={data.lokality} maxCount={globalMax} />
                <StatBlock title="Fyzici (dle sérií)" items={data.fyzici} maxCount={globalMax} />
                <StatBlock title="Lékaři (dle sérií)" items={data.lekari} maxCount={globalMax} />
              </>
            )
          })()}
        </FlexBox>
      )}
    </DynamicPage>
  )
}
