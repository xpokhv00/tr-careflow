import { useMemo, useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  DynamicPage, DynamicPageTitle, AnalyticalTable, TabContainer, Tab,
  Label, Text, Button, FlexBox, Tag, ObjectStatus, BusyIndicator, MessageStrip,
  Select, Option, Dialog
} from '@ui5/webcomponents-react'
import {
  useImportList, useImportDavky, useZpracovatImport, useZamitnoutImport, useNacistDavkuZnovu,
  serieFromCourse, fmtDateTime, fmtDate,
  type ImportZaznamDto, type ImportDavkaDto, type ImportZpracovaniVysledekDto
} from '../api/import'

type ValueState = 'None' | 'Positive' | 'Critical' | 'Negative' | 'Information'
/** AnalyticalTable passes rows as generic records; this keeps our DTO field types in accessors. */
type Row<T> = Partial<T> & Record<string, any>

const STAV: Record<string, { text: string; state: ValueState }> = {
  Prijato:       { text: 'Čeká na potvrzení', state: 'Information' },
  Zpracovano:    { text: 'Zpracováno',        state: 'Positive' },
  Duplicita:     { text: 'Duplicita',         state: 'Critical' },
  Zamitnuto:     { text: 'Zamítnuto',         state: 'None' },
  Chyba:         { text: 'Chyba',             state: 'Negative' },
  NotFound:      { text: 'Nenalezeno',        state: 'Negative' },
}

/** Batch statuses mean something different from record statuses ("Prijato" = received fine). */
const STAV_DAVKY: Record<string, { text: string; state: ValueState }> = {
  Prijato:       { text: 'Přijato',           state: 'Positive' },
  CastecneChyba: { text: 'Částečně s chybou', state: 'Critical' },
  Chyba:         { text: 'Chyba',             state: 'Negative' },
}

const StavStatus = ({ stav, map = STAV }: { stav: string; map?: typeof STAV }) => {
  const s = map[stav] ?? { text: stav, state: 'None' as ValueState }
  return <ObjectStatus state={s.state} showDefaultIcon={s.state !== 'None'}>{s.text}</ObjectStatus>
}

/** What confirming the row will do — the import rules, shown before the operator decides. */
const Nahled = ({ z }: { z: ImportZaznamDto }) => {
  const serie = serieFromCourse(z.courseId)
  if (!z.pacientExistuje) return <Tag colorScheme="8" hideStateIcon>Nový pacient + série {serie} + kurz {z.courseId}</Tag>
  if (!z.serieExistuje) return <Tag colorScheme="6" hideStateIcon>Existující pacient, nová série {serie} + kurz {z.courseId}</Tag>
  if (!z.kurzExistuje) return <Tag colorScheme="5" hideStateIcon>Série {serie} existuje, přidá se kurz {z.courseId}</Tag>
  return <Tag colorScheme="1" hideStateIcon>Série {serie} i kurz {z.courseId} už existují – nic se nezaloží</Tag>
}

// Row ids = import record ids, so the selection maps straight to what we send to the API.
const zaznamTableOptions = { getRowId: (row: ImportZaznamDto) => String(row.importZaznamID) }

export default function ImportPage() {
  const navigate = useNavigate()
  const [tab, setTab] = useState(0)
  const [selected, setSelected] = useState<Record<string, boolean>>({})
  const [historieStav, setHistorieStav] = useState('')
  const [vysledky, setVysledky] = useState<{ title: string; items: ImportZpracovaniVysledekDto[] } | null>(null)

  const cekajici = useImportList('Prijato')
  const historie = useImportList(historieStav)
  const davky = useImportDavky()
  const zpracovat = useZpracovatImport()
  const zamitnout = useZamitnoutImport()
  const znovu = useNacistDavkuZnovu()

  const selectedIds = Object.keys(selected).filter(k => selected[k]).map(Number)
  const busy = zpracovat.isPending || zamitnout.isPending

  const run = async (action: 'zpracovat' | 'zamitnout') => {
    if (selectedIds.length === 0) return
    const items = action === 'zpracovat'
      ? await zpracovat.mutateAsync(selectedIds)
      : await zamitnout.mutateAsync(selectedIds)
    setSelected({})
    setVysledky({ title: action === 'zpracovat' ? 'Výsledek zpracování' : 'Zamítnuté záznamy', items })
  }

  const zaznamById = useMemo(() => {
    const m = new Map<number, ImportZaznamDto>()
    for (const z of [...(historie.data?.items ?? []), ...(cekajici.data?.items ?? [])]) m.set(z.importZaznamID, z)
    return m
  }, [historie.data, cekajici.data])

  const pacientCols = [
    { Header: 'Rodné číslo', accessor: 'rodneCislo', width: 120 },
    {
      Header: 'Pacient', id: 'pacient', minWidth: 170,
      accessor: (z: Row<ImportZaznamDto>) => `${z.lastName} ${z.firstName}`
    },
    { Header: 'Kurz', accessor: 'courseId', width: 80 },
    {
      Header: 'CT simulace', id: 'ctSim', width: 110,
      accessor: (z: Row<ImportZaznamDto>) => fmtDate(z.ctSimDatum)
    },
  ]

  const cekajiciColumns = useMemo(() => [
    ...pacientCols,
    { Header: 'Co se stane po potvrzení', id: 'nahled', minWidth: 260, accessor: (z: Row<ImportZaznamDto>) => z, Cell: ({ value }: any) => <Nahled z={value} /> },
    { Header: 'Zdroj', accessor: 'zdroj', width: 80 },
    { Header: 'Dávka', accessor: 'davkaID', minWidth: 180 },
    { Header: 'Přijato', id: 'prijato', width: 140, accessor: (z: Row<ImportZaznamDto>) => fmtDateTime(z.prijatoDatumCas) },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [])

  const historieColumns = useMemo(() => [
    { Header: 'Stav', accessor: 'stav', width: 170, Cell: ({ value }: any) => <StavStatus stav={value} /> },
    ...pacientCols,
    { Header: 'Výsledek / chyba', accessor: 'vysledek', minWidth: 320, Cell: ({ value }: any) => <Text maxLines={2}>{value ?? '–'}</Text> },
    { Header: 'Zdroj', accessor: 'zdroj', width: 80 },
    { Header: 'Dávka', accessor: 'davkaID', minWidth: 170 },
    { Header: 'Přijato', id: 'prijato', width: 140, accessor: (z: Row<ImportZaznamDto>) => fmtDateTime(z.prijatoDatumCas) },
    { Header: 'Zpracováno', id: 'zpracovano', width: 140, accessor: (z: Row<ImportZaznamDto>) => fmtDateTime(z.zpracovanoDatumCas) },
    { Header: 'Zpracoval', accessor: 'zpracovalKym', width: 100 },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [])

  const davkyColumns = useMemo(() => [
    { Header: 'Přijato', id: 'prijato', width: 140, accessor: (d: Row<ImportDavkaDto>) => fmtDateTime(d.prijatoDatumCas) },
    { Header: 'Zdroj', accessor: 'zdroj', width: 80 },
    { Header: 'Typ', accessor: 'typ', width: 60 },
    { Header: 'Dávka / soubor', accessor: 'davkaID', minWidth: 200 },
    { Header: 'Stav', accessor: 'stav', width: 170, Cell: ({ value }: any) => <StavStatus stav={value} map={STAV_DAVKY} /> },
    {
      Header: 'Záznamy', id: 'pocty', minWidth: 230,
      accessor: (d: Row<ImportDavkaDto>) =>
        `${d.pocetZaznamu} celkem · ${d.pocetNovych} nových · ${d.pocetAktualizovanych} aktualiz. · ${d.pocetIgnorovanych} již zprac. · ${d.pocetChyb} chyb`
    },
    { Header: 'Čeká', accessor: 'pocetCekajicich', width: 60 },
    {
      Header: 'Chyba / soubor', id: 'info', minWidth: 320,
      accessor: (d: Row<ImportDavkaDto>) => [d.chyba, d.souborAkce].filter(Boolean).join(' — ') || '–',
      Cell: ({ value }: any) => <Text maxLines={2}>{value}</Text>
    },
    {
      Header: '', id: 'akce', width: 140, disableSortBy: true,
      accessor: (d: Row<ImportDavkaDto>) => d,
      Cell: ({ value }: any) =>
        value.typ === 'CSV' && value.stav !== 'Prijato' && value.nejnovejsi
          ? <Button design="Transparent" icon="refresh" onClick={(e: any) => { e.stopPropagation(); znovu.mutate(value.importDavkaID) }}>Načíst znovu</Button>
          : null
    },
    // eslint-disable-next-line react-hooks/exhaustive-deps
  ], [])

  const pocetCekajicich = cekajici.data?.totalCount ?? 0

  // A file can appear in several batches (failed, then re-read). Only its latest batch offers "Načíst znovu".
  const davkyData = useMemo(() => {
    const seen = new Set<string>()
    return (davky.data?.items ?? []).map(d => {
      const nejnovejsi = !seen.has(d.davkaID)
      seen.add(d.davkaID)
      return { ...d, nejnovejsi }
    })
  }, [davky.data])

  return (
    <>
      <Dialog
        open={vysledky !== null}
        headerText={vysledky?.title}
        onClose={() => setVysledky(null)}
        footer={
          <FlexBox justifyContent="End" style={{ padding: '8px 16px', width: '100%' }}>
            <Button design="Emphasized" onClick={() => setVysledky(null)}>Zavřít</Button>
          </FlexBox>
        }
      >
        <FlexBox direction="Column" gap="12px" style={{ padding: 16, minWidth: 420, maxWidth: 640 }}>
          {vysledky?.items.map(v => {
            const z = zaznamById.get(v.importZaznamID)
            return (
              <FlexBox key={v.importZaznamID} direction="Column" gap="2px"
                style={{ borderBottom: '1px solid var(--sapList_BorderColor)', paddingBottom: 8 }}>
                <FlexBox justifyContent="SpaceBetween" alignItems="Center" gap="12px">
                  <Label style={{ fontWeight: 600 }}>
                    {z ? `${z.lastName} ${z.firstName} · ${z.courseId}` : `Záznam ${v.importZaznamID}`}
                  </Label>
                  <StavStatus stav={v.stav} />
                </FlexBox>
                <Text>{v.vysledek}</Text>
                {v.serieID && v.stav === 'Zpracovano' && (
                  <Button design="Transparent" endIcon="navigation-right-arrow" style={{ alignSelf: 'flex-start' }}
                    onClick={() => { setVysledky(null); navigate(`/serie/${v.serieID}`) }}>
                    Otevřít sérii
                  </Button>
                )}
              </FlexBox>
            )
          })}
        </FlexBox>
      </Dialog>

      <DynamicPage
        titleArea={
          <DynamicPageTitle
            heading={<Label style={{ fontSize: 20, fontWeight: 600 }}>Import pacientů</Label>}
            subheading={<Text>Pacienti a série přijaté z externích systémů (API a CSV složka). Nic se nezaloží bez potvrzení obsluhou.</Text>}
          />
        }
      >
        <TabContainer
          onTabSelect={(e: any) => setTab(e.detail.tabIndex)}
          style={{ height: '100%' }}
        >
          <Tab text={`Ke zpracování (${pocetCekajicich})`} selected={tab === 0}>
            <FlexBox direction="Column" gap="8px" style={{ paddingTop: 8 }}>
              <FlexBox alignItems="Center" gap="8px">
                <Button design="Emphasized" icon="accept" disabled={selectedIds.length === 0 || busy} onClick={() => run('zpracovat')}>
                  {zpracovat.isPending ? 'Zpracovávám…' : `Zpracovat vybrané (${selectedIds.length})`}
                </Button>
                <Button design="Negative" icon="decline" disabled={selectedIds.length === 0 || busy} onClick={() => run('zamitnout')}>
                  Zamítnout vybrané
                </Button>
                <Button design="Transparent" icon="refresh" onClick={() => { cekajici.refetch(); davky.refetch() }}>Obnovit</Button>
              </FlexBox>
              {(zpracovat.isError || zamitnout.isError) && (
                <MessageStrip design="Negative">Akce se nezdařila — zkuste to znovu.</MessageStrip>
              )}
              {cekajici.isLoading ? <BusyIndicator active /> : cekajici.isError ? (
                <MessageStrip design="Negative" hideCloseButton>Chyba při načítání dat</MessageStrip>
              ) : pocetCekajicich === 0 ? (
                <MessageStrip design="Positive" hideCloseButton>Žádné záznamy nečekají na zpracování.</MessageStrip>
              ) : (
                <AnalyticalTable
                  data={cekajici.data!.items}
                  columns={cekajiciColumns}
                  selectionMode="Multiple"
                  selectedRowIds={selected}
                  onRowSelect={(e: any) => setSelected({ ...e.detail.selectedRowIds })}
                  reactTableOptions={zaznamTableOptions}
                  sortable
                  rowHeight={44}
                  visibleRows={Math.min(cekajici.data!.items.length, 15)}
                />
              )}
            </FlexBox>
          </Tab>

          <Tab text="Historie záznamů" selected={tab === 1}>
            <FlexBox direction="Column" gap="8px" style={{ paddingTop: 8 }}>
              <FlexBox alignItems="Center" gap="8px">
                <Label>Stav:</Label>
                <Select onChange={(e: any) => setHistorieStav(e.detail.selectedOption.dataset.value ?? '')} style={{ width: 220 }}>
                  <Option data-value="" selected={historieStav === ''}>Vše</Option>
                  {Object.entries(STAV).filter(([k]) => k !== 'NotFound').map(([k, v]) => (
                    <Option key={k} data-value={k} selected={historieStav === k}>{v.text}</Option>
                  ))}
                </Select>
              </FlexBox>
              {historie.isLoading ? <BusyIndicator active /> : historie.isError ? (
                <MessageStrip design="Negative" hideCloseButton>Chyba při načítání dat</MessageStrip>
              ) : (
                <AnalyticalTable
                  data={historie.data!.items}
                  columns={historieColumns}
                  sortable
                  rowHeight={44}
                  visibleRows={Math.max(1, Math.min(historie.data!.items.length, 15))}
                  noDataText="Žádné záznamy"
                  onRowClick={(e: any) => {
                    const z = e.detail.row.original as ImportZaznamDto
                    if (z.serieID) navigate(`/serie/${z.serieID}`)
                  }}
                />
              )}
            </FlexBox>
          </Tab>

          <Tab text="Přijaté dávky" selected={tab === 2}>
            <FlexBox direction="Column" gap="8px" style={{ paddingTop: 8 }}>
              <MessageStrip design="Information" hideCloseButton>
                CSV soubory ze sdílené složky se načítají automaticky. Úspěšně načtený soubor se archivuje,
                soubor s chybou zůstane ve složce — po opravě se načte znovu, nebo použijte „Načíst znovu“.
              </MessageStrip>
              {znovu.isSuccess && (
                <MessageStrip design="Positive">Soubor bude znovu načten při příští kontrole složky.</MessageStrip>
              )}
              {davky.isLoading ? <BusyIndicator active /> : davky.isError ? (
                <MessageStrip design="Negative" hideCloseButton>Chyba při načítání dat</MessageStrip>
              ) : (
                <AnalyticalTable
                  data={davkyData}
                  columns={davkyColumns}
                  sortable
                  rowHeight={44}
                  visibleRows={Math.max(1, Math.min(davky.data!.items.length, 15))}
                  noDataText="Zatím nebyly přijaty žádné dávky"
                />
              )}
            </FlexBox>
          </Tab>
        </TabContainer>
      </DynamicPage>
    </>
  )
}
