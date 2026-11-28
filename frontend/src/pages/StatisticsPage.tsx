import { useState } from 'react'
import {
  BusyIndicator, Button, Card, CardHeader, DateRangePicker, Label, MessageStrip,
  SegmentedButton, SegmentedButtonItem, Tab, TabContainer, Title
} from '@ui5/webcomponents-react'
import { BarChart } from '@ui5/webcomponents-react-charts'
import { useStatistics, usePlanStatistics } from '../api/statistics'
import type { StatItem } from '../api/types'
import VytizeniPristroju from '../components/VytizeniPristroju'
import './StatisticsPage.css'

const TOP_LIMIT = 10
const formatDate = (date?: Date | null) => date
  ? `${date.getFullYear()}-${String(date.getMonth() + 1).padStart(2, '0')}-${String(date.getDate()).padStart(2, '0')}`
  : ''

function StatBlock({ title, items }: { title: string; items: StatItem[] }) {
  const [showValues, setShowValues] = useState(false)
  const [expanded, setExpanded] = useState(false)
  const total = items.reduce((sum, item) => sum + item.count, 0)
  const shown = expanded ? items : items.slice(0, TOP_LIMIT)

  return (
    <Card header={<CardHeader titleText={title} subtitleText={`${total.toLocaleString('cs-CZ')} kurzů`} />}>
      <div className="statistics-card-body">
        {items.length === 0 ? <p className="statistics-muted">Žádná data</p> : (
          <>
            {showValues ? (
              <table className="statistics-table" aria-label={title}>
                <thead><tr><th scope="col">Název</th><th scope="col">Počet</th></tr></thead>
                <tbody>
                  {shown.map(item => (
                    <tr key={item.label}><th scope="row">{item.label}</th><td>{item.count}</td></tr>
                  ))}
                </tbody>
              </table>
            ) : (
              <BarChart
                dataset={shown.map(({ label, count }) => ({ label, count }))}
                dimensions={[{ accessor: 'label' }]}
                measures={[{ accessor: 'count', label: 'Počet kurzů' }]}
                noLegend
                style={{ height: Math.max(160, shown.length * 32 + 40) }}
              />
            )}
            <div className="statistics-toolbar">
              <Button design="Transparent" onClick={() => setShowValues(value => !value)}>
                {showValues ? 'Zobrazit graf' : 'Zobrazit hodnoty'}
              </Button>
              {items.length > TOP_LIMIT && (
                <Button design="Transparent" onClick={() => setExpanded(value => !value)}>
                  {expanded ? `Prvních ${TOP_LIMIT}` : `Zobrazit vše (${items.length})`}
                </Button>
              )}
            </div>
          </>
        )}
      </div>
    </Card>
  )
}
type PlanRole = 'fyzici' | 'lekari'

function PlanStatisticsTable({ od, doDate, typ }: { od: string; doDate: string; typ: PlanRole }) {
  const { data, isLoading, isError } = usePlanStatistics({ od: od || undefined, doDate: doDate || undefined, typ })

  if (isLoading) return <BusyIndicator active />
  if (isError) return <MessageStrip design="Negative" hideCloseButton>Chyba při načítání statistik</MessageStrip>
  if (!data?.rows.length) return <p className="statistics-muted">Žádná data pro vybraný filtr</p>
  const { techniky, rows, total } = data

  return (
    <div className="statistics-table-frame" role="region" aria-label="Plány podle techniky" tabIndex={0}>
      <table className="statistics-table statistics-plan-table">
        <thead>
          <tr>
            <th scope="col">Jméno</th>
            <th scope="col">Celkem</th>
            {techniky.map(t => <th key={t} scope="col">{t}</th>)}
            <th scope="col">Nevyplněno</th>
          </tr>
        </thead>
        <tbody>
          {rows.map((row, index) => (
            <tr key={`${row.jmeno}-${index}`}>
              <th scope="row">{row.jmeno}</th>
              <td className="statistics-total">{row.celkem}</td>
              {techniky.map(t => <td key={t}>{row.technikyCounts[t] ?? 0}</td>)}
              <td>{row.nevyplneno}</td>
            </tr>
          ))}
        </tbody>
        {total && rows.length > 1 && (
          <tfoot>
            <tr>
              <th scope="row">Celkem za období</th>
              <td>{total.celkem}</td>
              {techniky.map(t => <td key={t}>{total.technikyCounts[t] ?? 0}</td>)}
              <td>{total.nevyplneno}</td>
            </tr>
          </tfoot>
        )}
      </table>
    </div>
  )
}

function CourseStatistics({ od, doDate }: { od: string; doDate: string }) {
  const { data, isLoading, isError } = useStatistics({ zahajeniOd: od || undefined, zahajeniDo: doDate || undefined })
  if (isLoading) return <BusyIndicator active />
  if (isError) return <MessageStrip design="Negative" hideCloseButton>Chyba při načítání statistik</MessageStrip>
  if (!data) return null

  return (
    <div className="statistics-card-grid">
      <StatBlock title="Přístroje" items={data.pristroje} />
      <StatBlock title="Lokality" items={data.lokality} />
    </div>
  )
}

export default function StatisticsPage() {
  const [od, setOd] = useState('')
  const [doDate, setDoDate] = useState('')
  const [rangeValue, setRangeValue] = useState('')
  const [view, setView] = useState(0)
  const [typ, setTyp] = useState<PlanRole>('fyzici')

  const dateFilter = (id: string) => (
    <>
      <div className="statistics-field">
        <Label for={id}>Datum zahájení</Label>
        <DateRangePicker
          id={id}
          value={rangeValue}
          formatPattern="yyyy-MM-dd"
          placeholder="Od – do"
          onChange={event => {
            if (!event.detail.valid) return
            setRangeValue(event.detail.value)
            setOd(formatDate(event.target.startDateValue))
            setDoDate(formatDate(event.target.endDateValue))
          }}
        />
      </div>
      {(od || doDate) && (
        <Button design="Transparent" onClick={() => {
          setOd('')
          setDoDate('')
          setRangeValue('')
        }}>Zrušit období</Button>
      )}
    </>
  )

  return (
    <section className="statistics-page" aria-labelledby="statistics-title" tabIndex={0}>
      <div className="statistics-heading">
        <Title id="statistics-title" level="H1" size="H3">Statistika</Title>
      </div>
      <TabContainer
        contentBackgroundDesign="Transparent"
        onTabSelect={event => setView(event.detail.tabIndex)}
      >
        <Tab text="Plány" selected={view === 0}>
          <div className="statistics-panel">
            <div className="statistics-toolbar">
              <SegmentedButton accessibleName="Skupina pracovníků" onSelectionChange={event => {
                setTyp(event.detail.selectedItems[0]?.dataset.key === 'lekari' ? 'lekari' : 'fyzici')
              }}>
                <SegmentedButtonItem data-key="fyzici" selected={typ === 'fyzici'}>Fyzici</SegmentedButtonItem>
                <SegmentedButtonItem data-key="lekari" selected={typ === 'lekari'}>Lékaři</SegmentedButtonItem>
              </SegmentedButton>
              {dateFilter('statistics-plan-date')}
            </div>
            {view === 0 && <PlanStatisticsTable od={od} doDate={doDate} typ={typ} />}
          </div>
        </Tab>
        <Tab text="Přístroje a lokality" selected={view === 1}>
          <div className="statistics-panel">
            <div className="statistics-toolbar">{dateFilter('statistics-course-date')}</div>
            {view === 1 && <CourseStatistics od={od} doDate={doDate} />}
          </div>
        </Tab>
        <Tab text="Vytížení přístrojů" selected={view === 2}>
          <div className="statistics-panel">{view === 2 && <VytizeniPristroju />}</div>
        </Tab>
      </TabContainer>
    </section>
  )
}
