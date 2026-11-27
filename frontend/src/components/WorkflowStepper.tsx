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

interface WorkflowStepperProps { workflow: WorkflowDto }

export default function WorkflowStepper({ workflow: wf }: WorkflowStepperProps) {
  const pct = Math.round((wf.completedSteps / wf.totalSteps) * 100)

  const steps: StepProps[] = [
    { label: 'CT Sim',     done: wf.step1CtSim.done,      detail: wf.step1CtSim.datum },
    { label: 'Stažení',    done: wf.step2Stazeni.done,    detail: wf.step2Stazeni.uzivatel?.fullName },
    { label: 'Konturace',  done: wf.step3Konturace.done,  detail: wf.step3Konturace.uzivatel?.fullName },
    { label: 'Zakreslení', done: wf.step4Zakresleni.done, detail: wf.step4Zakresleni.datum, warn: wf.zakresleniChybi },
    { label: 'Plánování',  done: wf.step5Planovani.done,  detail: wf.step5Planovani.uzivatel?.fullName, warn: wf.planovatChybi },
  ]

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
        displayValue={`${wf.completedSteps}/${wf.totalSteps} kroků`}
        valueState={pct === 100 ? 'Positive' : wf.zakresleniChybi || wf.planovatChybi ? 'Critical' : 'None'}
        style={{ width: '100%' }}
      />
    </div>
  )
}
