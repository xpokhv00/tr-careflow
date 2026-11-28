import { useMemo, useState, type ComponentProps } from 'react'
import { AnalyticalTable, BusyIndicator, Button, DateRangePicker, FlexBox, Input, Label, MessageStrip } from '@ui5/webcomponents-react'
import { useArchiv, type ArchivKurzDto, type ArchivSerieDto } from '../api/archiv'
import FilterComboBox from '../components/FilterComboBox'
import { useTableColumnSettings } from '../components/useTableColumnSettings'
import { RodneCisloCell } from '../rodneCislo'

interface ArchivRadek {
  serie: ArchivSerieDto
  kurz?: ArchivKurzDto
}

const prazdneHledani = { rodneCislo: '', lastName: '', firstName: '' }
const textoveFiltry = [
  { klic: 'rodneCislo', popisek: 'Rodné číslo' },
  { klic: 'lastName', popisek: 'Příjmení' },
  { klic: 'firstName', popisek: 'Jméno' },
] as const
const datumoveFiltry = [
  { klic: 'ctSimDatum', popisek: 'Simulace' },
  { klic: 'zahajeniDatum', popisek: 'Zahájení' },
  { klic: 'zakresleniDatum', popisek: 'Zakreslení' },
] as const

interface Rozsah { od: string; do: string }
type Rozsahy = Partial<Record<typeof datumoveFiltry[number]['klic'], Rozsah>>

const cislice = (hodnota: string) => hodnota.replace(/\D/g, '')
const normalizovatJmeno = (hodnota: string) =>
  hodnota.trim().toLocaleLowerCase('cs').normalize('NFD').replace(/\p{Diacritic}/gu, '')
const den = (datum: Date | null) => datum
  ? `${datum.getFullYear()}-${String(datum.getMonth() + 1).padStart(2, '0')}-${String(datum.getDate()).padStart(2, '0')}`
  : ''

function datumSedi(hodnota: string | undefined, rozsah: Rozsah | undefined) {
  if (!rozsah?.od && !rozsah?.do) return true
  const datum = hodnota?.slice(0, 10)
  return Boolean(datum && (!rozsah.od || datum >= rozsah.od) && (!rozsah.do || datum <= rozsah.do))
}

const datum = (iso?: string) => {
  if (!iso) return ''
  const [y, m, d] = iso.slice(0, 10).split('-')
  return `${Number(d)}.${Number(m)}.${y}`
}
const datumSort = (a: { values: Record<string, string> }, b: { values: Record<string, string> }, id: string) =>
  (a.values[id] ?? '').localeCompare(b.values[id] ?? '')
const ano = (v?: boolean) => v ? '✓' : ''

const moznostiFiltru = (hodnoty: (string | undefined)[]) =>
  [...new Set(hodnoty.filter((v): v is string => !!v))]
    .sort((a, b) => a.localeCompare(b, 'cs'))
    .map(value => ({ value, text: value }))

const sloupce: ComponentProps<typeof AnalyticalTable>['columns'] = [
  { Header: 'Rodné číslo', id: 'rc', width: 120, accessor: ({ serie }) => serie.rodneCislo,
    Cell: RodneCisloCell },
  { Header: 'Pacient', id: 'pacient', minWidth: 150, accessor: ({ serie }) => `${serie.lastName} ${serie.firstName}` },
  { Header: 'Série', id: 'serie', width: 70, accessor: ({ serie }) => serie.serieName },
  { Header: 'Kurz', id: 'kurz', width: 85, accessor: ({ kurz }) => kurz?.name ?? '–' },
  { Header: 'Technologie', id: 'technologie', minWidth: 100, accessor: ({ kurz }) => kurz?.urychlovac },
  { Header: 'Technika', id: 'technika', minWidth: 100, accessor: ({ kurz }) => kurz?.technika },
  { Header: 'Lokalita', id: 'lokalita', minWidth: 120, accessor: ({ kurz }) => kurz?.lokalita },
  { Header: 'Frakce', id: 'frakce', width: 70, accessor: ({ kurz }) => kurz?.pocetFrakci },
  { Header: 'Zahájení', id: 'zahajeni', width: 100, accessor: ({ serie }) => serie.zahajeniDatum,
    Cell: ({ value }) => datum(value), sortType: datumSort },
  { Header: 'Naplánováno', id: 'naplanovano', width: 105, accessor: ({ kurz }) => ano(kurz?.naplanovano) },
  { Header: 'Ověřeno', id: 'overeno', width: 85, accessor: ({ kurz }) => ano(kurz?.overeno) },
  { Header: 'Staženo', id: 'stazeno', minWidth: 110, accessor: ({ serie }) => serie.stazeno },
  { Header: 'Lékař', id: 'lekar', minWidth: 120, accessor: ({ serie }) => serie.lekar },
  { Header: 'Simulace', id: 'simulace', width: 100, accessor: ({ serie }) => serie.ctSimDatum,
    Cell: ({ value }) => datum(value), sortType: datumSort },
  { Header: 'Zakreslení', id: 'zakresleni', width: 100, accessor: ({ serie }) => serie.zakresleniDatum,
    Cell: ({ value }) => datum(value), sortType: datumSort },
  { Header: 'Plánuje', id: 'planuje', minWidth: 110, accessor: ({ serie }) => serie.planuje },
  { Header: 'Poznámka k sérii', id: 'serieNote', minWidth: 140, accessor: ({ serie }) => serie.note },
  { Header: 'Poznámka ke kurzu', id: 'kurzNote', minWidth: 140, accessor: ({ kurz }) => kurz?.note },
]

export default function ArchivPage() {
  const { data = [], isLoading, isError } = useArchiv()
  const [hledani, setHledani] = useState(prazdneHledani)
  const [rozsahy, setRozsahy] = useState<Rozsahy>({})
  const [resetKey, setResetKey] = useState(0)
  const [technologie, setTechnologie] = useState('')
  const [technika, setTechnika] = useState('')
  const [lokalita, setLokalita] = useState('')
  const table = useTableColumnSettings('archiv', sloupce)

  const moznosti = useMemo(() => {
    const kurzy = data.flatMap(serie => serie.kurzy)
    return {
      technologie: moznostiFiltru(kurzy.map(kurz => kurz.urychlovac)),
      technika: moznostiFiltru(kurzy.map(kurz => kurz.technika)),
      lokalita: moznostiFiltru(kurzy.map(kurz => kurz.lokalita)),
    }
  }, [data])

  const filtrKurzu = Boolean(technologie || technika || lokalita)
  const nejakyFiltr = filtrKurzu || Object.values(hledani).some(Boolean) ||
    Object.values(rozsahy).some(rozsah => rozsah.od || rozsah.do)
  const radky = useMemo(() => {
    const rodneCislo = cislice(hledani.rodneCislo)
    const prijmeni = normalizovatJmeno(hledani.lastName)
    const jmeno = normalizovatJmeno(hledani.firstName)

    return data.filter(serie =>
      (!rodneCislo || cislice(serie.rodneCislo).includes(rodneCislo)) &&
      (!prijmeni || normalizovatJmeno(serie.lastName).includes(prijmeni)) &&
      (!jmeno || normalizovatJmeno(serie.firstName).includes(jmeno)) &&
      datumoveFiltry.every(({ klic }) => datumSedi(serie[klic], rozsahy[klic]))
    ).flatMap<ArchivRadek>(serie => {
      if (serie.kurzy.length === 0) return filtrKurzu ? [] : [{ serie }]
      return serie.kurzy
        .filter(kurz =>
          (!technologie || kurz.urychlovac === technologie) &&
          (!technika || kurz.technika === technika) &&
          (!lokalita || kurz.lokalita === lokalita))
        .map(kurz => ({ serie, kurz }))
    })
  }, [data, hledani, rozsahy, filtrKurzu, technologie, technika, lokalita])

  const zrusitFiltry = () => {
    setHledani(prazdneHledani)
    setRozsahy({})
    setResetKey(key => key + 1)
    setTechnologie('')
    setTechnika('')
    setLokalita('')
  }

  return (
    <div style={{ height: '100%', overflow: 'auto', padding: 16, boxSizing: 'border-box', background: 'var(--sapBackgroundColor)', color: 'var(--sapTextColor)' }}>
      <FlexBox direction="Column" gap="12px">
        <FlexBox justifyContent="SpaceBetween" alignItems="Center" gap="8px" wrap="Wrap">
          <div style={{ fontSize: 20, fontWeight: 600 }}>Archiv pacientů</div>
          {table.settings}
        </FlexBox>
        <FlexBox gap="12px" alignItems="End" wrap="Wrap">
          {textoveFiltry.map(({ klic, popisek }) => (
            <FlexBox key={klic} direction="Column" gap="2px">
              <Label>{popisek}</Label>
              <Input accessibleName={popisek} value={hledani[klic]} style={{ width: 140 }}
                onInput={({ target }) => setHledani(previous => ({ ...previous, [klic]: target.value }))} />
            </FlexBox>
          ))}
          <FlexBox direction="Column" gap="2px">
            <Label>Technologie</Label>
            <FilterComboBox label="Technologie" options={moznosti.technologie} value={technologie}
              onChange={setTechnologie} emptyLabel="Všechny technologie" width={170} />
          </FlexBox>
          <FlexBox direction="Column" gap="2px">
            <Label>Technika</Label>
            <FilterComboBox label="Technika" options={moznosti.technika} value={technika}
              onChange={setTechnika} emptyLabel="Všechny techniky" width={170} />
          </FlexBox>
          <FlexBox direction="Column" gap="2px">
            <Label>Lokalita</Label>
            <FilterComboBox label="Lokalita" options={moznosti.lokalita} value={lokalita}
              onChange={setLokalita} emptyLabel="Všechny lokality" width={170} />
          </FlexBox>
          {datumoveFiltry.map(({ klic, popisek }) => (
            <FlexBox key={klic} direction="Column" gap="2px">
              <Label>{popisek}</Label>
              <DateRangePicker key={resetKey} accessibleName={popisek} formatPattern="yyyy-MM-dd"
                placeholder="od – do" style={{ width: 170 }}
                onChange={({ detail, target }) => {
                  if (!detail.valid) return
                  const rozsah = { od: den(target.startDateValue), do: den(target.endDateValue) }
                  setRozsahy(previous => ({ ...previous, [klic]: rozsah }))
                }} />
            </FlexBox>
          ))}
          {nejakyFiltr && <Button design="Transparent" onClick={zrusitFiltry}>Zrušit filtry</Button>}
        </FlexBox>
        {isLoading && <BusyIndicator active />}
        {isError && <MessageStrip design="Negative" hideCloseButton>Archiv se nepodařilo načíst</MessageStrip>}
        {!isLoading && !isError && (
          <AnalyticalTable
            data={radky}
            columns={table.columns}
            sortable
            rowHeight={40}
            visibleRows={Math.max(1, Math.min(radky.length, 16))}
            noDataText={nejakyFiltr ? 'Žádné záznamy neodpovídají filtrům' : 'Archiv je prázdný'}
          />
        )}
      </FlexBox>
    </div>
  )
}
