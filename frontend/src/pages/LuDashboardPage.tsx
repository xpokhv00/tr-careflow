import { useState } from 'react'
import { BusyIndicator, Button, DatePicker, MessageStrip } from '@ui5/webcomponents-react'
import { BarChart } from '@ui5/webcomponents-react-charts'
import '@ui5/webcomponents-icons/dist/slim-arrow-left.js'
import '@ui5/webcomponents-icons/dist/slim-arrow-right.js'
import { useLuDashboard } from '../api/luDashboard'
import type { LuDashboardDto, LuDashboardKpisDto, LuDashboardMachineDto } from '../api/types'
import './LuDashboardPage.css'

const minDate = '0001-01-04'
const maxDate = '9999-12-28'
const numberFormat = new Intl.NumberFormat('cs-CZ')
const pragueDate = new Intl.DateTimeFormat('en-CA', {
  timeZone: 'Europe/Prague', year: 'numeric', month: '2-digit', day: '2-digit'
})
const dayLabel = new Intl.DateTimeFormat('cs-CZ', { timeZone: 'UTC', day: 'numeric', month: 'numeric' })
const weekdayLabel = new Intl.DateTimeFormat('cs-CZ', { timeZone: 'UTC', weekday: 'short' })
const kpiCards: { key: keyof LuDashboardKpisDto; label: string }[] = [
  { key: 'treatmentPatients', label: 'Počet ozařovaných pacientů' },
  { key: 'newSetups', label: 'Počet nových nastavení' },
  { key: 'pediatricPatients', label: 'Počet dětských pacientů' },
  { key: 'stereotacticPatients', label: 'Počet stereotaktických pacientů' },
  { key: 'interruptedPatients', label: 'Počet přerušených pacientů' }
]

function todayInPrague() {
  const parts = pragueDate.formatToParts(new Date())
  const part = (type: string) => parts.find(item => item.type === type)?.value
  return `${part('year')}-${part('month')}-${part('day')}`
}

function changeDay(date: string, step: number) {
  const utc = new Date(`${date}T00:00:00Z`)
  utc.setUTCDate(utc.getUTCDate() + step)
  return utc.toISOString().slice(0, 10)
}

function ProgressChart({ machines }: { machines: LuDashboardMachineDto[] }) {
  return (
    <section className="lu-panel" aria-labelledby="lu-progress-title">
      <h2 id="lu-progress-title">Průběh ozařování</h2>
      <div className="lu-chart">
        <BarChart
          dataset={machines.map(({ machineId, completedPatients, remainingPatients }) =>
            ({ machineId, completedPatients, remainingPatients }))}
          dimensions={[{ accessor: 'machineId' }]}
          measures={[
            { accessor: 'completedPatients', label: 'Ozářeno pacientů', stackId: 'progress', color: 'var(--sapChart_OrderedColor_1, #1675bd)' },
            { accessor: 'remainingPatients', label: 'Zbývá pacientů', stackId: 'progress', color: 'var(--sapChart_OrderedColor_3, #d17c00)' }
          ]}
          style={{ height: Math.max(272, 272 + (machines.length - 5) * 36) }}
        />
      </div>
      <ul className="lu-sr-only">
        {machines.map(machine => (
          <li key={machine.machineId}>
            {machine.machineId}, ozářeno {machine.completedPatients}, zbývá {machine.remainingPatients}
          </li>
        ))}
      </ul>
    </section>
  )
}

function MachineSchedule({ data }: { data: LuDashboardDto }) {
  return (
    <section className="lu-panel" aria-labelledby="lu-schedule-title">
      <h2 id="lu-schedule-title">Provoz ozařovacích přístrojů</h2>
      <div className="lu-table-scroll" role="region" aria-labelledby="lu-schedule-title" tabIndex={0}>
        <table className="lu-schedule" aria-describedby="lu-schedule-legend">
          <thead>
            <tr>
              <th scope="col">Přístroj</th>
              {data.dates.map(date => {
                const utc = new Date(`${date}T00:00:00Z`)
                return (
                  <th scope="col" key={date} className={date === data.date ? 'lu-selected-day' : undefined}>
                    <span className="lu-weekday">{weekdayLabel.format(utc)}</span>
                    <time dateTime={date} aria-current={date === data.date ? 'date' : undefined}>{dayLabel.format(utc)}</time>
                  </th>
                )
              })}
            </tr>
          </thead>
          <tbody>
            {data.machines.map(machine => (
              <tr key={machine.machineId}>
                <th scope="row">{machine.machineId}</th>
                {machine.days.map(day => (
                  <td key={day.date} className={day.date === data.date ? 'lu-selected-day' : undefined}>
                    <span className="lu-patient-count">{numberFormat.format(day.patientCount)}</span>
                    <span className="lu-scheduled-time">
                      {day.firstScheduledTime && day.lastScheduledTime
                        ? `${day.firstScheduledTime}–${day.lastScheduledTime}`
                        : <span aria-hidden="true">—</span>}
                    </span>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </div>
      <div id="lu-schedule-legend" className="lu-schedule-legend">
        <span>Počet pacientů</span>
        <span>Plánované časy ozařování</span>
      </div>
    </section>
  )
}

export default function LuDashboardPage() {
  const [date, setDate] = useState(todayInPrague)
  const { data, isPending, isError, refetch } = useLuDashboard(date)

  return (
    <main className="lu-dashboard">
      <header className="lu-toolbar">
        <h1>Dashboard</h1>
        <div className="lu-date-controls" role="group" aria-label="Výběr data">
          <Button icon="slim-arrow-left" tooltip="Předchozí den" accessibleName="Předchozí den"
            disabled={date <= minDate} onClick={() => setDate(current => changeDay(current, -1))} />
          <DatePicker
            className="lu-date-picker"
            accessibleName="Datum přehledu"
            valueFormat="yyyy-MM-dd"
            displayFormat="dd.MM.yyyy"
            value={date}
            minDate={minDate}
            maxDate={maxDate}
            onChange={event => {
              if (event.detail.valid && /^\d{4}-\d{2}-\d{2}$/.test(event.detail.value)) setDate(event.detail.value)
            }}
          />
          <Button icon="slim-arrow-right" tooltip="Následující den" accessibleName="Následující den"
            disabled={date >= maxDate} onClick={() => setDate(current => changeDay(current, 1))} />
        </div>
      </header>
      {isPending && <div className="lu-state" role="status"><BusyIndicator active /> Načítání přehledu…</div>}
      {isError && (
        <div className="lu-state">
          <MessageStrip design="Negative" hideCloseButton>Přehled se nepodařilo načíst.</MessageStrip>
          <Button onClick={() => void refetch()}>Zkusit znovu</Button>
        </div>
      )}
      {data && (
        <>
          <dl className="lu-kpis">
            {kpiCards.map(({ key, label }) => (
              <div className="lu-kpi" key={key}>
                <dt>{label}</dt>
                <dd>{numberFormat.format(data.kpis[key])}</dd>
              </div>
            ))}
          </dl>
          <div className="lu-detail">
            <ProgressChart machines={data.machines} />
            <MachineSchedule data={data} />
          </div>
        </>
      )}
    </main>
  )
}
