import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AnalyticalTable, Label, Input, Button, ToggleButton, FlexBox,
  ObjectStatus, BusyIndicator, MessageStrip,
  CheckBox, DateRangePicker
} from '@ui5/webcomponents-react'
import { useSerieList } from '../api/serie'
import { useUzivatele } from '../api/codebooks'
import { useSerieStatusAction } from '../components/useSerieStatusAction'
import UserFilter from '../components/UserFilter'
import { useTableColumnSettings } from '../components/useTableColumnSettings'
import { RodneCisloCell } from '../rodneCislo'

const PAGE_SIZE = 25

interface FilterForm {
  search: string
  stazeniUzivatelId: string
  konturaceUzivatelId: string
  planovaniUzivatelId: string
  zahajeniOd: string
  zahajeniDo: string
  ctSimOd: string
  ctSimDo: string
  zakresleniOd: string
  zakresleniDo: string
}

const defaultFilter: FilterForm = {
  search: '',
  stazeniUzivatelId: '',
  konturaceUzivatelId: '',
  planovaniUzivatelId: '',
  zahajeniOd: '',
  zahajeniDo: '',
  ctSimOd: '',
  ctSimDo: '',
  zakresleniOd: '',
  zakresleniDo: '',
}

export default function PacientListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState<FilterForm>(defaultFilter)
  const [resetKey, setResetKey] = useState(0)
  const [souhrnyMode, setSouhrnyMode] = useState(false)

  const { data: fyzici = [] } = useUzivatele('Fyzik')
  const { data: lekari = [] } = useUzivatele('Lekar')

  const { data, isLoading, isError } = useSerieList({
    page, pageSize: PAGE_SIZE,
    archivovano: false,
    search: filters.search || undefined,
    stazeniUzivatelId: filters.stazeniUzivatelId ? Number(filters.stazeniUzivatelId) : undefined,
    konturaceUzivatelId: filters.konturaceUzivatelId ? Number(filters.konturaceUzivatelId) : undefined,
    planovaniUzivatelId: filters.planovaniUzivatelId ? Number(filters.planovaniUzivatelId) : undefined,
    zahajeniOd: filters.zahajeniOd || undefined,
    zahajeniDo: filters.zahajeniDo || undefined,
    ctSimOd: filters.ctSimOd || undefined,
    ctSimDo: filters.ctSimDo || undefined,
    zakresleniOd: filters.zakresleniOd || undefined,
    zakresleniDo: filters.zakresleniDo || undefined,
  })

  const setF = <K extends keyof FilterForm>(k: K) => (v: FilterForm[K]) => {
    setFilters(prev => ({ ...prev, [k]: v }))
    setPage(1)
  }

  const setRange = (odKey: keyof FilterForm, doKey: keyof FilterForm) => (e: any) => {
    const fmt = (d: Date | null) => d
      ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
      : ''
    setFilters(prev => ({ ...prev, [odKey]: fmt(e.target.startDateValue), [doKey]: fmt(e.target.endDateValue) }))
    setPage(1)
  }

  const clearFilters = () => { setFilters(defaultFilter); setResetKey(k => k + 1); setPage(1) }

  const { statusColumn, statusDialog } = useSerieStatusAction(() => {
    if (data?.items.length === 1) {
      setPage(current => Math.max(1, current - 1))
    }
  })

  const columns = [
    { Header: 'RČ', accessor: 'rodneCislo', id: 'rodneCislo', width: 120,
      Cell: RodneCisloCell },
    { Header: 'Příjmení', accessor: 'pacientFullName', id: 'prijmeni', minWidth: 160,
      Cell: ({ row }: any) => {
        const name = row.original.pacientFullName as string
        const parts = name.split(' ')
        return <span>{parts[0]}</span>
      }
    },
    { Header: 'Jméno', accessor: 'pacientFullName', id: 'jmeno', minWidth: 120,
      Cell: ({ row }: any) => {
        const name = row.original.pacientFullName as string
        const parts = name.split(' ')
        return <span>{parts.slice(1).join(' ')}</span>
      }
    },
    {
      Header: 'Staženo', accessor: 'workflow', id: 'stazeno', width: 130,
      Cell: ({ value }: any) => <span>{value.step2Stazeni.uzivatel?.fullName ?? '–'}</span>
    },
    {
      Header: 'Plánující lékař', accessor: 'workflow', id: 'lekar', width: 150,
      Cell: ({ value }: any) => <span>{value.step3Konturace.uzivatel?.fullName ?? '–'}</span>
    },
    { Header: 'Simulace', accessor: 'ctSimDatum', id: 'ctSim', width: 110,
      Cell: ({ value }: any) => <span>{value ?? '–'}</span>
    },
    { Header: 'Zahájení', accessor: 'zahajeniDatum', id: 'zahajeni', width: 110,
      Cell: ({ value }: any) => <span>{value ?? '–'}</span>
    },
    { Header: 'Zakreslení', accessor: 'zakresleniDatum', id: 'zakresleni', width: 120,
      Cell: ({ value, row }: any) => {
        if (value) return <span>{value}</span>
        return row.original.workflow.zakresleniChybi
          ? <ObjectStatus state="Negative">Nezakresleno</ObjectStatus>
          : <span>–</span>
      }
    },
    {
      Header: 'Plánuje', accessor: 'workflow', id: 'planuje', width: 150,
      Cell: ({ value }: any) => {
        if (value.step5Planovani?.done)
          return <ObjectStatus state="Positive">{value.step5Planovani.uzivatel?.fullName ?? 'Naplánováno'}</ObjectStatus>
        if (value.planovatChybi) return <ObjectStatus state="Information">K plánování</ObjectStatus>
        return <span>–</span>
      }
    },
    statusColumn,
    { Header: 'Poznámka', accessor: 'note', id: 'poznamka', minWidth: 180,
      Cell: ({ row }: any) => <span>{row.original.note ?? ''}</span>
    }
  ]

  const souhrnyColumns = [
    { Header: 'RČ', accessor: 'rodneCislo', id: 'rc', width: 120,
      Cell: RodneCisloCell },
    { Header: 'Příjmení/Jméno', accessor: 'pacientFullName', id: 'pacient', minWidth: 160 },
    { Header: 'Staženo', accessor: 'workflow', id: 'stazeno', width: 120,
      Cell: ({ value }: any) => <span>{value.step2Stazeni.uzivatel?.fullName ?? '–'}</span>
    },
    { Header: 'Lékař', accessor: 'workflow', id: 'lekar', width: 120,
      Cell: ({ value }: any) => <span>{value.step3Konturace.uzivatel?.fullName ?? '–'}</span>
    },
    { Header: 'Simulace', accessor: 'ctSimDatum', id: 'ctSim', width: 100 },
    { Header: 'Zahájení', accessor: 'zahajeniDatum', id: 'zahajeni', width: 100 },
    { Header: 'Zakreslení', accessor: 'zakresleniDatum', id: 'zakresleni', width: 110 },
    { Header: 'Plánuje', accessor: 'workflow', id: 'planuje', width: 120,
      Cell: ({ value }: any) => <span>{value.step5Planovani.uzivatel?.fullName ?? '–'}</span>
    },
    statusColumn,
    { Header: 'Technika', id: 'technika', accessor: (row: any) => row.kurzy?.[0]?.technikaName ?? '–', width: 100 },
    { Header: 'Urychlovač', id: 'urychl', accessor: (row: any) => row.kurzy?.[0]?.urychlovacName ?? '–', width: 110 },
    { Header: 'Lokalita', id: 'lok', accessor: (row: any) => row.kurzy?.[0]?.lokalitaName ?? '–', width: 100 },
    { Header: 'Napláno-váno', id: 'napl', accessor: (row: any) => row.kurzy?.[0]?.naplanovano,
      width: 110, Cell: ({ value }: any) => value ? <CheckBox checked disabled /> : <CheckBox disabled />
    },
    { Header: 'Ověřeno', id: 'over', accessor: (row: any) => row.kurzy?.[0]?.overeno,
      width: 90, Cell: ({ value }: any) => value ? <CheckBox checked disabled /> : <CheckBox disabled />
    },
  ]
  const standardTable = useTableColumnSettings('pacienti', columns)
  const summaryTable = useTableColumnSettings('pacienti-summary', souhrnyColumns)
  const table = souhrnyMode ? summaryTable : standardTable

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {statusDialog}
      <div style={{ padding: '8px 16px 0', borderBottom: '1px solid var(--sapList_BorderColor)', flexShrink: 0 }}>
        <div style={{ fontSize: 20, fontWeight: 600, padding: '4px 0 6px' }}>Pacienti</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 12px', alignItems: 'flex-end', padding: '0 0 8px' }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)', marginBottom: 4 }}>Hledat</div>
            <Input placeholder="RC, příjmení, jméno..." value={filters.search}
              onInput={(e: any) => setF('search')(e.target.value)} style={{ width: 160 }} />
          </div>
          <UserFilter key={`stazeni-${resetKey}`} label="Staženo" users={fyzici}
            value={filters.stazeniUzivatelId} onChange={setF('stazeniUzivatelId')} />
          <UserFilter key={`konturace-${resetKey}`} label="Plánující lékař" users={lekari}
            value={filters.konturaceUzivatelId} onChange={setF('konturaceUzivatelId')} />
          <div>
            <div style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)', marginBottom: 4 }}>Simulace</div>
            <DateRangePicker key={`ctSim-${resetKey}`} formatPattern="yyyy-MM-dd"
              placeholder="od – do" style={{ width: 160 }} onChange={setRange('ctSimOd', 'ctSimDo')} />
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)', marginBottom: 4 }}>Zahájení</div>
            <DateRangePicker key={`zahajeni-${resetKey}`} formatPattern="yyyy-MM-dd"
              placeholder="od – do" style={{ width: 160 }} onChange={setRange('zahajeniOd', 'zahajeniDo')} />
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)', marginBottom: 4 }}>Zakreslení</div>
            <DateRangePicker key={`zakresleni-${resetKey}`} formatPattern="yyyy-MM-dd"
              placeholder="od – do" style={{ width: 160 }} onChange={setRange('zakresleniOd', 'zakresleniDo')} />
          </div>
          <UserFilter key={`planovani-${resetKey}`} label="Plánuje" users={fyzici}
            value={filters.planovaniUzivatelId} onChange={setF('planovaniUzivatelId')} />
          <Button design="Transparent" onClick={clearFilters}>Zrušit filtry</Button>
        </div>
      </div>

      <div style={{ flex: 1, overflowY: 'auto' }}>
        {isLoading && <BusyIndicator active style={{ display: 'block', margin: '40px auto' }} />}
        {isError && <MessageStrip design="Negative" style={{ margin: 16 }}>Chyba při načítání dat</MessageStrip>}
        {data && (
          <>
            <FlexBox justifyContent="SpaceBetween" alignItems="Center"
              style={{ padding: '8px 16px', borderBottom: '1px solid var(--sapList_BorderColor)' }}>
              <Label style={{ fontSize: 15, fontWeight: 600 }}>
                {data.totalCount} záznamů
              </Label>
              <FlexBox gap="8px" wrap="Wrap" justifyContent="End">
                <ToggleButton
                  pressed={souhrnyMode}
                  onClick={() => setSouhrnyMode(s => !s)}
                  design={souhrnyMode ? 'Emphasized' : 'Default'}
                >
                  Souhrný režim
                </ToggleButton>
                {table.settings}
              </FlexBox>
            </FlexBox>
            <AnalyticalTable
              data={data.items}
              columns={table.columns}
              onRowClick={({ detail }) => navigate(`/pacienti/${detail.row.original.pacientID}`)}
              rowHeight={44}
              visibleRows={Math.min(data.items.length, PAGE_SIZE)}
              style={{ cursor: 'pointer' }}
            />
            <FlexBox justifyContent="End" alignItems="Center" gap="8px" style={{ padding: '8px 16px' }}>
              <Label>Strana {page} z {Math.ceil(data.totalCount / PAGE_SIZE)} ({data.totalCount} záznamů)</Label>
              <Button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>‹ Předchozí</Button>
              <Button disabled={page >= Math.ceil(data.totalCount / PAGE_SIZE)} onClick={() => setPage(p => p + 1)}>Další ›</Button>
            </FlexBox>
          </>
        )}
      </div>
    </div>
  )
}
