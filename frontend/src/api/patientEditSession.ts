export interface PatientEditSession {
  patientId: number
  token: string
  ready: boolean
  lost: (message: string) => void
}

export const patientEditSession: { current?: PatientEditSession } = {}
