import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  DynamicPage, DynamicPageTitle, DynamicPageHeader,
  AnalyticalTable, AnalyticalTableHooks,
  Label, Input, Button, FlexBox,
  Tag, ObjectStatus, BusyIndicator, MessageStrip,
  Select, Option, CheckBox, DatePicker,
  Dialog, Form, FormGroup, FormItem,
  FilterBar, FilterGroupItem
} from '@ui5/webcomponents-react'
import { useSerieList, useCreateSerie } from '../api/serie'
import { usePacientPickerList } from '../api/pacient'
import { useUzivatele } from '../api/codebooks'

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

interface NewSerieForm { pacientId: string; name: string; ctSimDatum: string }
const emptyForm = (): NewSerieForm => ({ pacientId: '', name: '', ctSimDatum: '' })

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
  const [page, setPage] = useState(1)
  const [filterForm, setFilterForm] = useState<FilterForm>(defaultFilter)
  const [applied, setApplied] = useState<FilterForm>(defaultFilter)
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState<NewSerieForm>(emptyForm())

  const { data: fyzici = [] } = useUzivatele('Fyzik')
  const { data: pacienti = [] } = usePacientPickerList()
  const createMutation = useCreateSerie()

  const archivovano = applied.stav === 'active' ? false : applied.stav === 'archived' ? true : undefined

  const { data, isLoading, isError } = useSerieList({
    page, pageSize: PAGE_SIZE,
    search: applied.search || undefined,
    archivovano,
    stazeniUzivatelId: applied.stazeniUzivatelId ? Number(applied.stazeniUzivatelId) : undefined,
    planovaniUzivatelId: applied.planovaniUzivatelId ? Number(applied.planovaniUzivatelId) : undefined,
    zahajeniOd: applied.zahajeniOd || undefined,
    zahajeniDo: applied.zahajeniDo || undefined,
    kPlanovani: applied.kPlanovani || undefined,
    urgentOvs: applied.urgentOvs || undefined,
  })

  const setF = <K extends keyof FilterForm>(k: K) => (v: FilterForm[K]) =>
    setFilterForm(prev => ({ ...prev, [k]: v }))

  const handleGo = () => { setApplied({ ...filterForm }); setPage(1) }
  const clearFilters = () => { setFilterForm(defaultFilter); setApplied(defaultFilter); setPage(1) }

  const openCreate = () => { setForm(emptyForm()); setCreateOpen(true) }
  const setField = (key: keyof NewSerieForm) => (val: string) =>
    setForm(prev => ({ ...prev, [key]: val }))

  const handleSave = async () => {
    const result = await createMutation.mutateAsync({
      pacientId: Number(form.pacientId),
      name: form.name,
      ctSimDatum: form.ctSimDatum || null
    })
    setCreateOpen(false)
    navigate(`/serie/${result.serieID}`)
  }

  const canSave = form.pacientId && form.name.trim()

  const columns = [
    {
      Header: 'Pacient', accessor: 'pacientFullName', id: 'pacient', minWidth: 180,
    },
    {
      Header: 'Série', accessor: 'name', id: 'name', minWidth: 160,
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
    {
      Header: 'Stav', accessor: 'archivovano', id: 'archivovano', width: 90,
      Cell: ({ value }: any) =>
        value ? <Tag hideStateIcon colorScheme="1">Archiv</Tag> : <Tag hideStateIcon colorScheme="8">Aktivní</Tag>
    }
  ]

  return (
    <>
      <Dialog
        open={createOpen}
        headerText="Nová série"
        onClose={() => setCreateOpen(false)}
        footer={
          <FlexBox justifyContent="End" gap="8px" style={{ padding: '8px 16px' }}>
            {createMutation.isError && (
              <Label style={{ color: 'var(--sapNegativeColor)', marginRight: 8 }}>Uložení se nezdařilo</Label>
            )}
            <Button onClick={() => setCreateOpen(false)}>Zrušit</Button>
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
                onChange={(e: any) => setField('pacientId')(e.detail.selectedOption.value)}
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
            <FormItem labelContent={<Label required>Název série</Label>}>
              <Input
                value={form.name}
                onInput={(e: any) => setField('name')(e.target.value)}
                placeholder="např. C1"
                style={{ width: '100%' }}
              />
            </FormItem>
            <FormItem labelContent={<Label>CT Sim datum</Label>}>
              <DatePicker
                key={`ctsim-${createOpen}`}
                value={form.ctSimDatum}
                formatPattern="yyyy-MM-dd"
                onChange={(e: any) => setField('ctSimDatum')(e.detail.value ?? '')}
                style={{ width: '100%' }}
              />
            </FormItem>
          </FormGroup>
        </Form>
      </Dialog>

      <DynamicPage
        titleArea={
          <DynamicPageTitle
            heading={<Label style={{ fontSize: 20, fontWeight: 600 }}>Serie</Label>}
          />
        }
        headerArea={
          <DynamicPageHeader>
            <FilterBar
              onGo={handleGo}
              onClear={clearFilters}
              showClearOnFB
            >
              <FilterGroupItem label="Hledat" active>
                <Input
                  placeholder="Pacient, série, RČ..."
                  value={filterForm.search}
                  onInput={(e: any) => setF('search')(e.target.value)}
                  style={{ width: 220 }}
                />
              </FilterGroupItem>

              <FilterGroupItem label="Stav" active>
                <Select
                  key={`stav-${filterForm.stav}`}
                  onChange={(e: any) => setF('stav')(e.detail.selectedOption.value as StavFilter)}
                >
                  <Option value="active" selected={filterForm.stav === 'active'}>Aktivní</Option>
                  <Option value="all" selected={filterForm.stav === 'all'}>Vše</Option>
                  <Option value="archived" selected={filterForm.stav === 'archived'}>Archivované</Option>
                </Select>
              </FilterGroupItem>

              <FilterGroupItem label="Zahájení od">
                <DatePicker
                  key={`zahajeniOd-${filterForm.zahajeniOd}`}
                  value={filterForm.zahajeniOd}
                  formatPattern="yyyy-MM-dd"
                  onChange={(e: any) => setF('zahajeniOd')(e.detail.value ?? '')}
                />
              </FilterGroupItem>

              <FilterGroupItem label="Zahájení do">
                <DatePicker
                  key={`zahajeniDo-${filterForm.zahajeniDo}`}
                  value={filterForm.zahajeniDo}
                  formatPattern="yyyy-MM-dd"
                  onChange={(e: any) => setF('zahajeniDo')(e.detail.value ?? '')}
                />
              </FilterGroupItem>

              <FilterGroupItem label="Fyzik stažení">
                <Select
                  key={`stazeni-${filterForm.stazeniUzivatelId}`}
                  onChange={(e: any) => setF('stazeniUzivatelId')(e.detail.selectedOption.value)}
                >
                  <Option value="" selected={filterForm.stazeniUzivatelId === ''}>— všichni —</Option>
                  {fyzici.map(f => (
                    <Option
                      key={f.uzivatelID}
                      value={String(f.uzivatelID)}
                      selected={filterForm.stazeniUzivatelId === String(f.uzivatelID)}
                    >
                      {f.fullName}
                    </Option>
                  ))}
                </Select>
              </FilterGroupItem>

              <FilterGroupItem label="Fyzik plánování">
                <Select
                  key={`planovani-${filterForm.planovaniUzivatelId}`}
                  onChange={(e: any) => setF('planovaniUzivatelId')(e.detail.selectedOption.value)}
                >
                  <Option value="" selected={filterForm.planovaniUzivatelId === ''}>— všichni —</Option>
                  {fyzici.map(f => (
                    <Option
                      key={f.uzivatelID}
                      value={String(f.uzivatelID)}
                      selected={filterForm.planovaniUzivatelId === String(f.uzivatelID)}
                    >
                      {f.fullName}
                    </Option>
                  ))}
                </Select>
              </FilterGroupItem>

              <FilterGroupItem label="K plánování">
                <CheckBox
                  checked={filterForm.kPlanovani}
                  onChange={(e: any) => setF('kPlanovani')(e.target.checked)}
                  text=""
                />
              </FilterGroupItem>

              <FilterGroupItem label="Urgentní OVS">
                <CheckBox
                  checked={filterForm.urgentOvs}
                  onChange={(e: any) => setF('urgentOvs')(e.target.checked)}
                  text=""
                />
              </FilterGroupItem>
            </FilterBar>
          </DynamicPageHeader>
        }
      >
        {isLoading && <BusyIndicator active style={{ display: 'block', margin: '40px auto' }} />}
        {isError && <MessageStrip design="Negative" style={{ margin: 16 }}>Chyba při načítání dat</MessageStrip>}
        {data && (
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
            tableHooks={[AnalyticalTableHooks.useManageColumns]}
            onRowClick={(e: any) => navigate(`/serie/${e.detail.row.original.serieID}`)}
            rowHeight={44}
            visibleRows={Math.min(data.items.length, PAGE_SIZE)}
            style={{ cursor: 'pointer' }}
          />
        )}
        {data && (
          <FlexBox justifyContent="End" alignItems="Center" gap="8px" style={{ padding: '8px 16px' }}>
            <Label>Strana {page} z {Math.ceil(data.totalCount / PAGE_SIZE)} ({data.totalCount} záznamů)</Label>
            <Button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>‹ Předchozí</Button>
            <Button disabled={page >= Math.ceil(data.totalCount / PAGE_SIZE)} onClick={() => setPage(p => p + 1)}>Další ›</Button>
          </FlexBox>
        )}
      </DynamicPage>
    </>
  )
}
