import { ProgressIndicator, Icon, Text, Button } from '@ui5/webcomponents-react'
import type { WorkflowDto } from '../api/types'
import type { SerieWorkflowStage } from '../api/serie'

interface StepProps {
  label: string
  done: boolean
  detail?: string
  warn?: boolean
  action?: { label: string; run: () => void; disabled?: boolean }
}

function Step({ label, done, detail, warn, action }: StepProps) {
  return (
    <div style={{ textAlign: 'center', flex: 1, padding: '0 4px' }}>
      <div style={{
        width: 36, height: 36, borderRadius: '50%', margin: '0 auto 4px',
        background: done ? 'var(--sapPositiveColor)' : warn ? 'var(--sapCriticalColor)' : 'var(--sapNeutralBorderColor)',
        display: 'flex', alignItems: 'center', justifyContent: 'center'
      }}>
        <Icon name={done ? 'accept' : warn ? 'alert' : 'circle-task'} style={{ color: 'white', fontSize: 18 }} />
      </div>
      <Text style={{ display: 'block', fontSize: 12, fontWeight: 600 }}>{label}</Text>
      {detail && <Text style={{ display: 'block', fontSize: 11, color: 'var(--sapContent_LabelColor)' }}>{detail}</Text>}
      {action && (
        <Button design="Transparent" disabled={action.disabled} onClick={action.run} style={{ marginTop: 4 }}>
          {action.label}
        </Button>
      )}
    </div>
  )
}

interface WorkflowStepperProps {
  workflow: WorkflowDto
  zahajeniDatum?: string
  onRecord?: (stage: SerieWorkflowStage) => void
  canRecordFyzik?: boolean
  canRecordZakresleni?: boolean
  actionDisabled?: boolean
}

const formatTime = (value?: string) => value?.slice(0, 16).replace('T', ' ')
const detail = (name?: string, time?: string) => [name, time].filter(Boolean).join(' · ')

export default function WorkflowStepper({
  workflow: wf, zahajeniDatum, onRecord, canRecordFyzik, canRecordZakresleni, actionDisabled
}: WorkflowStepperProps) {
  const drawingDate = wf.step4Zakresleni.datum ?? wf.step3Konturace.datumCas?.slice(0, 10)
  const drawingDone = wf.step4Zakresleni.done || Boolean(drawingDate)
  const startDate = wf.stepZahajeni?.datum ?? zahajeniDatum
  const startDone = wf.stepZahajeni?.done ?? Boolean(startDate)
  const missingDrawing = startDone && !drawingDone
  const needsPlanning = drawingDone && !wf.step5Planovani.uzivatel

  const action = (label: string, stage: SerieWorkflowStage): StepProps['action'] =>
    onRecord && { label, run: () => onRecord(stage), disabled: actionDisabled }

  const steps: StepProps[] = [
    {
      label: 'Stažení',
      done: wf.step2Stazeni.done,
      detail: detail(wf.step2Stazeni.uzivatel?.fullName, formatTime(wf.step2Stazeni.datumCas)),
      action: canRecordFyzik && !wf.step2Stazeni.done ? action('Zaznamenat stažení', 'stazeni') : undefined
    },
    {
      label: 'Zakreslení',
      done: drawingDone,
      detail: detail(wf.step3Konturace.uzivatel?.fullName, formatTime(wf.step3Konturace.datumCas) ?? drawingDate),
      warn: missingDrawing,
      action: canRecordZakresleni && !drawingDone ? action('Zaznamenat zakreslení', 'zakresleni') : undefined
    },
    {
      label: 'Plánování',
      done: wf.step5Planovani.done,
      detail: detail(wf.step5Planovani.uzivatel?.fullName, formatTime(wf.step5Planovani.datumCas)),
      warn: needsPlanning,
      action: canRecordFyzik ? action(wf.step5Planovani.done ? 'Přeplánovat' : 'Naplánovat', 'planovani') : undefined
    },
    {
      label: 'Zahájení',
      done: startDone,
      detail: detail(wf.stepZahajeni?.uzivatel?.fullName, formatTime(wf.stepZahajeni?.datumCas) ?? startDate),
      action: !startDone ? action('Zaznamenat zahájení', 'zahajeni') : undefined
    }
  ]
  const completed = steps.filter(step => step.done).length
  const pct = Math.round(completed / steps.length * 100)

  return (
    <div style={{ padding: '16px 0' }}>
      <div style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fit, minmax(min(100%, 145px), 1fr))',
        gap: '12px 4px',
        marginBottom: 12
      }}>
        {steps.map(step => <Step key={step.label} {...step} />)}
      </div>
      <ProgressIndicator
        value={pct}
        displayValue={`${completed}/${steps.length} kroků`}
        valueState={pct === 100 ? 'Positive' : missingDrawing || needsPlanning ? 'Critical' : 'None'}
        style={{ width: '100%' }}
      />
    </div>
  )
}
