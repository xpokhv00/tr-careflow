import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  DynamicPage, DynamicPageTitle, DynamicPageHeader,
  AnalyticalTable, Label, Input, Button, ToggleButton, FlexBox,
  Tag, ObjectStatus, BusyIndicator, MessageStrip, Select, Option,
  Dialog, Form, FormGroup, FormItem, DatePicker
} from '@ui5/webcomponents-react'
import { useSerieList, useCreateSerie } from '../api/serie'
import { usePacientPickerList } from '../api/pacient'

const PAGE_SIZE = 20

// Days from today to the given ISO date (local, date-only). Negative = past.
function daysFromToday(iso?: string): number | null {
  if (!iso) return null
  const today = new Date(); today.setHours(0, 0, 0, 0)
  const d = new Date(iso); d.setHours(0, 0, 0, 0)
  return Math.round((d.getTime() - today.getTime()) / 86_400_000)
}

interface NewSerieForm { pacientId: string; name: string; ctSimDatum: string }
const emptyForm = (): NewSerieForm => ({ pacientId: '', name: '', ctSimDatum: '' })

export default function SerieListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [archivovano, setArchivovano] = useState<boolean | undefined>(false)
  const [kPlanovani, setKPlanovani] = useState(false)
  const [urgentOvs, setUrgentOvs] = useState(false)
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState<NewSerieForm>(emptyForm())

  const { data, isLoading, isError } = useSerieList({
    page, pageSize: PAGE_SIZE, search: search || undefined, archivovano,
    kPlanovani: kPlanovani || undefined, urgentOvs: urgentOvs || undefined
  })
  const { data: pacienti = [] } = usePacientPickerList()
  const createMutation = useCreateSerie()

  const clearFilters = () => {
    setSearch(''); setKPlanovani(false); setUrgentOvs(false); setArchivovano(false); setPage(1)
  }

  const openCreate = () => { setForm(emptyForm()); setCreateOpen(true) }

  const handleSave = async () => {
    const result = await createMutation.mutateAsync({
      pacientId: Number(form.pacientId),
      name: form.name,
      ctSimDatum: form.ctSimDatum || null
    })
    setCreateOpen(false)
    navigate(`/serie/${result.serieID}`)
  }

  const setField = (key: keyof NewSerieForm) => (val: string) =>
    setForm(prev => ({ ...prev, [key]: val }))

  const canSave = form.pacientId && form.name.trim()

  const columns = [
    { Header: 'Pacient',    accessor: 'pacientFullName', minWidth: 180 },
    { Header: 'Série',      accessor: 'name',            minWidth: 200 },
    { Header: 'CT Sim',     accessor: 'ctSimDatum',      width: 110 },
    { Header: 'Zahájení',   accessor: 'zahajeniDatum',   width: 110 },
    {
      Header: 'OVS',
      accessor: 'ovs',
      width: 130,
      Cell: ({ value, row }: any) => {
        const wf = row.original.workflow
        const done = wf.completedSteps === wf.totalSteps
        const d = daysFromToday(value)
        if (!value) return <span>–</span>
        // Only flag series that still need work.
        if (!done && d !== null && d < 0)
          return <ObjectStatus state="Negative" showDefaultIcon>{value} (po termínu)</ObjectStatus>
        if (!done && d !== null && d <= 2)
          return <ObjectStatus state="Critical" showDefaultIcon>{value}</ObjectStatus>
        return <span>{value}</span>
      }
    },
    {
      Header: 'Zakreslení',
      accessor: 'zakresleniDatum',
      width: 120,
      Cell: ({ value, row }: any) => {
        if (value) return <span>{value}</span>
        return row.original.workflow.zakresleniChybi
          ? <ObjectStatus state="Negative">Nezakresleno</ObjectStatus>
          : <span>–</span>
      }
    },
    {
      Header: 'Plánuje',
      accessor: 'workflow',
      id: 'planuje',
      width: 150,
      Cell: ({ value }: any) => {
        if (value.planovatChybi) return <ObjectStatus state="Information">K plánování</ObjectStatus>
        if (value.step5Planovani?.done)
          return <ObjectStatus state="Positive">{value.step5Planovani.uzivatel?.fullName ?? 'Naplánováno'}</ObjectStatus>
        return <span>–</span>
      }
    },
    {
      Header: 'Workflow',
      accessor: 'workflow',
      id: 'workflow',
      width: 120,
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
      Header: 'Stav',
      accessor: 'archivovano',
      width: 100,
      Cell: ({ value }: any) => value ? <Tag hideStateIcon colorScheme="1">Archiv</Tag> : <Tag hideStateIcon colorScheme="8">Aktivní</Tag>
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
            <FlexBox wrap="Wrap" gap="16px" alignItems="End">
              <FlexBox direction="Column" gap="4px">
                <Label>Hledat:</Label>
                <Input
                  placeholder="Hledat pacienta, sérii..."
                  value={search}
                  onInput={(e: any) => { setSearch(e.target.value); setPage(1) }}
                style={{ width: 280 }}
              />
              </FlexBox>
              <FlexBox direction="Column" gap="4px">
                <Label>Stav:</Label>
                <Select
                  key={`stav-${String(archivovano)}`}
                  onChange={(e: any) => {
                    const v = e.detail.selectedOption.value
                    setArchivovano(v === '' ? undefined : v === 'true')
                    setPage(1)
                  }}
                >
                  <Option value="false" selected={archivovano === false}>Aktivní</Option>
                  <Option value="" selected={archivovano === undefined}>Vše</Option>
                  <Option value="true" selected={archivovano === true}>Archivované</Option>
                </Select>
              </FlexBox>
              <FlexBox direction="Column" gap="4px">
                <Label>Rychlé filtry:</Label>
                <FlexBox gap="8px" alignItems="Center">
                  <ToggleButton
                    pressed={urgentOvs}
                    onClick={() => { setUrgentOvs(v => !v); setPage(1) }}
                  >
                    Méně než 3 dny
                  </ToggleButton>
                  <ToggleButton
                    pressed={kPlanovani}
                    onClick={() => { setKPlanovani(v => !v); setPage(1) }}
                  >
                    K plánování
                  </ToggleButton>
                  <Button design="Transparent" onClick={clearFilters}>Zrušit filtry</Button>
                </FlexBox>
              </FlexBox>
            </FlexBox>
          </DynamicPageHeader>
        }
      >
        {isLoading && <BusyIndicator active style={{ display: 'block', margin: '40px auto' }} />}
        {isError && <MessageStrip design="Negative" style={{ margin: 16 }}>Chyba při načítání dat</MessageStrip>}
        {data && (
          <>
            <FlexBox
              justifyContent="SpaceBetween"
              alignItems="Center"
              style={{ padding: '8px 16px', borderBottom: '1px solid var(--sapList_BorderColor)' }}
            >
              <Label style={{ fontSize: 16, fontWeight: 600 }}>Serie ({data.totalCount})</Label>
              <FlexBox gap="8px">
                <Button icon="add" design="Emphasized" onClick={openCreate}>Nová série</Button>
                <Button icon="excel-attachment" onClick={() => window.open('/api/v1/export/serie/xlsx')}>Export XLSX</Button>
                <Button icon="download" onClick={() => window.open('/api/v1/export/serie/csv')}>Export CSV</Button>
              </FlexBox>
            </FlexBox>
            <AnalyticalTable
              data={data.items}
              columns={columns}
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
      </DynamicPage>
    </>
  )
}
