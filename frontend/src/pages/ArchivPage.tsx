import { useMemo, useState } from 'react'
import {
  AnalyticalTable, BusyIndicator, Button, FlexBox, Input, Label, MessageStrip, Option, SegmentedButton,
  SegmentedButtonItem, Select, Text
} from '@ui5/webcomponents-react'
import { useArchiv, type ArchivKurzDto, type ArchivSerieDto } from '../api/archiv'

type Row = Record<string, any>
/** One flat row of the "Kurzy" view: a course with its serie and patient. */
type KurzRadek = ArchivKurzDto & { serie: ArchivSerieDto }

/** 7510037115 → 751003/7115, as in the old application. */
const rc = (s?: string) => (s && s.length === 10 ? `${s.slice(0, 6)}/${s.slice(6)}` : s ?? '')
const datum = (iso?: string) => {
  if (!iso) return ''
  const [y, m, d] = iso.slice(0, 10).split('-')
  return `${Number(d)}.${Number(m)}.${y}`
}
/** Sort ISO dates correctly while showing them as d.m.yyyy. */
const datumSort = (a: any, b: any, id: string) => (a.values[id] ?? '').localeCompare(b.values[id] ?? '')
const ano = (v: boolean) => (v ? '✓' : '')

const unikatni = (hodnoty: (string | undefined)[]) =>
  [...new Set(hodnoty.filter((v): v is string => !!v))].sort((a, b) => a.localeCompare(b, 'cs'))

const td: React.CSSProperties = { padding: '4px 10px', borderBottom: '1px solid var(--sapList_BorderColor)', fontSize: 13 }
const th: React.CSSProperties = { ...td, fontWeight: 600, background: 'var(--sapList_HeaderBackground)', textAlign: 'left' }

/** Courses of one serie under its row — like the "+" sub-table in Access. */
function KurzyPodtabulka({ kurzy }: { kurzy: ArchivKurzDto[] }) {
  if (kurzy.length === 0) return <Text style={{ padding: '6px 40px', display: 'block', color: 'var(--sapContent_LabelColor)' }}>Bez kurzů</Text>
  return (
    <div style={{ padding: '6px 12px 10px 40px' }}>
      <table style={{ borderCollapse: 'collapse', minWidth: 640 }}>
        <thead>
          <tr>
            {['Kurz', 'Lokalita', 'Technika', 'Přístroj', 'Frakce', 'Naplánováno', 'Ověřeno', 'Poznámka'].map(h => <th key={h} style={th}>{h}</th>)}
          </tr>
        </thead>
        <tbody>
          {kurzy.map(k => (
            <tr key={k.kurzID}>
              <td style={td}>{k.name}</td>
              <td style={td}>{k.lokalita ?? '–'}</td>
              <td style={td}>{k.technika ?? '–'}</td>
              <td style={{ ...td, fontWeight: 600 }}>{k.urychlovac ?? '–'}</td>
              <td style={td}>{k.pocetFrakci ?? '–'}</td>
              <td style={{ ...td, textAlign: 'center' }}>{ano(k.naplanovano)}</td>
              <td style={{ ...td, textAlign: 'center' }}>{ano(k.overeno)}</td>
              <td style={td}>{k.note ?? ''}</td>
            </tr>
          ))}
        </tbody>
      </table>
    </div>
  )
}

/**
 * Read-only archive of finished series, modelled on the old Access form "Archiv pacientů": search by birth number
 * and name, courses with location / technique / machine, and a flat course view to sort and filter by machine.
 */
export default function ArchivPage() {
  const { data = [], isLoading, isError } = useArchiv()

  const [pohled, setPohled] = useState<'serie' | 'kurzy'>('serie')
  const [hledatRc, setHledatRc] = useState('')
  const [hledatPrijmeni, setHledatPrijmeni] = useState('')
  const [hledatJmeno, setHledatJmeno] = useState('')
  const [pristroj, setPristroj] = useState('')
  const [technika, setTechnika] = useState('')
  const [lokalita, setLokalita] = useState('')

  const vsechnyKurzy = useMemo(() => data.flatMap(s => s.kurzy), [data])
  const pristroje = useMemo(() => unikatni(vsechnyKurzy.map(k => k.urychlovac)), [vsechnyKurzy])
  const techniky = useMemo(() => unikatni(vsechnyKurzy.map(k => k.technika)), [vsechnyKurzy])
  const lokality = useMemo(() => unikatni(vsechnyKurzy.map(k => k.lokalita)), [vsechnyKurzy])

  const kurzSedi = (k: ArchivKurzDto) =>
    (!pristroj || k.urychlovac === pristroj) && (!technika || k.technika === technika) && (!lokalita || k.lokalita === lokalita)
  const filtrKurzu = !!(pristroj || technika || lokalita)

  const serie = useMemo(() => {
    const rcHledat = hledatRc.replace(/\D/g, '')
    const norm = (s: string) => s.toLocaleLowerCase('cs').normalize('NFD').replace(/\p{Diacritic}/gu, '')
    return data.filter(s =>
      (!rcHledat || s.rodneCislo.includes(rcHledat)) &&
      (!hledatPrijmeni || norm(s.lastName).includes(norm(hledatPrijmeni))) &&
      (!hledatJmeno || norm(s.firstName).includes(norm(hledatJmeno))) &&
      (!filtrKurzu || s.kurzy.some(kurzSedi)))
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [data, hledatRc, hledatPrijmeni, hledatJmeno, pristroj, technika, lokalita])

  const kurzy: KurzRadek[] = useMemo(
    () => serie.flatMap(s => s.kurzy.filter(kurzSedi).map(k => ({ ...k, serie: s }))),
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [serie, pristroj, technika, lokalita])

  const serieSloupce = useMemo(() => [
    { Header: 'Rodné číslo', id: 'rc', width: 120, accessor: (s: Row) => rc(s.rodneCislo) },
    { Header: 'Příjmení', accessor: 'lastName', minWidth: 120 },
    { Header: 'Jméno', accessor: 'firstName', minWidth: 100 },
    { Header: 'Série', accessor: 'serieName', width: 70 },
    { Header: 'Staženo', accessor: 'stazeno', minWidth: 110 },
    { Header: 'Lékař (konturace)', accessor: 'lekar', minWidth: 120 },
    { Header: 'Simulace', accessor: 'ctSimDatum', width: 100, Cell: ({ value }: any) => datum(value), sortType: datumSort },
    { Header: 'Zahájení', accessor: 'zahajeniDatum', width: 100, Cell: ({ value }: any) => datum(value), sortType: datumSort },
    { Header: 'Zakreslení', accessor: 'zakresleniDatum', width: 100, Cell: ({ value }: any) => datum(value), sortType: datumSort },
    { Header: 'Plánuje', accessor: 'planuje', minWidth: 110 },
    { Header: 'Přístroje', id: 'pristroje', width: 100, accessor: (s: Row) => unikatni((s.kurzy as ArchivKurzDto[]).map(k => k.urychlovac)).join(', ') },
    { Header: 'Poznámka', accessor: 'note', minWidth: 140 },
  ], [])

  const kurzySloupce = useMemo(() => [
    { Header: 'Přístroj', accessor: 'urychlovac', width: 90, Cell: ({ value }: any) => <b>{value ?? '–'}</b> },
    { Header: 'Technika', accessor: 'technika', width: 90 },
    { Header: 'Lokalita', accessor: 'lokalita', minWidth: 120 },
    { Header: 'Kurz', accessor: 'name', width: 70 },
    { Header: 'Frakce', accessor: 'pocetFrakci', width: 70 },
    { Header: 'Naplánováno', id: 'napl', width: 105, accessor: (k: Row) => ano(k.naplanovano) },
    { Header: 'Ověřeno', id: 'over', width: 85, accessor: (k: Row) => ano(k.overeno) },
    { Header: 'Rodné číslo', id: 'rc', width: 120, accessor: (k: Row) => rc(k.serie.rodneCislo) },
    { Header: 'Pacient', id: 'pacient', minWidth: 160, accessor: (k: Row) => `${k.serie.lastName} ${k.serie.firstName}` },
    { Header: 'Série', id: 'serie', width: 70, accessor: (k: Row) => k.serie.serieName },
    { Header: 'Zahájení', id: 'zahajeni', width: 100, accessor: (k: Row) => k.serie.zahajeniDatum, Cell: ({ value }: any) => datum(value), sortType: datumSort },
    { Header: 'Plánuje', id: 'planuje', minWidth: 110, accessor: (k: Row) => k.serie.planuje },
  ], [])

  const zrusitFiltry = () => {
    setHledatRc(''); setHledatPrijmeni(''); setHledatJmeno(''); setPristroj(''); setTechnika(''); setLokalita('')
  }
  const nejakyFiltr = !!(hledatRc || hledatPrijmeni || hledatJmeno || filtrKurzu)

  const vyber = (hodnota: string, nastav: (v: string) => void, moznosti: string[], vse: string) => (
    <Select style={{ width: 170 }} onChange={(e: any) => nastav(e.detail.selectedOption.dataset.v ?? '')}>
      <Option data-v="" selected={hodnota === ''}>{vse}</Option>
      {moznosti.map(m => <Option key={m} data-v={m} selected={hodnota === m}>{m}</Option>)}
    </Select>
  )

  return (
    <div style={{ height: '100%', overflow: 'auto', padding: 16, boxSizing: 'border-box', background: 'var(--sapBackgroundColor)', color: 'var(--sapTextColor)' }}>
      <FlexBox direction="Column" gap="12px">
        <div>
          <div style={{ fontSize: 20, fontWeight: 600 }}>Archiv pacientů</div>
          <Text style={{ color: 'var(--sapContent_LabelColor)' }}>
            Ukončené (archivované) série s kurzy — pouze pro čtení. Hledání podle rodného čísla a jména,
            filtr a řazení podle přístroje, techniky a lokality.
          </Text>
        </div>

        <FlexBox gap="12px" alignItems="End" wrap="Wrap"
          style={{ background: 'var(--sapGroup_ContentBackground, #fff)', border: '1px solid var(--sapList_BorderColor)', borderRadius: 8, padding: 12 }}>
          <FlexBox direction="Column" gap="2px"><Label>Rodné číslo</Label>
            <Input value={hledatRc} onInput={(e: any) => setHledatRc(e.target.value)} placeholder="751003/7115" style={{ width: 140 }} /></FlexBox>
          <FlexBox direction="Column" gap="2px"><Label>Příjmení</Label>
            <Input value={hledatPrijmeni} onInput={(e: any) => setHledatPrijmeni(e.target.value)} style={{ width: 150 }} /></FlexBox>
          <FlexBox direction="Column" gap="2px"><Label>Jméno</Label>
            <Input value={hledatJmeno} onInput={(e: any) => setHledatJmeno(e.target.value)} style={{ width: 130 }} /></FlexBox>
          <FlexBox direction="Column" gap="2px"><Label>Přístroj</Label>{vyber(pristroj, setPristroj, pristroje, 'Všechny přístroje')}</FlexBox>
          <FlexBox direction="Column" gap="2px"><Label>Technika</Label>{vyber(technika, setTechnika, techniky, 'Všechny techniky')}</FlexBox>
          <FlexBox direction="Column" gap="2px"><Label>Lokalita</Label>{vyber(lokalita, setLokalita, lokality, 'Všechny lokality')}</FlexBox>
          {nejakyFiltr && <Button design="Transparent" onClick={zrusitFiltry}>Zrušit filtry</Button>}
        </FlexBox>

        <FlexBox alignItems="Center" justifyContent="SpaceBetween" wrap="Wrap" gap="8px">
          <SegmentedButton onSelectionChange={(e: any) => setPohled(e.detail.selectedItems[0]?.dataset.key ?? 'serie')}>
            <SegmentedButtonItem data-key="serie" selected={pohled === 'serie'}>Série ({serie.length})</SegmentedButtonItem>
            <SegmentedButtonItem data-key="kurzy" selected={pohled === 'kurzy'}>Kurzy podle přístrojů ({kurzy.length})</SegmentedButtonItem>
          </SegmentedButton>
          <Text style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)' }}>
            {pohled === 'serie' ? 'Rozbalte řádek pro kurzy · klik na záhlaví sloupce řadí' : 'Klik na záhlaví „Přístroj“ řadí podle přístroje'}
          </Text>
        </FlexBox>

        {isLoading && <BusyIndicator active />}
        {isError && <MessageStrip design="Negative" hideCloseButton>Archiv se nepodařilo načíst</MessageStrip>}
        {!isLoading && !isError && pohled === 'serie' && (
          <AnalyticalTable
            key="serie"
            data={serie}
            columns={serieSloupce}
            sortable
            rowHeight={40}
            visibleRows={Math.max(1, Math.min(serie.length, 16))}
            noDataText={nejakyFiltr ? 'Žádná série neodpovídá filtrům' : 'Archiv je prázdný'}
            renderRowSubComponent={(row: any) => <KurzyPodtabulka kurzy={filtrKurzu ? row.original.kurzy.filter(kurzSedi) : row.original.kurzy} />}
            subComponentsBehavior="Expandable"
          />
        )}
        {!isLoading && !isError && pohled === 'kurzy' && (
          <AnalyticalTable
            key="kurzy"
            data={kurzy}
            columns={kurzySloupce}
            sortable
            reactTableOptions={{ initialState: { sortBy: [{ id: 'urychlovac', desc: false }] } }}
            rowHeight={40}
            visibleRows={Math.max(1, Math.min(kurzy.length, 16))}
            noDataText="Žádný kurz neodpovídá filtrům"
          />
        )}
      </FlexBox>
    </div>
  )
}
