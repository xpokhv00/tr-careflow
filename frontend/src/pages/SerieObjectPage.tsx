import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ObjectPage, ObjectPageSection, ObjectPageTitle,
  Label, Text, Button, FlexBox, BusyIndicator, MessageStrip,
  Tag, Breadcrumbs, BreadcrumbsItem,
  Form, FormGroup, FormItem,
  Dialog, Input, TextArea, DatePicker, DateTimePicker
} from '@ui5/webcomponents-react'
import { useSerieDetail, useArchiveSerie, useRestoreSerie, useUpdateSerie, useRecordSerieStage } from '../api/serie'
import type { SerieWorkflowStage, UpdateSerieRequest } from '../api/serie'
import WorkflowStepper from '../components/WorkflowStepper'
import { usePatientEditLock } from '../components/usePatientEditLock'
import KurzyEditor from '../components/KurzyEditor'
import { fmtDateTime } from '../api/import'

interface EditForm {
  name: string
  ctSimDatum: string
  note: string
}

export default function SerieObjectPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const serieId = Number(id)
  const role = JSON.parse(localStorage.getItem('user') ?? 'null')?.role
  const canEditFyzikStages = role === 'Fyzik'
  const canEditZakresleni = role === 'Lekar'

  const { data: serie, isLoading, isError, refetch: refreshSerie } = useSerieDetail(serieId)
  const archiveMutation = useArchiveSerie()
  const restoreMutation = useRestoreSerie()
  const updateMutation = useUpdateSerie()
  const recordStage = useRecordSerieStage()
  const editLock = usePatientEditLock(serieId)

  const [editOpen, setEditOpen] = useState(false)
  const [form, setForm] = useState<EditForm>({ name: '', ctSimDatum: '', note: '' })
  const [planningOpen, setPlanningOpen] = useState(false)
  const [plannedAt, setPlannedAt] = useState('')
  const [plannedAtValid, setPlannedAtValid] = useState(false)

  if (isLoading) return <BusyIndicator active style={{ display: 'block', margin: '40px auto' }} />
  if (isError || !serie) return <MessageStrip design="Negative" style={{ margin: 16 }}>Serie nenalezena</MessageStrip>

  const canSaveWorkflow = serie.workflow.stepZahajeni !== undefined

  const changeArchive = async () => {
    if (!await editLock.acquire(serie.pacientID)) return
    const mutation = serie.archivovano ? restoreMutation : archiveMutation
    mutation.mutate(serieId, { onSettled: () => { void editLock.release() } })
  }

  const closeEdit = () => {
    setEditOpen(false)
    void editLock.release()
  }

  const openEdit = async () => {
    if (!await editLock.acquire(serie.pacientID)) return
    const result = await refreshSerie()
    if (result.isError || !result.data) {
      void editLock.release()
      return
    }
    const refreshed = result.data
    updateMutation.reset()
    setForm({
      name: refreshed.name,
      ctSimDatum: refreshed.ctSimDatum ?? '',
      note: refreshed.note ?? ''
    })
    setEditOpen(true)
  }

  const setField = (key: keyof EditForm) => (val: string) =>
    setForm(prev => ({ ...prev, [key]: val }))

  const handleSave = () => {
    if (!canSaveWorkflow || !editLock.ready) return
    const payload: UpdateSerieRequest = {
      name: form.name,
      ctSimDatum: form.ctSimDatum || null,
      preserveFyzikStages: true,
      preserveZakresleni: true,
      preserveZahajeni: true,
      zahajeniDatum: serie.zahajeniDatum ?? null,
      note: form.note || null
    }
    updateMutation.mutate({ id: serieId, data: payload }, { onSuccess: closeEdit })
  }

  const closePlanning = () => {
    setPlanningOpen(false)
    void editLock.release()
  }

  const startStage = async (stage: SerieWorkflowStage) => {
    recordStage.reset()
    if (!await editLock.acquire(serie.pacientID)) return
    if (stage === 'planovani') {
      const result = await refreshSerie()
      if (result.isError || !result.data) {
        void editLock.release()
        return
      }
      const storedTime = result.data.workflow.step5Planovani.datumCas
      setPlannedAt(storedTime?.slice(0, 16).replace('T', ' ') ?? '')
      setPlannedAtValid(Boolean(storedTime))
      setPlanningOpen(true)
      return
    }
    recordStage.mutate({ id: serieId, stage }, { onSettled: () => { void editLock.release() } })
  }

  const savePlanning = () => {
    if (!editLock.ready || !plannedAtValid || !plannedAt || recordStage.isPending) return
    recordStage.mutate(
      { id: serieId, stage: 'planovani', plannedAt: plannedAt.replace(' ', 'T') + ':00' },
      { onSuccess: closePlanning }
    )
  }

  return (
    <>
      <Dialog
        open={planningOpen && editLock.ready}
        headerText="Naplánovat"
        onBeforeClose={event => {
          if (event.detail.escPressed && recordStage.isPending) event.preventDefault()
        }}
        onClose={closePlanning}
        footer={
          <FlexBox justifyContent="End" gap="8px" style={{ padding: '8px 16px' }}>
            <Button disabled={recordStage.isPending} onClick={closePlanning}>Zrušit</Button>
            <Button design="Emphasized" disabled={!plannedAt || !plannedAtValid || recordStage.isPending}
              onClick={savePlanning}>Uložit</Button>
          </FlexBox>
        }
      >
        <FlexBox direction="Column" gap="8px" style={{ padding: 16 }}>
          {recordStage.isError && <MessageStrip design="Negative">Plánování se nepodařilo uložit.</MessageStrip>}
          <Label for="workflow-planned-at" required>Datum a čas plánování</Label>
          <DateTimePicker
            id="workflow-planned-at"
            key={String(planningOpen)}
            value={plannedAt}
            formatPattern="yyyy-MM-dd HH:mm"
            onChange={event => {
              setPlannedAt(event.detail.value)
              setPlannedAtValid(event.detail.valid)
            }}
          />
        </FlexBox>
      </Dialog>
      <Dialog
        open={editOpen && editLock.ready}
        headerText="Upravit sérii"
        onBeforeClose={event => {
          // A successful save can close the dialog before React renders the settled mutation.
          if (event.detail.escPressed && updateMutation.isPending) event.preventDefault()
        }}
        onClose={closeEdit}
        style={{ width: 680 }}
        footer={
          <FlexBox justifyContent="End" gap="8px" style={{ padding: '8px 16px' }}>
            {updateMutation.isError && (
              <Label style={{ color: 'var(--sapNegativeColor)', marginRight: 8 }}>Uložení se nezdařilo</Label>
            )}
            <Button disabled={updateMutation.isPending} onClick={closeEdit}>Zrušit</Button>
            <Button
              design="Emphasized"
              onClick={handleSave}
              disabled={!canSaveWorkflow || updateMutation.isPending || !form.name.trim()}
            >
              {updateMutation.isPending ? 'Ukládání…' : 'Uložit'}
            </Button>
          </FlexBox>
        }
      >
        <Form layout="S1 M2 L2" style={{ padding: 16 }}>
          <FormGroup headerText="Základní informace">
            <FormItem labelContent={<Label required>Název</Label>}>
              <Input
                value={form.name}
                onInput={(e: any) => setField('name')(e.target.value)}
                style={{ width: '100%' }}
              />
            </FormItem>
            <FormItem labelContent={<Label>CT Sim datum</Label>}>
              <DatePicker
                key={`ctsim-${editOpen}`}
                value={form.ctSimDatum}
                formatPattern="yyyy-MM-dd"
                onChange={(e: any) => setField('ctSimDatum')(e.detail.value ?? '')}
                style={{ width: '100%' }}
              />
            </FormItem>
          </FormGroup>
          <FormGroup headerText="Poznámka">
            <FormItem labelContent={<Label></Label>}>
              <TextArea
                value={form.note}
                onInput={(e: any) => setField('note')(e.target.value)}
                rows={4}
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
                <BreadcrumbsItem onClick={() => navigate('/serie')}>Serie</BreadcrumbsItem>
                <BreadcrumbsItem>{serie.name}</BreadcrumbsItem>
              </Breadcrumbs>
            }
            header={<Label style={{ fontSize: 20, fontWeight: 600 }}>{serie.name}</Label>}
            subHeader={<Label>{serie.pacientFullName}</Label>}
            actionsBar={
              <FlexBox gap="8px" alignItems="Center">
                {serie.archivovano
                  ? <Tag hideStateIcon colorScheme="1">Archivováno</Tag>
                  : <Tag hideStateIcon colorScheme="8">Aktivní</Tag>
                }
                {serie.archivovano
                  ? <Button onClick={changeArchive} disabled={editLock.working || editLock.ready} icon="refresh">Obnovit</Button>
                  : <Button onClick={changeArchive} disabled={editLock.working || editLock.ready} icon="archive">Archivovat</Button>
                }
                <Button icon="edit" design="Emphasized" disabled={!canSaveWorkflow || editLock.working || editLock.ready} onClick={openEdit}>Upravit</Button>
              </FlexBox>
            }
          />
        }
      >
        <ObjectPageSection titleText="Workflow" id="workflow">
          {editLock.message && <MessageStrip design="Critical">{editLock.message}</MessageStrip>}
          {!canSaveWorkflow && (
            <MessageStrip design="Information">Pro úpravu série je potřeba aktualizovat API.</MessageStrip>
          )}
          {recordStage.isError && !planningOpen && !editLock.message && (
            <MessageStrip design="Negative">Záznam kroku se nepodařilo uložit.</MessageStrip>
          )}
          {canSaveWorkflow && !serie.workflow.supportsStageActions && (
            <MessageStrip design="Information">Pro záznam kroků je potřeba aktualizovat API.</MessageStrip>
          )}
          <WorkflowStepper
            workflow={serie.workflow}
            zahajeniDatum={serie.zahajeniDatum}
            onRecord={serie.workflow.supportsStageActions && !serie.archivovano ? startStage : undefined}
            canRecordFyzik={canEditFyzikStages}
            canRecordZakresleni={canEditZakresleni}
            actionDisabled={editLock.working || editLock.ready || recordStage.isPending}
          />
        </ObjectPageSection>

        <ObjectPageSection titleText="Základní informace" id="info">
          <Form layout="S1 M2 L3">
            <FormGroup headerText="">
              <FormItem labelContent={<Label>Pacient</Label>}><Text>{serie.pacientFullName}</Text></FormItem>
              <FormItem labelContent={<Label>Název série</Label>}><Text>{serie.name}</Text></FormItem>
              <FormItem labelContent={<Label>CT Sim datum</Label>}><Text>{serie.ctSimDatum ?? '–'}</Text></FormItem>
              <FormItem labelContent={<Label>Datum zahájení</Label>}><Text>{serie.zahajeniDatum ?? '–'}</Text></FormItem>
              <FormItem labelContent={<Label>OVS</Label>}><Text>{serie.ovs ?? '–'}</Text></FormItem>
              <FormItem labelContent={<Label>Zakreslení</Label>}><Text>{serie.zakresleniDatum ?? '–'}</Text></FormItem>
            </FormGroup>
            <FormGroup headerText="">
              <FormItem labelContent={<Label>Stažení</Label>}><Text>{serie.workflow.step2Stazeni.uzivatel?.fullName ?? '–'}</Text></FormItem>
              <FormItem labelContent={<Label>Datum stažení</Label>}><Text>{serie.workflow.step2Stazeni.datumCas ? new Date(serie.workflow.step2Stazeni.datumCas).toLocaleDateString('cs') : '–'}</Text></FormItem>
              <FormItem labelContent={<Label>Lékař pro zakreslení</Label>}><Text>{serie.workflow.step3Konturace.uzivatel?.fullName ?? '–'}</Text></FormItem>
              <FormItem labelContent={<Label>Plánování</Label>}><Text>{serie.workflow.step5Planovani.uzivatel?.fullName ?? '–'}</Text></FormItem>
              <FormItem labelContent={<Label>Datum plánování</Label>}><Text>{serie.workflow.step5Planovani.datumCas ? new Date(serie.workflow.step5Planovani.datumCas).toLocaleDateString('cs') : '–'}</Text></FormItem>
            </FormGroup>
          </Form>
        </ObjectPageSection>

        <ObjectPageSection titleText="Poznámka" id="poznamka">
          <Text style={{ whiteSpace: 'pre-wrap' }}>{serie.note ?? '–'}</Text>
        </ObjectPageSection>

        <ObjectPageSection titleText="Kurzy" id="kurzy">
          <KurzyEditor key={serieId} serieId={serieId} serieName={serie.name} patientId={serie.pacientID} />
        </ObjectPageSection>

        <ObjectPageSection titleText="Audit" id="audit">
          <Form layout="S1 M2 L2">
            <FormGroup headerText="">
              <FormItem labelContent={<Label>Vytvořeno kým</Label>}><Text>{serie.vytvorenoKym}</Text></FormItem>
              <FormItem labelContent={<Label>Vytvořeno kdy</Label>}><Text>{fmtDateTime(serie.vytvorenoDatumCas)}</Text></FormItem>
              <FormItem labelContent={<Label>Změněno kým</Label>}><Text>{serie.zmenenoKym ?? '–'}</Text></FormItem>
              <FormItem labelContent={<Label>Změněno kdy</Label>}><Text>{fmtDateTime(serie.zmenenoDatumCas)}</Text></FormItem>
            </FormGroup>
            {(serie.importy ?? []).map(imp => (
              <FormGroup key={imp.importZaznamID} headerText={`Import z externího systému · kurz ${imp.courseId}`}>
                <FormItem labelContent={<Label>Zdroj</Label>}><Text>{imp.zdroj}</Text></FormItem>
                <FormItem labelContent={<Label>Dávka / požadavek</Label>}><Text>{imp.davkaID}</Text></FormItem>
                <FormItem labelContent={<Label>Přijato kdy</Label>}><Text>{fmtDateTime(imp.prijatoDatumCas)}</Text></FormItem>
                <FormItem labelContent={<Label>Importoval (potvrdil)</Label>}><Text>{imp.zpracovalKym ?? '–'}</Text></FormItem>
                <FormItem labelContent={<Label>Importováno kdy</Label>}><Text>{fmtDateTime(imp.zpracovanoDatumCas)}</Text></FormItem>
                <FormItem labelContent={<Label>Výsledek</Label>}><Text>{imp.vysledek ?? '–'}</Text></FormItem>
              </FormGroup>
            ))}
          </Form>
        </ObjectPageSection>
      </ObjectPage>
    </>
  )
}
