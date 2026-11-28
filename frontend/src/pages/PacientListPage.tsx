import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  DynamicPage, DynamicPageTitle, DynamicPageHeader,
  AnalyticalTable, Label, Input, Button, FlexBox,
  BusyIndicator, MessageStrip,
  Dialog, Form, FormGroup, FormItem
} from '@ui5/webcomponents-react'
import api from '../api/client'
import { useCreatePacient } from '../api/pacient'
import type { PagedResult, PacientDto } from '../api/types'

const PAGE_SIZE = 20

interface NewPacientForm { rodneCislo: string; lastName: string; firstName: string }
const emptyForm = (): NewPacientForm => ({ rodneCislo: '', lastName: '', firstName: '' })

export default function PacientListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState<NewPacientForm>(emptyForm())

  const { data, isLoading, isError } = useQuery({
    queryKey: ['pacienti', page, search],
    queryFn: () => api.get<PagedResult<PacientDto>>('/pacienti', {
      params: { page, pageSize: PAGE_SIZE, search: search || undefined }
    }).then(r => r.data)
  })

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
              <Input
                placeholder="Hledat pacienta..."
                value={search}
                onInput={(e: any) => { setSearch(e.target.value); setPage(1) }}
                style={{ width: 280 }}
              />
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
