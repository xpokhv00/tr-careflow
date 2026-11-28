import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  DynamicPage, DynamicPageTitle, DynamicPageHeader,
  AnalyticalTable, Label, Input, Button, FlexBox,
  BusyIndicator, MessageStrip, ComboBox, ComboBoxItem,
  Dialog, Form, FormGroup, FormItem
} from '@ui5/webcomponents-react'
import api from '../api/client'
import { useCreatePacient, usePacientPickerList } from '../api/pacient'
import type { PagedResult, PacientDto } from '../api/types'

const PAGE_SIZE = 20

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

interface NewPacientForm { rodneCislo: string; lastName: string; firstName: string }
const emptyForm = (): NewPacientForm => ({ rodneCislo: '', lastName: '', firstName: '' })

export default function PacientListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [comboValue, setComboValue] = useState('')
  const [selectedPacientId, setSelectedPacientId] = useState<number | undefined>(undefined)
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState<NewPacientForm>(emptyForm())

  const { data, isLoading, isError } = useQuery({
    queryKey: ['pacienti', page, search, selectedPacientId],
    queryFn: () => api.get<PagedResult<PacientDto>>('/pacienti', {
      params: { page, pageSize: PAGE_SIZE, search: search || undefined, pacientId: selectedPacientId }
    }).then(r => r.data)
  })

  const { data: allPacienti = [] } = usePacientPickerList()

  const createMutation = useCreatePacient()

  const openCreate = () => { setForm(emptyForm()); setCreateOpen(true) }

  const handleSave = async () => {
    const result = await createMutation.mutateAsync(form)
    setCreateOpen(false)
    navigate(`/pacienti/${result.pacientID}`)
  }

  const setField = (key: keyof NewPacientForm) => (val: string) =>
    setForm(prev => ({ ...prev, [key]: val }))

  const canSave = form.rodneCislo.trim() && form.lastName.trim() && form.firstName.trim()

  const columns = [
    { Header: 'Příjmení', accessor: 'lastName',  minWidth: 160 },
    { Header: 'Jméno',    accessor: 'firstName', minWidth: 140 },
  ]

  return (
    <>
      <Dialog
        open={createOpen}
        headerText="Nový pacient"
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
            <FormItem labelContent={<Label required>Rodné číslo</Label>}>
              <Input
                value={form.rodneCislo}
                onInput={(e: any) => setField('rodneCislo')(e.target.value)}
                placeholder="např. 8001011234"
                style={{ width: '100%' }}
              />
            </FormItem>
            <FormItem labelContent={<Label required>Příjmení</Label>}>
              <Input
                value={form.lastName}
                onInput={(e: any) => setField('lastName')(e.target.value)}
                style={{ width: '100%' }}
              />
            </FormItem>
            <FormItem labelContent={<Label required>Jméno</Label>}>
              <Input
                value={form.firstName}
                onInput={(e: any) => setField('firstName')(e.target.value)}
                style={{ width: '100%' }}
              />
            </FormItem>
          </FormGroup>
        </Form>
      </Dialog>

      <DynamicPage
        titleArea={
          <DynamicPageTitle
            heading={<Label style={{ fontSize: 20, fontWeight: 600 }}>Pacienti</Label>}
          />
        }
        headerArea={
          <DynamicPageHeader>
            <FlexBox direction="Column" gap="4px">
              <Label>Hledat:</Label>
              <ComboBox
                placeholder="Hledat pacienta..."
                value={comboValue}
                onInput={(e: any) => {
                  const val = e.target.value
                  setComboValue(val)
                  setSearch(val)
                  setSelectedPacientId(undefined)
                  setPage(1)
                }}
                onChange={(e: any) => {
                  const val = e.target.value
                  const hit = allPacienti.find(
                    p => `${p.lastName} ${p.firstName}`.toLowerCase() === val.toLowerCase()
                  )
                  if (hit) {
                    setSearch('')
                    setSelectedPacientId(hit.pacientID)
                    setPage(1)
                    navigate(`/pacienti/${hit.pacientID}`)
                  }
                }}
                style={{ width: 280 }}
              >
                {allPacienti.map(p => (
                  <ComboBoxItem key={p.pacientID} text={`${p.lastName} ${p.firstName}`} />
                ))}
              </ComboBox>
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
              <Label style={{ fontSize: 16, fontWeight: 600 }}>Pacienti ({data.totalCount})</Label>
              <FlexBox gap="8px">
                <Button icon="add" design="Emphasized" onClick={openCreate}>Nový pacient</Button>
                <Button icon="excel-attachment" onClick={() => downloadWithAuth('/api/v1/export/pacienti/xlsx', `pacienti-export-${new Date().toISOString().slice(0,10)}.xlsx`)}>Export XLSX</Button>
                <Button icon="download" onClick={() => downloadWithAuth('/api/v1/export/pacienti/csv', `pacienti-export-${new Date().toISOString().slice(0,10)}.csv`)}>Export CSV</Button>
              </FlexBox>
            </FlexBox>
            <AnalyticalTable
              data={data.items}
              columns={columns}
              onRowClick={(e: any) => navigate(`/pacienti/${e.detail.row.original.pacientID}`)}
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
