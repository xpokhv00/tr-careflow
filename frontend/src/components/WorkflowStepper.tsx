import { ProgressIndicator, Icon, Text } from '@ui5/webcomponents-react'
import type { WorkflowDto } from '../api/types'

interface StepProps { label: string; done: boolean; detail?: string; warn?: boolean }

function Step({ label, done, detail, warn }: StepProps) {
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
    </div>
  )
}

interface WorkflowStepperProps { workflow: WorkflowDto; zahajeniDatum?: string }

export default function WorkflowStepper({ workflow: wf, zahajeniDatum }: WorkflowStepperProps) {
  const drawingDate = wf.step4Zakresleni.datum ?? wf.step3Konturace.datumCas?.slice(0, 10)
  const drawingDone = wf.step4Zakresleni.done || Boolean(drawingDate)
  const startDate = wf.stepZahajeni?.datum ?? zahajeniDatum
  const startDone = wf.stepZahajeni?.done ?? Boolean(startDate)
  const missingDrawing = startDone && !drawingDone
  const needsPlanning = drawingDone && !wf.step5Planovani.uzivatel

  const steps: StepProps[] = [
    { label: 'Stažení', done: wf.step2Stazeni.done, detail: wf.step2Stazeni.uzivatel?.fullName },
    {
      label: 'Zakreslení',
      done: drawingDone,
      detail: [wf.step3Konturace.uzivatel?.fullName, drawingDate].filter(Boolean).join(' · '),
      warn: missingDrawing
    },
    { label: 'Plánování', done: wf.step5Planovani.done, detail: wf.step5Planovani.uzivatel?.fullName, warn: needsPlanning },
    { label: 'Zahájení', done: startDone, detail: startDate }
  ]
  const completed = steps.filter(step => step.done).length
  const pct = Math.round(completed / steps.length * 100)

  return (
    <div style={{ padding: '16px 0' }}>
      <div style={{ display: 'flex', alignItems: 'flex-start', marginBottom: 12 }}>
        {steps.map((s, i) => (
          <div key={i} style={{ display: 'contents' }}>
            <Step {...s} />
            {i < steps.length - 1 && (
              <div style={{ flex: 0.3, height: 2, background: 'var(--sapNeutralBorderColor)', marginTop: 18, alignSelf: 'flex-start' }} />
            )}
          </div>
        ))}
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
