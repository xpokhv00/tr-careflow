import { useParams, useNavigate } from 'react-router-dom'
import {
  ObjectPage, ObjectPageSection,
  Label, Text, Button, FlexBox, BusyIndicator, MessageStrip,
  Badge, DynamicPageTitle, Breadcrumbs, BreadcrumbsItem,
  Form, FormGroup, FormItem
} from '@ui5/webcomponents-react'
import { useSerieDetail, useArchiveSerie, useRestoreSerie } from '../api/serie'
import WorkflowStepper from '../components/WorkflowStepper'

export default function SerieObjectPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const serieId = Number(id)

  const { data: serie, isLoading, isError } = useSerieDetail(serieId)
  const archiveMutation = useArchiveSerie()
  const restoreMutation = useRestoreSerie()

  if (isLoading) return <BusyIndicator active style={{ display: 'block', margin: '40px auto' }} />
  if (isError || !serie) return <MessageStrip design="Negative" style={{ margin: 16 }}>Serie nenalezena</MessageStrip>

  const handleArchive = async () => { await archiveMutation.mutateAsync(serieId) }
  const handleRestore = async () => { await restoreMutation.mutateAsync(serieId) }

  return (
    <ObjectPage
      headerTitle={
        <DynamicPageTitle
          breadcrumbs={
            <Breadcrumbs>
              <BreadcrumbsItem onClick={() => navigate('/serie')}>Serie</BreadcrumbsItem>
              <BreadcrumbsItem>{serie.name}</BreadcrumbsItem>
            </Breadcrumbs>
          }
          header={<Label style={{ fontSize: 20, fontWeight: 600 }}>{serie.name}</Label>}
          subHeader={<Label>{serie.pacientFullName}</Label>}
          actionsBar={
            <FlexBox gap="8px">
              {serie.archivovano
                ? <Button onClick={handleRestore} icon="refresh">Obnovit</Button>
                : <Button onClick={handleArchive} icon="archive">Archivovat</Button>
              }
              <Button icon="edit" design="Emphasized">Upravit</Button>
            </FlexBox>
          }
          tags={[
            serie.archivovano
              ? <Badge colorScheme="1" key="arch">Archivováno</Badge>
              : <Badge colorScheme="8" key="act">Aktivní</Badge>
          ]}
        />
      }
    >
      <ObjectPageSection title="Workflow" id="workflow">
        <WorkflowStepper workflow={serie.workflow} />
      </ObjectPageSection>

      <ObjectPageSection title="Základní informace" id="info">
        <Form columnsL={3} columnsM={2} columnsS={1}>
          <FormGroup>
            <FormItem label="Pacient"><Text>{serie.pacientFullName}</Text></FormItem>
            <FormItem label="Název série"><Text>{serie.name}</Text></FormItem>
            <FormItem label="CT Sim datum"><Text>{serie.ctSimDatum ?? '–'}</Text></FormItem>
            <FormItem label="Datum zahájení"><Text>{serie.zahajeniDatum ?? '–'}</Text></FormItem>
            <FormItem label="OVS"><Text>{serie.ovs ?? '–'}</Text></FormItem>
            <FormItem label="Zakreslení"><Text>{serie.zakresleniDatum ?? '–'}</Text></FormItem>
          </FormGroup>
          <FormGroup>
            <FormItem label="Stažení"><Text>{serie.workflow.step2Stazeni.uzivatel?.fullName ?? '–'}</Text></FormItem>
            <FormItem label="Datum stažení"><Text>{serie.workflow.step2Stazeni.datumCas ? new Date(serie.workflow.step2Stazeni.datumCas).toLocaleDateString('cs') : '–'}</Text></FormItem>
            <FormItem label="Konturace"><Text>{serie.workflow.step3Konturace.uzivatel?.fullName ?? '–'}</Text></FormItem>
            <FormItem label="Datum konturace"><Text>{serie.workflow.step3Konturace.datumCas ? new Date(serie.workflow.step3Konturace.datumCas).toLocaleDateString('cs') : '–'}</Text></FormItem>
            <FormItem label="Plánování"><Text>{serie.workflow.step5Planovani.uzivatel?.fullName ?? '–'}</Text></FormItem>
            <FormItem label="Datum plánování"><Text>{serie.workflow.step5Planovani.datumCas ? new Date(serie.workflow.step5Planovani.datumCas).toLocaleDateString('cs') : '–'}</Text></FormItem>
          </FormGroup>
        </Form>
      </ObjectPageSection>

      {serie.note && (
        <ObjectPageSection title="Poznámka" id="poznamka">
          <Text style={{ whiteSpace: 'pre-wrap' }}>{serie.note}</Text>
        </ObjectPageSection>
      )}

      <ObjectPageSection title="Kurzy" id="kurzy">
        {serie.kurzy.length === 0
          ? <Text>Žádné kurzy</Text>
          : (
            <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 14 }}>
              <thead>
                <tr style={{ background: 'var(--sapList_HeaderBackground)' }}>
                  {['Název', 'Lokalita', 'Technika', 'Urychlovač', 'Naplánováno', 'Ověřeno', 'Poznámka'].map(h => (
                    <th key={h} style={{ padding: '8px 12px', textAlign: 'left', borderBottom: '1px solid var(--sapList_BorderColor)', fontWeight: 600 }}>{h}</th>
                  ))}
                </tr>
              </thead>
              <tbody>
                {serie.kurzy.map(k => (
                  <tr key={k.kurzID} style={{ borderBottom: '1px solid var(--sapList_BorderColor)' }}>
                    <td style={{ padding: '8px 12px' }}>{k.name}</td>
                    <td style={{ padding: '8px 12px' }}>{k.lokalitaName ?? '–'}</td>
                    <td style={{ padding: '8px 12px' }}>{k.technikaName ?? '–'}</td>
                    <td style={{ padding: '8px 12px' }}>{k.urychlovacName ?? '–'}</td>
                    <td style={{ padding: '8px 12px' }}><Badge colorScheme={k.naplanovano ? '8' : '1'}>{k.naplanovano ? 'Ano' : 'Ne'}</Badge></td>
                    <td style={{ padding: '8px 12px' }}><Badge colorScheme={k.overeno ? '8' : '1'}>{k.overeno ? 'Ano' : 'Ne'}</Badge></td>
                    <td style={{ padding: '8px 12px' }}>{k.note ?? '–'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
      </ObjectPageSection>

      <ObjectPageSection title="Audit" id="audit">
        <Form columnsL={2} columnsM={1} columnsS={1}>
          <FormGroup>
            <FormItem label="Vytvořeno kým"><Text>{serie.vytvorenoKym}</Text></FormItem>
            <FormItem label="Vytvořeno kdy"><Text>{new Date(serie.vytvorenoDatumCas).toLocaleString('cs')}</Text></FormItem>
            <FormItem label="Změněno kým"><Text>{serie.zmenenoKym ?? '–'}</Text></FormItem>
            <FormItem label="Změněno kdy"><Text>{serie.zmenenoDatumCas ? new Date(serie.zmenenoDatumCas).toLocaleString('cs') : '–'}</Text></FormItem>
          </FormGroup>
        </Form>
      </ObjectPageSection>
    </ObjectPage>
  )
}
