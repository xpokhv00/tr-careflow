import { useRef, useState } from 'react'
import { useQueryClient } from '@tanstack/react-query'
import { useNavigate } from 'react-router-dom'
import {
  AnalyticalTable,
  Label, Input, Button, ToggleButton, FlexBox,
  Tag, ObjectStatus, BusyIndicator, MessageStrip,
  Select, Option, DatePicker, DateRangePicker,
  Dialog, Form, FormGroup, FormItem
} from '@ui5/webcomponents-react'
import { useSerieList, useCreateSerie } from '../api/serie'
import { usePacientDetail, usePacientPickerList } from '../api/pacient'
import { useUzivatele } from '../api/codebooks'
import { useSerieStatusAction } from '../components/useSerieStatusAction'
import { nextIdentifier } from '../components/nextIdentifier'
import { usePatientEditLock } from '../components/usePatientEditLock'

const PAGE_SIZE = 20

function daysFromToday(iso?: string): number | null {
  if (!iso) return null
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const d = new Date(iso); d.setHours(0, 0, 0, 0)
  return Math.round((d.getTime() - today.getTime()) / 86_400_000)
}

async function downloadWithAuth(path: string, filename: string) {
  const token = localStorage.getItem('token')
  const res = await fetch(path, { headers: token ? { Authorization: `Bearer ${token}` } : {} })
  if (!res.ok) return
  const blob = await res.blob()
  const url = URL.createObjectURL(blob)
  const a = document.createElement('a')
  a.href = url; a.download = filename; a.click()
  URL.revokeObjectURL(url)
}

interface NewSerieForm { pacientId: string; name: string | null; ctSimDatum: string }
const emptyForm = (): NewSerieForm => ({ pacientId: '', name: null, ctSimDatum: '' })

type StavFilter = 'active' | 'all' | 'archived'

interface FilterForm {
  search: string
  stav: StavFilter
  stazeniUzivatelId: string
  planovaniUzivatelId: string
  zahajeniOd: string
  zahajeniDo: string
  kPlanovani: boolean
  urgentOvs: boolean
}

const defaultFilter: FilterForm = {
  search: '', stav: 'active',
  stazeniUzivatelId: '', planovaniUzivatelId: '',
  zahajeniOd: '', zahajeniDo: '',
  kPlanovani: false, urgentOvs: false
}

export default function SerieListPage() {
  const navigate = useNavigate()
  const queryClient = useQueryClient()
  const [page, setPage] = useState(1)
  const [filters, setFilters] = useState<FilterForm>(defaultFilter)
  const [rangeKey, setRangeKey] = useState(0)
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState<NewSerieForm>(emptyForm())

  const { data: fyzici = [] } = useUzivatele('Fyzik')
  const { data: pacienti = [] } = usePacientPickerList()
  const createMutation = useCreateSerie()
  const editLock = usePatientEditLock()
  const patientSelection = useRef(0)
  const { data: selectedPacient, isFetching: loadingSuggestion, isError: suggestionError } =
    usePacientDetail(createOpen ? form.pacientId : undefined)
  const serieName = form.name ?? (selectedPacient ? nextIdentifier('C', selectedPacient.serie) : '')

  const archivovano = filters.stav === 'active' ? false : filters.stav === 'archived' ? true : undefined

  const { data, isLoading, isError } = useSerieList({
    page, pageSize: PAGE_SIZE,
    search: filters.search || undefined,
    archivovano,
    stazeniUzivatelId: filters.stazeniUzivatelId ? Number(filters.stazeniUzivatelId) : undefined,
    planovaniUzivatelId: filters.planovaniUzivatelId ? Number(filters.planovaniUzivatelId) : undefined,
    zahajeniOd: filters.zahajeniOd || undefined,
    zahajeniDo: filters.zahajeniDo || undefined,
    kPlanovani: filters.kPlanovani || undefined,
    urgentOvs: filters.urgentOvs || undefined,
  })

  const setF = <K extends keyof FilterForm>(k: K) => (v: FilterForm[K]) => {
    setFilters(prev => ({ ...prev, [k]: v }))
    setPage(1)
  }

  const clearFilters = () => { setFilters(defaultFilter); setRangeKey(k => k + 1); setPage(1) }

  const toggleQuick = (key: 'urgentOvs' | 'kPlanovani') => {
    setFilters(prev => ({ ...prev, [key]: !prev[key] }))
    setPage(1)
  }

  const openCreate = () => {
    createMutation.reset()
    setForm(emptyForm())
    setCreateOpen(true)
  }
  const setField = (key: keyof NewSerieForm) => (val: string) =>
    setForm(prev => ({ ...prev, [key]: val }))

  const closeCreate = () => {
    patientSelection.current++
    setCreateOpen(false)
    void editLock.release()
  }

  const selectPatient = async (pacientId: string) => {
    const selection = ++patientSelection.current
    setForm(prev => ({ ...prev, pacientId, name: null }))
    await editLock.release()
    if (pacientId && selection === patientSelection.current && await editLock.acquire(Number(pacientId))) {
      await queryClient.invalidateQueries({ queryKey: ['pacienti', pacientId] })
    }
  }

  const handleSave = () => {
    if (!editLock.ready) return
    createMutation.mutate({
      pacientId: Number(form.pacientId),
      name: serieName.trim(),
      ctSimDatum: form.ctSimDatum || null
    }, { onSuccess: result => {
      closeCreate()
      navigate(`/serie/${result.serieID}`)
    } })
  }

  const canSave = editLock.ready && form.pacientId && serieName.trim() && (form.name !== null || !loadingSuggestion)

  const { statusColumn, statusDialog } = useSerieStatusAction(target => {
    if (archivovano === target.archivovano && data?.items.length === 1) {
      setPage(current => Math.max(1, current - 1))
    }
  })

  const columns = [
    {
      Header: 'RČ', accessor: 'rodneCislo', id: 'rodneCislo', width: 120,
    },
    {
      Header: 'Pacient', accessor: 'pacientFullName', id: 'pacient', minWidth: 160,
    },
    {
      Header: 'Série', accessor: 'name', id: 'name', minWidth: 140,
    },
    {
      Header: 'Staženo', accessor: 'workflow', id: 'stazeno', width: 130,
      Cell: ({ value }: any) => <span>{value.step2Stazeni.uzivatel?.fullName ?? '–'}</span>
    },
    {
      Header: 'Lékař', accessor: 'workflow', id: 'lekar', width: 130,
      Cell: ({ value }: any) => <span>{value.step3Konturace.uzivatel?.fullName ?? '–'}</span>
    },
    {
      Header: 'CT Sim', accessor: 'ctSimDatum', id: 'ctSimDatum', width: 110,
    },
    {
      Header: 'Zahájení', accessor: 'zahajeniDatum', id: 'zahajeniDatum', width: 110,
    },
    {
      Header: 'OVS', accessor: 'ovs', id: 'ovs', width: 150,
      Cell: ({ value, row }: any) => {
        const wf = row.original.workflow
        const done = wf.completedSteps === wf.totalSteps
        const d = daysFromToday(value)
        if (!value) return <span>–</span>
        if (!done && d !== null && d < 0)
          return <ObjectStatus state="Negative" showDefaultIcon>{value} (po termínu)</ObjectStatus>
        if (!done && d !== null && d <= 2)
          return <ObjectStatus state="Critical" showDefaultIcon>{value}</ObjectStatus>
        return <span>{value}</span>
      }
    },
    {
      Header: 'Zakreslení', accessor: 'zakresleniDatum', id: 'zakresleniDatum', width: 120,
      Cell: ({ value, row }: any) => {
        if (value) return <span>{value}</span>
        return row.original.workflow.zakresleniChybi
          ? <ObjectStatus state="Negative">Nezakresleno</ObjectStatus>
          : <span>–</span>
      }
    },
    {
      Header: 'Plánuje', accessor: 'workflow', id: 'planuje', width: 160,
      Cell: ({ value }: any) => {
        if (value.planovatChybi) return <ObjectStatus state="Information">K plánování</ObjectStatus>
        if (value.step5Planovani?.done)
          return <ObjectStatus state="Positive">{value.step5Planovani.uzivatel?.fullName ?? 'Naplánováno'}</ObjectStatus>
        return <span>–</span>
      }
    },
    {
      Header: 'Workflow', accessor: 'workflow', id: 'workflow', width: 100,
      Cell: ({ value }: any) => (
        <Tag hideStateIcon colorScheme={
          value.completedSteps === value.totalSteps ? '8' :
          value.zakresleniChybi || value.planovatChybi ? '2' : '1'
        }>
          {value.completedSteps}/{value.totalSteps}
        </Tag>
      )
    },
    statusColumn
  ]

  return (
    <>
      {statusDialog}
      <Dialog
        open={createOpen}
        headerText="Nová série"
        onBeforeClose={event => { if (event.detail.escPressed && createMutation.isPending) event.preventDefault() }}
        onClose={closeCreate}
        footer={
          <FlexBox justifyContent="End" gap="8px" style={{ padding: '8px 16px' }}>
            {createMutation.isError && (
              <Label style={{ color: 'var(--sapNegativeColor)', marginRight: 8 }}>Uložení se nezdařilo</Label>
            )}
            <Button disabled={createMutation.isPending} onClick={closeCreate}>Zrušit</Button>
            <Button design="Emphasized" onClick={handleSave} disabled={createMutation.isPending || !canSave}>
              {createMutation.isPending ? 'Ukládání…' : 'Uložit'}
            </Button>
          </FlexBox>
        }
      >
        <Form layout="S1 M1 L1" style={{ padding: 16, minWidth: 360 }}>
          <FormGroup headerText="">
            <FormItem labelContent={<Label required>Pacient</Label>}>
              <Select
                key={`pacient-${form.pacientId}`}
                disabled={editLock.working || createMutation.isPending}
                onChange={event => { void selectPatient(event.detail.selectedOption.value ?? '') }}
                style={{ width: '100%' }}
              >
                <Option value="" selected={form.pacientId === ''}>— vyberte pacienta —</Option>
                {pacienti.map(p => (
                  <Option key={p.pacientID} value={String(p.pacientID)} selected={form.pacientId === String(p.pacientID)}>
                    {p.fullName}
                  </Option>
                ))}
              </Select>
            </FormItem>
            {editLock.message && (
              <FormItem>
                <MessageStrip design="Critical">{editLock.message}</MessageStrip>
                <Button design="Transparent" disabled={editLock.working} onClick={() => { void selectPatient(form.pacientId) }}>
                  Zkusit znovu
                </Button>
              </FormItem>
            )}
            <FormItem labelContent={<Label required>Název série</Label>}>
              <Input
                disabled={!editLock.ready}
                value={serieName}
                onInput={(e: any) => setField('name')(e.target.value)}
                placeholder={loadingSuggestion ? 'Načítání návrhu…' : 'např. C1'}
                style={{ width: '100%' }}
              />
            </FormItem>
            {suggestionError && (
              <FormItem><MessageStrip design="Information">Návrh názvu se nepodařilo načíst. Název můžete zadat ručně.</MessageStrip></FormItem>
            )}
            <FormItem labelContent={<Label>CT Sim datum</Label>}>
              <DatePicker
                key={`ctsim-${createOpen}`}
                disabled={!editLock.ready}
                value={form.ctSimDatum}
                formatPattern="yyyy-MM-dd"
                onChange={(e: any) => setField('ctSimDatum')(e.detail.value ?? '')}
                style={{ width: '100%' }}
              />
            </FormItem>
          </FormGroup>
        </Form>
      </Dialog>

      <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
        <div style={{ padding: '8px 16px', borderBottom: '1px solid var(--sapList_BorderColor)', flexShrink: 0 }}>
        <div style={{ display: 'flex', flexWrap: 'wrap', gap: '8px 12px', alignItems: 'flex-end', padding: '0 0 8px' }}>
            <div>
              <div style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)', marginBottom: 4 }}>Hledat</div>
              <Input placeholder="Pacient, série, RČ..." value={filters.search}
                onInput={(e: any) => setF('search')(e.target.value)} style={{ width: 160 }} />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)', marginBottom: 4 }}>Stav</div>
              <Select key={`stav-${filters.stav}`}
                onChange={(e: any) => setF('stav')(e.detail.selectedOption.value as StavFilter)}>
                <Option value="active" selected={filters.stav === 'active'}>Aktivní</Option>
                <Option value="all" selected={filters.stav === 'all'}>Vše</Option>
                <Option value="archived" selected={filters.stav === 'archived'}>Archivované</Option>
              </Select>
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)', marginBottom: 4 }}>Zahájení (od – do)</div>
              <DateRangePicker key={rangeKey} formatPattern="yyyy-MM-dd" placeholder="od – do" style={{ width: 160 }}
                onChange={(e: any) => {
                  const fmt = (d: Date | null) => d
                    ? `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, '0')}-${String(d.getDate()).padStart(2, '0')}`
                    : ''
                  setFilters(prev => ({
                    ...prev,
                    zahajeniOd: fmt(e.target.startDateValue),
                    zahajeniDo: fmt(e.target.endDateValue)
                  }))
                  setPage(1)
                }}
              />
            </div>
            <div>
              <div style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)', marginBottom: 4 }}>Fyzik stažení</div>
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
              <div style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)', marginBottom: 4 }}>Fyzik plánování</div>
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

        <div style={{ flex: 1, overflowY: 'auto', scrollbarWidth: 'thin' }}>
          {isLoading && <BusyIndicator active style={{ display: 'block', margin: '40px auto' }} />}
          {isError && <MessageStrip design="Negative" style={{ margin: 16 }}>Chyba při načítání dat</MessageStrip>}
          {data && (
            <>
              <FlexBox gap="8px" alignItems="Center" style={{ padding: '8px 16px', borderBottom: '1px solid var(--sapList_BorderColor)' }}>
                <Label style={{ color: 'var(--sapContent_LabelColor)', fontSize: 13 }}>Rychlé filtry:</Label>
                <ToggleButton
                  pressed={filters.urgentOvs}
                  onClick={() => toggleQuick('urgentOvs')}
                  design={filters.urgentOvs ? 'Attention' : 'Default'}
                >
                  Méně než 3 dny
                </ToggleButton>
                <ToggleButton
                  pressed={filters.kPlanovani}
                  onClick={() => toggleQuick('kPlanovani')}
                  design={filters.kPlanovani ? 'Emphasized' : 'Default'}
                >
                  K plánování
                </ToggleButton>
                {(filters.urgentOvs || filters.kPlanovani) && (
                  <Button design="Transparent" onClick={() => {
                    setFilters(f => ({ ...f, urgentOvs: false, kPlanovani: false }))
                    setPage(1)
                  }}>Zrušit</Button>
                )}
              </FlexBox>
              <AnalyticalTable
              header={
                <FlexBox justifyContent="SpaceBetween" alignItems="Center" style={{ width: '100%' }}>
                  <Label style={{ fontSize: 16, fontWeight: 600 }}>Serie ({data.totalCount})</Label>
                  <FlexBox gap="8px">
                    <Button icon="add" design="Emphasized" onClick={openCreate}>Nová série</Button>
                    <Button icon="excel-attachment" onClick={() => downloadWithAuth('/api/v1/export/serie/xlsx', `serie-export-${new Date().toISOString().slice(0,10)}.xlsx`)}>Export XLSX</Button>
                    <Button icon="download" onClick={() => downloadWithAuth('/api/v1/export/serie/csv', `serie-export-${new Date().toISOString().slice(0,10)}.csv`)}>Export CSV</Button>
                  </FlexBox>
                </FlexBox>
              }
              data={data.items}
              columns={columns}
              sortable
              onRowClick={(e: any) => navigate(`/serie/${e.detail.row.original.serieID}`)}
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
    </>
  )
}
