import { useState } from 'react'
import { useParams, useNavigate } from 'react-router-dom'
import {
  ObjectPage, ObjectPageSection, ObjectPageTitle,
  Label, Text, Button, FlexBox, BusyIndicator, MessageStrip,
  Tag, Breadcrumbs, BreadcrumbsItem,
  Form, FormGroup, FormItem,
  Dialog, Input, Select, Option, TextArea, DatePicker, DateTimePicker
} from '@ui5/webcomponents-react'
import { useSerieDetail, useArchiveSerie, useRestoreSerie, useUpdateSerie } from '../api/serie'
import type { UpdateSerieRequest } from '../api/serie'
import { useUzivatele } from '../api/codebooks'
import WorkflowStepper from '../components/WorkflowStepper'

interface EditForm {
  name: string
  ctSimDatum: string
  stazeniUzivatelId: string
  stazenoDatumCas: string
  konturaceUzivatelId: string
  konturaceDatumCas: string
  zahajeniDatum: string
  zakresleniDatum: string
  planovaniUzivatelId: string
  planovaniDatumCas: string
  note: string
}

const fmtDt = (iso?: string) => iso ? iso.substring(0, 16).replace('T', ' ') : ''
const toIso = (val: string): string | null => val ? val.replace(' ', 'T') + ':00' : null

export default function SerieObjectPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()
  const serieId = Number(id)

  const { data: serie, isLoading, isError } = useSerieDetail(serieId)
  const archiveMutation = useArchiveSerie()
  const restoreMutation = useRestoreSerie()
  const updateMutation = useUpdateSerie()

  const { data: fyzici = [] } = useUzivatele('Fyzik')
  const { data: lekari = [] } = useUzivatele('Lekar')

  const [editOpen, setEditOpen] = useState(false)
  const [form, setForm] = useState<EditForm>({
    name: '', ctSimDatum: '', stazeniUzivatelId: '', stazenoDatumCas: '',
    konturaceUzivatelId: '', konturaceDatumCas: '', zahajeniDatum: '',
    zakresleniDatum: '', planovaniUzivatelId: '', planovaniDatumCas: '', note: ''
  })

  if (isLoading) return <BusyIndicator active style={{ display: 'block', margin: '40px auto' }} />
  if (isError || !serie) return <MessageStrip design="Negative" style={{ margin: 16 }}>Serie nenalezena</MessageStrip>

  const handleArchive = async () => { await archiveMutation.mutateAsync(serieId) }
  const handleRestore = async () => { await restoreMutation.mutateAsync(serieId) }

  const openEdit = () => {
    setForm({
      name: serie.name,
      ctSimDatum: serie.ctSimDatum ?? '',
      stazeniUzivatelId: String(serie.workflow.step2Stazeni.uzivatel?.uzivatelID ?? ''),
      stazenoDatumCas: fmtDt(serie.workflow.step2Stazeni.datumCas),
      konturaceUzivatelId: String(serie.workflow.step3Konturace.uzivatel?.uzivatelID ?? ''),
      konturaceDatumCas: fmtDt(serie.workflow.step3Konturace.datumCas),
      zahajeniDatum: serie.zahajeniDatum ?? '',
      zakresleniDatum: serie.zakresleniDatum ?? '',
      planovaniUzivatelId: String(serie.workflow.step5Planovani.uzivatel?.uzivatelID ?? ''),
      planovaniDatumCas: fmtDt(serie.workflow.step5Planovani.datumCas),
      note: serie.note ?? ''
    })
    setEditOpen(true)
  }

  const setField = (key: keyof EditForm) => (val: string) =>
    setForm(prev => ({ ...prev, [key]: val }))

  const handleSave = async () => {
    const payload: UpdateSerieRequest = {
      name: form.name,
      ctSimDatum: form.ctSimDatum || null,
      stazeniUzivatelId: form.stazeniUzivatelId ? Number(form.stazeniUzivatelId) : null,
      stazenoDatumCas: toIso(form.stazenoDatumCas),
      konturaceUzivatelId: form.konturaceUzivatelId ? Number(form.konturaceUzivatelId) : null,
      konturaceDatumCas: toIso(form.konturaceDatumCas),
      zahajeniDatum: form.zahajeniDatum || null,
      zakresleniDatum: form.zakresleniDatum || null,
      planovaniUzivatelId: form.planovaniUzivatelId ? Number(form.planovaniUzivatelId) : null,
      planovaniDatumCas: toIso(form.planovaniDatumCas),
      note: form.note || null
    }
    await updateMutation.mutateAsync({ id: serieId, data: payload })
    setEditOpen(false)
  }

  return (
    <>
      <Dialog
        open={editOpen}
        headerText="Upravit sérii"
        onClose={() => setEditOpen(false)}
        style={{ width: 680 }}
        footer={
          <FlexBox justifyContent="End" gap="8px" style={{ padding: '8px 16px' }}>
            {updateMutation.isError && (
              <Label style={{ color: 'var(--sapNegativeColor)', marginRight: 8 }}>Uložení se nezdařilo</Label>
            )}
            <Button onClick={() => setEditOpen(false)}>Zrušit</Button>
            <Button
              design="Emphasized"
              onClick={handleSave}
              disabled={updateMutation.isPending || !form.name.trim()}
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
            <FormItem labelContent={<Label>Datum zahájení</Label>}>
              <DatePicker
                key={`zahajeni-${editOpen}`}
                value={form.zahajeniDatum}
                formatPattern="yyyy-MM-dd"
                onChange={(e: any) => setField('zahajeniDatum')(e.detail.value ?? '')}
                style={{ width: '100%' }}
              />
            </FormItem>
            <FormItem labelContent={<Label>Datum zakreslení</Label>}>
              <DatePicker
                key={`zakresleni-${editOpen}`}
                value={form.zakresleniDatum}
                formatPattern="yyyy-MM-dd"
                onChange={(e: any) => setField('zakresleniDatum')(e.detail.value ?? '')}
                style={{ width: '100%' }}
              />
            </FormItem>
          </FormGroup>
          <FormGroup headerText="Stažení">
            <FormItem labelContent={<Label>Fyzik</Label>}>
              <Select
                key={`stazeni-fyzik-${form.stazeniUzivatelId}`}
                onChange={(e: any) => setField('stazeniUzivatelId')(e.detail.selectedOption.value)}
                style={{ width: '100%' }}
              >
                <Option value="" selected={form.stazeniUzivatelId === ''}>— žádný —</Option>
                {fyzici.map(f => (
                  <Option
                    key={f.uzivatelID}
                    value={String(f.uzivatelID)}
                    selected={form.stazeniUzivatelId === String(f.uzivatelID)}
                  >
                    {f.fullName}
                  </Option>
                ))}
              </Select>
            </FormItem>
            <FormItem labelContent={<Label>Datum stažení</Label>}>
              <DateTimePicker
                key={`stazeni-dt-${editOpen}`}
                value={form.stazenoDatumCas}
                formatPattern="yyyy-MM-dd HH:mm"
                onChange={(e: any) => setField('stazenoDatumCas')(e.detail.value ?? '')}
                style={{ width: '100%' }}
              />
            </FormItem>
          </FormGroup>
          <FormGroup headerText="Konturace">
            <FormItem labelContent={<Label>Lékař</Label>}>
              <Select
                key={`konturace-lekar-${form.konturaceUzivatelId}`}
                onChange={(e: any) => setField('konturaceUzivatelId')(e.detail.selectedOption.value)}
                style={{ width: '100%' }}
              >
                <Option value="" selected={form.konturaceUzivatelId === ''}>— žádný —</Option>
                {lekari.map(l => (
                  <Option
                    key={l.uzivatelID}
                    value={String(l.uzivatelID)}
                    selected={form.konturaceUzivatelId === String(l.uzivatelID)}
                  >
                    {l.fullName}
                  </Option>
                ))}
              </Select>
            </FormItem>
            <FormItem labelContent={<Label>Datum konturace</Label>}>
              <DateTimePicker
                key={`konturace-dt-${editOpen}`}
                value={form.konturaceDatumCas}
                formatPattern="yyyy-MM-dd HH:mm"
                onChange={(e: any) => setField('konturaceDatumCas')(e.detail.value ?? '')}
                style={{ width: '100%' }}
              />
            </FormItem>
          </FormGroup>
          <FormGroup headerText="Plánování">
            <FormItem labelContent={<Label>Fyzik</Label>}>
              <Select
                key={`planovani-fyzik-${form.planovaniUzivatelId}`}
                onChange={(e: any) => setField('planovaniUzivatelId')(e.detail.selectedOption.value)}
                style={{ width: '100%' }}
              >
                <Option value="" selected={form.planovaniUzivatelId === ''}>— žádný —</Option>
                {fyzici.map(f => (
                  <Option
                    key={f.uzivatelID}
                    value={String(f.uzivatelID)}
                    selected={form.planovaniUzivatelId === String(f.uzivatelID)}
                  >
                    {f.fullName}
                  </Option>
                ))}
              </Select>
            </FormItem>
            <FormItem labelContent={<Label>Datum plánování</Label>}>
              <DateTimePicker
                key={`planovani-dt-${editOpen}`}
                value={form.planovaniDatumCas}
                formatPattern="yyyy-MM-dd HH:mm"
                onChange={(e: any) => setField('planovaniDatumCas')(e.detail.value ?? '')}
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
                  ? <Button onClick={handleRestore} icon="refresh">Obnovit</Button>
                  : <Button onClick={handleArchive} icon="archive">Archivovat</Button>
                }
                <Button icon="edit" design="Emphasized" onClick={openEdit}>Upravit</Button>
              </FlexBox>
            }
          />
        }
      >
        <ObjectPageSection titleText="Workflow" id="workflow">
          <WorkflowStepper workflow={serie.workflow} />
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
              <FormItem labelContent={<Label>Konturace</Label>}><Text>{serie.workflow.step3Konturace.uzivatel?.fullName ?? '–'}</Text></FormItem>
              <FormItem labelContent={<Label>Datum konturace</Label>}><Text>{serie.workflow.step3Konturace.datumCas ? new Date(serie.workflow.step3Konturace.datumCas).toLocaleDateString('cs') : '–'}</Text></FormItem>
              <FormItem labelContent={<Label>Plánování</Label>}><Text>{serie.workflow.step5Planovani.uzivatel?.fullName ?? '–'}</Text></FormItem>
              <FormItem labelContent={<Label>Datum plánování</Label>}><Text>{serie.workflow.step5Planovani.datumCas ? new Date(serie.workflow.step5Planovani.datumCas).toLocaleDateString('cs') : '–'}</Text></FormItem>
            </FormGroup>
          </Form>
        </ObjectPageSection>

        <ObjectPageSection titleText="Poznámka" id="poznamka">
          <Text style={{ whiteSpace: 'pre-wrap' }}>{serie.note ?? '–'}</Text>
        </ObjectPageSection>

        <ObjectPageSection titleText="Kurzy" id="kurzy">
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
                      <td style={{ padding: '8px 12px' }}><Tag hideStateIcon colorScheme={k.naplanovano ? '8' : '1'}>{k.naplanovano ? 'Ano' : 'Ne'}</Tag></td>
                      <td style={{ padding: '8px 12px' }}><Tag hideStateIcon colorScheme={k.overeno ? '8' : '1'}>{k.overeno ? 'Ano' : 'Ne'}</Tag></td>
                      <td style={{ padding: '8px 12px' }}>{k.note ?? '–'}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
            )}
        </ObjectPageSection>

        <ObjectPageSection titleText="Audit" id="audit">
          <Form layout="S1 M2 L2">
            <FormGroup headerText="">
              <FormItem labelContent={<Label>Vytvořeno kým</Label>}><Text>{serie.vytvorenoKym}</Text></FormItem>
              <FormItem labelContent={<Label>Vytvořeno kdy</Label>}><Text>{new Date(serie.vytvorenoDatumCas).toLocaleString('cs')}</Text></FormItem>
              <FormItem labelContent={<Label>Změněno kým</Label>}><Text>{serie.zmenenoKym ?? '–'}</Text></FormItem>
              <FormItem labelContent={<Label>Změněno kdy</Label>}><Text>{serie.zmenenoDatumCas ? new Date(serie.zmenenoDatumCas).toLocaleString('cs') : '–'}</Text></FormItem>
            </FormGroup>
          </Form>
        </ObjectPageSection>
      </ObjectPage>
    </>
  )
}
