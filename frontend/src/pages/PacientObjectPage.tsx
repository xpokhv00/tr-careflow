import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ObjectPage, ObjectPageSection, ObjectPageTitle,
  Label, Text, Button, BusyIndicator, MessageStrip,
  Tag, Breadcrumbs, BreadcrumbsItem,
  AnalyticalTable, FlexBox,
  Dialog, Form, FormGroup, FormItem, Input, DatePicker
} from '@ui5/webcomponents-react'
import { usePacientDetail } from '../api/pacient'
import { useCreateSerie } from '../api/serie'
import { nextIdentifier } from '../components/nextIdentifier'
import { usePatientEditLock } from '../components/usePatientEditLock'
import { formatRodneCislo } from '../rodneCislo'

interface NewSerieForm { name: string; ctSimDatum: string }
const emptyForm = (): NewSerieForm => ({ name: '', ctSimDatum: '' })

export default function PacientObjectPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const [createOpen, setCreateOpen] = useState(false)
  const [form, setForm] = useState<NewSerieForm>(emptyForm())

  const { data: pacient, isLoading, isError, refetch: refreshPatient } = usePacientDetail(id)

  const createMutation = useCreateSerie()
  const editLock = usePatientEditLock(id)

  const openCreate = async () => {
    if (!pacient || !await editLock.acquire(pacient.pacientID)) return
    createMutation.reset()
    const result = await refreshPatient()
    setForm({ ...emptyForm(), name: result.isError || !result.data ? '' : nextIdentifier('C', result.data.serie) })
    setCreateOpen(true)
  }

  const closeCreate = () => {
    setCreateOpen(false)
    void editLock.release()
  }

  const handleSave = () => {
    if (!editLock.ready) return
    createMutation.mutate({
      pacientId: Number(id),
      name: form.name.trim(),
      ctSimDatum: form.ctSimDatum || null
    }, { onSuccess: result => {
      closeCreate()
      navigate(`/serie/${result.serieID}`)
    } })
  }

  const setField = (key: keyof NewSerieForm) => (val: string) =>
    setForm(prev => ({ ...prev, [key]: val }))

  if (isLoading) return <BusyIndicator active style={{ display: 'block', margin: '40px auto' }} />
  if (isError || !pacient) return <MessageStrip design="Negative" style={{ margin: 16 }}>Pacient nenalezen</MessageStrip>

  const aktivniSerie = pacient.serie.filter(serie => !serie.archivovano)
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
        open={createOpen && editLock.ready}
        headerText="Nová série"
        onBeforeClose={event => { if (event.detail.escPressed && createMutation.isPending) event.preventDefault() }}
        onClose={closeCreate}
        footer={
          <FlexBox justifyContent="End" gap="8px" style={{ padding: '8px 16px' }}>
            {createMutation.isError && (
              <Label style={{ color: 'var(--sapNegativeColor)', marginRight: 8 }}>Uložení se nezdařilo</Label>
            )}
            <Button disabled={createMutation.isPending} onClick={closeCreate}>Zrušit</Button>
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
            subHeader={<Label>RČ: {formatRodneCislo(pacient.rodneCislo)}</Label>}
            actionsBar={
              <Button onClick={openCreate} disabled={editLock.working || editLock.ready}>Nová série</Button>
            }
          />
        }
      >
        <ObjectPageSection titleText="Série" id="serie">
          {editLock.message && <MessageStrip design="Critical">{editLock.message}</MessageStrip>}
          {aktivniSerie.length === 0
            ? <Text>Žádné série</Text>
            : (
              <AnalyticalTable
                data={aktivniSerie}
                columns={serieColumns}
                onRowClick={(e: any) => navigate(`/serie/${e.detail.row.original.serieID}`)}
                rowHeight={44}
                visibleRows={aktivniSerie.length}
                style={{ cursor: 'pointer' }}
              />
            )}
        </ObjectPageSection>
      </ObjectPage>
    </>
  )
}
