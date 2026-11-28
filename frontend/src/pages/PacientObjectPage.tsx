import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ObjectPage, ObjectPageSection, ObjectPageTitle,
  Label, Text, Button, BusyIndicator, MessageStrip,
  Tag, Breadcrumbs, BreadcrumbsItem,
  AnalyticalTable, FlexBox,
  Dialog, Form, FormGroup, FormItem, Input, DatePicker
} from '@ui5/webcomponents-react'
import api from '../api/client'
import { useCreateSerie } from '../api/serie'
import type { PacientDetailDto } from '../api/types'

interface NewSerieForm { name: string; ctSimDatum: string }
const emptyForm = (): NewSerieForm => ({ name: '', ctSimDatum: '' })

export default function PacientObjectPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState<NewSerieForm>(emptyForm())

  const { data: pacient, isLoading, isError } = useQuery({
    queryKey: ['pacienti', id],
    queryFn: () => api.get<PacientDetailDto>(`/pacienti/${id}`).then(r => r.data),
    enabled: !!id
  })

  const createMutation = useCreateSerie()

  const openCreate = () => { setForm(emptyForm()); setCreateOpen(true) }

  const handleSave = async () => {
    const result = await createMutation.mutateAsync({
      pacientId: Number(id),
      name: form.name,
      ctSimDatum: form.ctSimDatum || null
    })
    setCreateOpen(false)
    navigate(`/serie/${result.serieID}`)
  }

  const setField = (key: keyof NewSerieForm) => (val: string) =>
    setForm(prev => ({ ...prev, [key]: val }))

  if (isLoading) return <BusyIndicator active style={{ display: 'block', margin: '40px auto' }} />
  if (isError || !pacient) return <MessageStrip design="Negative" style={{ margin: 16 }}>Pacient nenalezen</MessageStrip>

  const serieColumns = [
    { Header: 'Série',      accessor: 'name',          minWidth: 200 },
    { Header: 'CT Sim',     accessor: 'ctSimDatum',    width: 110 },
    { Header: 'Zahájení',   accessor: 'zahajeniDatum', width: 110 },
    {
      Header: 'Workflow',
      accessor: 'workflow',
      width: 140,
      Cell: ({ value }: any) => (
        <Tag hideStateIcon colorScheme={value.completedSteps === value.totalSteps ? '8' : '1'}>
          {value.completedSteps}/{value.totalSteps}
        </Tag>
      )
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
            <Button design="Emphasized" onClick={handleSave} disabled={createMutation.isPending || !form.name.trim()}>
              {createMutation.isPending ? 'Ukládání…' : 'Uložit'}
            </Button>
          </FlexBox>
        }
      >
        <Form layout="S1 M1 L1" style={{ padding: 16, minWidth: 360 }}>
          <FormGroup headerText="">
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

      <ObjectPage
        titleArea={
          <ObjectPageTitle
            breadcrumbs={
              <Breadcrumbs>
                <BreadcrumbsItem onClick={() => navigate('/pacienti')}>Pacienti</BreadcrumbsItem>
                <BreadcrumbsItem>{pacient.fullName}</BreadcrumbsItem>
              </Breadcrumbs>
            }
            header={<Label style={{ fontSize: 20, fontWeight: 600 }}>{pacient.fullName}</Label>}
            subHeader={<Label>RČ: {pacient.rodneCislo}</Label>}
            actionsBar={
              <Button icon="add" design="Emphasized" onClick={openCreate}>Nová série</Button>
            }
          />
        }
      >
        <ObjectPageSection titleText="Série" id="serie">
          {pacient.serie.length === 0
            ? <Text>Žádné série</Text>
            : (
              <AnalyticalTable
                data={pacient.serie}
                columns={serieColumns}
                onRowClick={(e: any) => navigate(`/serie/${e.detail.row.original.serieID}`)}
                rowHeight={44}
                visibleRows={pacient.serie.length}
                style={{ cursor: 'pointer' }}
              />
            )}
        </ObjectPageSection>
      </ObjectPage>
    </>
  )
}
