export interface PagedResult<T> {
  items: T[]
  totalCount: number
  page: number
  pageSize: number
}

export interface WorkflowDateStepDto { done: boolean; datum?: string }
export interface UzivatelRefDto { uzivatelID: number; fullName: string; role: string }
export interface WorkflowUserStepDto { done: boolean; uzivatel?: UzivatelRefDto; datumCas?: string }
export interface WorkflowDto {
  step1CtSim: WorkflowDateStepDto
  step2Stazeni: WorkflowUserStepDto
  step3Konturace: WorkflowUserStepDto
  step4Zakresleni: WorkflowDateStepDto
  step5Planovani: WorkflowUserStepDto
  supportsStageActions?: boolean
  stepZahajeni?: WorkflowDateStepDto & { uzivatel?: UzivatelRefDto; datumCas?: string }
  completedSteps: number
  totalSteps: number
  zakresleniChybi: boolean
  planovatChybi: boolean
}

export interface SerieListItemDto {
  serieID: number
  pacientID: number
  rodneCislo: string
  pacientFullName: string
  name: string
  ctSimDatum?: string
  zahajeniDatum?: string
  ovs?: string
  zakresleniDatum?: string
  archivovano: boolean
  odstraneno: boolean
  workflow: WorkflowDto
  vytvorenoKym: string
  vytvorenoDatumCas: string
  zmenenoKym?: string
  zmenenoDatumCas?: string
}

export interface KurzDto {
  kurzID: number
  serieID: number
  name: string
  lokalitaID?: number
  lokalitaName?: string
  technikaID?: number
  technikaName?: string
  urychlovacID?: number
  urychlovacName?: string
  naplanovano: boolean
  overeno: boolean
  aktivni: boolean
  note?: string
  /** Prescribed number of fractions (treatment days); empty = not decided yet. */
  pocetFrakci?: number
}

export interface SerieDetailDto extends SerieListItemDto {
  note?: string
  kurzy: KurzDto[]
  /** Imports from external systems that created this serie or added a course to it. */
  importy?: SerieImportDto[]
}

export interface SerieImportDto {
  importZaznamID: number
  zdroj: string
  davkaID: string
  courseId: string
  stav: string
  vysledek?: string
  prijatoDatumCas: string
  zpracovanoDatumCas?: string
  zpracovalKym?: string
}

export interface PacientDto {
  pacientID: number
  lastName: string
  firstName: string
  fullName: string
}

export interface PacientDetailDto extends PacientDto {
  rodneCislo: string
  serie: SerieListItemDto[]
}

export interface UzivatelDto {
  uzivatelID: number
  externalID?: string
  lastName: string
  firstName: string
  fullName: string
  role: UzivatelRole
  aktivni: boolean
  email?: string
}

export type UzivatelRole = 'Lekar' | 'Fyzik' | 'Admin'

export interface LokalitaDto { lokalitaID: number; externalID?: string; name: string; note?: string; aktivni: boolean }
export interface TechnikaDto { technikaID: number; externalID?: string; name: string; note?: string; planningDays?: number; aktivni: boolean; requiresVerification: boolean }
export interface UrychlovacDto { urychlovacID: number; externalID?: string; name: string; note?: string; aktivni: boolean }

export interface StatItem { label: string; count: number }
export interface StatisticsDto {
  pristroje: StatItem[]
  lokality: StatItem[]
  fyzici: StatItem[]
  lekari: StatItem[]
}

export interface PlanStatRow {
  jmeno: string
  technikyCounts: Record<string, number>
  nevyplneno: number
  celkem: number
}

export interface PlanStatisticsDto {
  techniky: string[]
  rows: PlanStatRow[]
  total?: PlanStatRow
}

export interface LuDashboardKpisDto {
  treatmentPatients: number
  newSetups: number
  pediatricPatients: number
  stereotacticPatients: number
  interruptedPatients: number
}

export interface LuDashboardDayDto {
  date: string
  patientCount: number
  firstScheduledTime?: string
  lastScheduledTime?: string
}

export interface LuDashboardMachineDto {
  machineId: string
  completedPatients: number
  remainingPatients: number
  days: LuDashboardDayDto[]
}

export interface LuDashboardDto {
  date: string
  dates: string[]
  kpis: LuDashboardKpisDto
  machines: LuDashboardMachineDto[]
}
