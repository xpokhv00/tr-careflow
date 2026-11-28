import { useState } from 'react'
import { BusyIndicator, Button, Card, CardHeader, DatePicker, Label, MessageStrip, StepInput } from '@ui5/webcomponents-react'
import { usePristrojeDoporuceni, type PristrojVytizeniDto } from '../api/pristroje'
import { DenniGraf } from './PristrojeTabulka'

function formatDay(iso: string, includeYear = false) {
  const [year, month, day] = iso.split('-')
  return `${Number(day)}.${Number(month)}.${includeYear ? year : ''}`
}

function MachineChart({ machine, fractions, scale }: { machine: PristrojVytizeniDto; fractions: number; scale: number }) {
  const { nazev, doporuceno, nejblizsiStart, kapacita, volnaMistaMin, dny } = machine
  const start = nejblizsiStart ? `Začátek ${formatDay(nejblizsiStart, true)}` : 'Bez volného termínu'

  return (
    <Card className="statistics-load-card" header={
      <CardHeader titleText={nazev} subtitleText={start} additionalText={doporuceno ? 'Doporučeno' : undefined} />
    }>
      <div className="statistics-load-card-body">
        {dny.length > 0 ? (
          <div className="statistics-load-chart">
            <div className="statistics-load-axis" aria-hidden="true"><span>{scale}</span><span>0</span></div>
            <DenniGraf p={machine} pocetFrakci={fractions} scale={scale} />
            <div className="statistics-load-dates">
              <time dateTime={dny[0].datum}>{formatDay(dny[0].datum)}</time>
              {dny.length > 1 && <time dateTime={dny[dny.length - 1].datum}>{formatDay(dny[dny.length - 1].datum)}</time>}
            </div>
          </div>
        ) : <p className="statistics-muted">Žádná denní data</p>}
        <div className="statistics-load-metrics">
          {volnaMistaMin != null && <span title="Nejméně volných míst v jednom dni kurzu">Volná místa <strong>{volnaMistaMin}</strong></span>}
          {kapacita != null && <span>Kapacita <strong>{kapacita}</strong></span>}
        </div>
      </div>
    </Card>
  )
}

/** Statistics: load of LU1–LU5 from the ARIA schedule — on which machine can a new patient start soonest. */
export default function VytizeniPristroju() {
  const [od, setOd] = useState<string>('')                  // empty = today
  const [frakci, setFrakci] = useState<number | undefined>() // undefined = typical from data
  const { data, isLoading, isFetching, isError } = usePristrojeDoporuceni({ od: od || undefined, frakci })
  const peak = data?.pristroje.reduce((highest, machine) =>
    Math.max(highest, machine.kapacita ?? 0, ...machine.dny.map(day => day.pacientu)), 0) ?? 0
  const scale = Math.max(10, Math.ceil(peak / 10) * 10)

  return (
    <>
      <div className="statistics-toolbar">
        <div className="statistics-field">
          <Label for="statistics-load-date">Nejdříve od</Label>
          <DatePicker id="statistics-load-date" formatPattern="yyyy-MM-dd" value={od} placeholder="Dnes"
            onChange={event => setOd(event.detail.valid ? event.detail.value : '')} />
        </div>
        <div className="statistics-field">
          <Label for="statistics-load-fractions">Počet frakcí</Label>
          <StepInput id="statistics-load-fractions" min={1} max={60} value={frakci ?? data?.pocetFrakci ?? 18}
            onChange={event => setFrakci(Number(event.target.value))} />
        </div>
        {frakci !== undefined && <Button design="Transparent" onClick={() => setFrakci(undefined)}>Podle dat</Button>}
        {isFetching && !isLoading && <BusyIndicator active size="S" />}
      </div>

      {isLoading && <BusyIndicator active />}
      {isError && <MessageStrip design="Negative" hideCloseButton>Vytížení se nepodařilo načíst</MessageStrip>}
      {data?.upozorneni && <MessageStrip design="Critical" hideCloseButton>{data.upozorneni}</MessageStrip>}
      {data && (data.pristroje.length === 0 ? <p className="statistics-muted">Žádná data o přístrojích</p> : (
        <section className="statistics-load-dashboard" aria-label="Denní vytížení přístrojů">
          <div className="statistics-load-key">
            <ul aria-label="Legenda">
              <li><i className="statistics-load-booked" />Rezervace</li>
              <li><i className="statistics-load-estimate" />Odhad</li>
              <li><i className="statistics-load-full" />Plno</li>
              <li><i className="statistics-load-course" />Dny kurzu</li>
            </ul>
            {data.dataDo && <span>ARIA do {formatDay(data.dataDo, true)}</span>}
          </div>
          <div className="statistics-load-grid">
            {data.pristroje.map(machine => (
              <MachineChart key={machine.machineId} machine={machine} fractions={data.pocetFrakci} scale={scale} />
            ))}
          </div>
        </section>
      ))}
    </>
  )
}
