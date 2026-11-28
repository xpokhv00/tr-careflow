import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  AnalyticalTable, Label, Input, Button, ToggleButton, FlexBox,
  ObjectStatus, BusyIndicator, MessageStrip,
  Select, Option, CheckBox, DateRangePicker
} from '@ui5/webcomponents-react'
import { useSerieList } from '../api/serie'
import { useUzivatele } from '../api/codebooks'
import { useQuery } from '@tanstack/react-query'
import api from '../api/client'
import { useSerieStatusAction } from '../components/useSerieStatusAction'

const PAGE_SIZE = 25

type StavFilter = 'all' | 'aktivni' | 'archivovane'

interface FilterForm {
  search: string
  stav: StavFilter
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
  stav: 'all',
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
  const [expandedId, setExpandedId] = useState<number | null>(null)

  const { data: fyzici = [] } = useUzivatele('Fyzik')
  const { data: lekari = [] } = useUzivatele('Lekar')

  const archivovano =
    filters.stav === 'aktivni' ? false :
    filters.stav === 'archivovane' ? true :
    undefined

  const { data, isLoading, isError } = useSerieList({
    page, pageSize: PAGE_SIZE,
    archivovano,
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

  const { data: detail } = useQuery({
    queryKey: ['serie-detail', expandedId],
    queryFn: () => api.get(`/serie/${expandedId}`).then(r => r.data),
    enabled: souhrnyMode && expandedId !== null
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

  const { statusColumn, statusDialog } = useSerieStatusAction(target => {
    if (archivovano === target.archivovano && data?.items.length === 1) {
      setPage(current => Math.max(1, current - 1))
    }
    setExpandedId(current => current === target.serieID ? null : current)
  })

  const columns = [
    { Header: 'RČ', accessor: 'rodneCislo', id: 'rodneCislo', width: 120 },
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
    { Header: 'RČ', accessor: 'rodneCislo', id: 'rc', width: 120 },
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

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      {statusDialog}
      <div style={{ padding: '8px 16px 0', borderBottom: '1px solid var(--sapList_BorderColor)', flexShrink: 0 }}>
        <div style={{ fontSize: 20, fontWeight: 600, padding: '4px 0 6px' }}>Pacienti</div>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 12px', alignItems: 'flex-end', padding: '0 0 8px' }}>
          <div>
            <div style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)', marginBottom: 4 }}>Hledat (RC / jméno)</div>
            <Input placeholder="RC, příjmení, jméno..." value={filters.search}
              onInput={(e: any) => setF('search')(e.target.value)} style={{ width: 160 }} />
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)', marginBottom: 4 }}>Stav</div>
            <Select key={`stav-${filters.stav}`}
              onChange={(e: any) => setF('stav')(e.detail.selectedOption.value as StavFilter)}>
              <Option value="all" selected={filters.stav === 'all'}>Vše</Option>
              <Option value="aktivni" selected={filters.stav === 'aktivni'}>Aktivní</Option>
              <Option value="archivovane" selected={filters.stav === 'archivovane'}>Archivované</Option>
            </Select>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)', marginBottom: 4 }}>Staženo</div>
            <Select key={`stazeni-${filters.stazeniUzivatelId}`}
              onChange={(e: any) => setF('stazeniUzivatelId')(e.detail.selectedOption.value)}>
              <Option value="" selected={filters.stazeniUzivatelId === ''}>— všichni —</Option>
              {fyzici.map(f => (
                <Option key={f.uzivatelID} value={String(f.uzivatelID)}
                  selected={filters.stazeniUzivatelId === String(f.uzivatelID)}>{f.fullName}</Option>
              ))}
            </Select>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)', marginBottom: 4 }}>Plánující lékař</div>
            <Select key={`konturace-${filters.konturaceUzivatelId}`}
              onChange={(e: any) => setF('konturaceUzivatelId')(e.detail.selectedOption.value)}>
              <Option value="" selected={filters.konturaceUzivatelId === ''}>— všichni —</Option>
              {lekari.map(l => (
                <Option key={l.uzivatelID} value={String(l.uzivatelID)}
                  selected={filters.konturaceUzivatelId === String(l.uzivatelID)}>{l.fullName}</Option>
              ))}
            </Select>
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)', marginBottom: 4 }}>Simulace (od – do)</div>
            <DateRangePicker key={`ctSim-${resetKey}`} formatPattern="yyyy-MM-dd"
              placeholder="od – do" style={{ width: 160 }} onChange={setRange('ctSimOd', 'ctSimDo')} />
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)', marginBottom: 4 }}>Zahájení (od – do)</div>
            <DateRangePicker key={`zahajeni-${resetKey}`} formatPattern="yyyy-MM-dd"
              placeholder="od – do" style={{ width: 160 }} onChange={setRange('zahajeniOd', 'zahajeniDo')} />
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)', marginBottom: 4 }}>Zakreslení (od – do)</div>
            <DateRangePicker key={`zakresleni-${resetKey}`} formatPattern="yyyy-MM-dd"
              placeholder="od – do" style={{ width: 160 }} onChange={setRange('zakresleniOd', 'zakresleniDo')} />
          </div>
          <div>
            <div style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)', marginBottom: 4 }}>Plánuje</div>
            <Select key={`planovani-${filters.planovaniUzivatelId}`}
              onChange={(e: any) => setF('planovaniUzivatelId')(e.detail.selectedOption.value)}>
              <Option value="" selected={filters.planovaniUzivatelId === ''}>— všichni —</Option>
              {fyzici.map(f => (
                <Option key={f.uzivatelID} value={String(f.uzivatelID)}
                  selected={filters.planovaniUzivatelId === String(f.uzivatelID)}>{f.fullName}</Option>
              ))}
            </Select>
          </div>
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
              <ToggleButton
                pressed={souhrnyMode}
                onClick={() => setSouhrnyMode(s => !s)}
                design={souhrnyMode ? 'Emphasized' : 'Default'}
              >
                Souhrný režim
              </ToggleButton>
            </FlexBox>
            <AnalyticalTable
              data={data.items}
              columns={souhrnyMode ? souhrnyColumns : columns}
              onRowClick={(e: any) => {
                const id = e.detail.row.original.serieID as number
                if (souhrnyMode) {
                  setExpandedId(prev => prev === id ? null : id)
                } else {
                  navigate(`/serie/${id}`)
                }
              }}
              rowHeight={44}
              visibleRows={Math.min(data.items.length, PAGE_SIZE)}
              style={{ cursor: 'pointer' }}
            />
            <FlexBox justifyContent="End" alignItems="Center" gap="8px" style={{ padding: '8px 16px' }}>
              <Label>Strana {page} z {Math.ceil(data.totalCount / PAGE_SIZE)} ({data.totalCount} záznamů)</Label>
              <Button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>‹ Předchozí</Button>
              <Button disabled={page >= Math.ceil(data.totalCount / PAGE_SIZE)} onClick={() => setPage(p => p + 1)}>Další ›</Button>
            </FlexBox>

            {souhrnyMode && expandedId !== null && detail && (
              <div style={{ margin: '0 16px 16px', border: '1px solid var(--sapList_BorderColor)', borderRadius: 4 }}>
                <div style={{ padding: '8px 12px', background: 'var(--sapList_HeaderBackground)', fontWeight: 600, fontSize: 13 }}>
                  Kurzy pro sérii: {detail.name} ({detail.pacientFullName})
                </div>
                <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
                  <thead>
                    <tr style={{ background: 'var(--sapList_HeaderBackground)' }}>
                      {['Název', 'Technika', 'Urychlovač', 'Lokalita', 'Naplánováno', 'Ověřeno'].map(h => (
                        <th key={h} style={{ padding: '6px 10px', textAlign: 'left', borderBottom: '1px solid var(--sapList_BorderColor)' }}>{h}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {(detail.kurzy ?? []).map((k: any) => (
                      <tr key={k.kurzID} style={{ borderBottom: '1px solid var(--sapList_BorderColor)' }}>
                        <td style={{ padding: '6px 10px' }}>{k.name}</td>
                        <td style={{ padding: '6px 10px' }}>{k.technikaName ?? '–'}</td>
                        <td style={{ padding: '6px 10px' }}>{k.urychlovacName ?? '–'}</td>
                        <td style={{ padding: '6px 10px' }}>{k.lokalitaName ?? '–'}</td>
                        <td style={{ padding: '6px 10px' }}>{k.naplanovano ? '✓' : '–'}</td>
                        <td style={{ padding: '6px 10px' }}>{k.overeno ? '✓' : '–'}</td>
                      </tr>
                    ))}
                    {(detail.kurzy ?? []).length === 0 && (
                      <tr><td colSpan={6} style={{ padding: '12px', color: 'var(--sapContent_LabelColor)' }}>Žádné kurzy</td></tr>
                    )}
                  </tbody>
                </table>
              </div>
            )}
          </>
        )}
      </div>
    </div>
  )
}
