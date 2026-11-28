import type { AnalyticalTableCellInstance } from '@ui5/webcomponents-react'

export function formatRodneCislo(value?: string | null) {
  return value?.replace(/^(\d{6})(\d{3,4})$/, '$1/$2') ?? ''
}

export function normalizeRodneCisloSearch(value?: string) {
  return value?.replace(/^\s*(\d{6})\s*\/\s*(\d{0,4})\s*$/, '$1$2')
}

export function RodneCisloCell({ value }: AnalyticalTableCellInstance) {
  return formatRodneCislo(value)
}
