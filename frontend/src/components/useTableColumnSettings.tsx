import { useState, type ComponentProps } from 'react'
import { Button, CheckBox, Dialog, FlexBox, type AnalyticalTable } from '@ui5/webcomponents-react'
import '@ui5/webcomponents-icons/dist/action-settings.js'

type TableColumns = ComponentProps<typeof AnalyticalTable>['columns']

function loadHiddenColumns(key: string): Set<string> {
  try {
    const stored: unknown = JSON.parse(localStorage.getItem(key) ?? '[]')
    if (Array.isArray(stored)) {
      return new Set(stored.filter((id): id is string => typeof id === 'string'))
    }
  } catch {
    // Use the default layout when browser storage is unavailable.
  }
  return new Set()
}

export function useTableColumnSettings(table: string, columns: TableColumns) {
  const key = `rt-careflow:hidden-columns:${table}`
  const [hidden, setHidden] = useState(() => loadHiddenColumns(key))
  const [draft, setDraft] = useState<Set<string>>(() => new Set())
  const [open, setOpen] = useState(false)

  const visible = columns.filter(column => !column.id || !hidden.has(column.id))
  const options = columns.flatMap(column =>
    column.id && typeof column.Header === 'string' ? [{ id: column.id, label: column.Header }] : []
  )
  const checkedCount = options.filter(option => !draft.has(option.id)).length

  const showSettings = () => {
    setDraft(new Set(visible.length ? hidden : []))
    setOpen(true)
  }

  const save = () => {
    setHidden(draft)
    try {
      localStorage.setItem(key, JSON.stringify([...draft]))
    } catch {
      // The selected layout still applies for the current visit.
    }
    setOpen(false)
  }

  const settings = (
    <>
      <Button icon="action-settings" onClick={showSettings}>Nastavení sloupců</Button>
      <Dialog
        open={open}
        headerText="Nastavení sloupců"
        onClose={() => setOpen(false)}
        style={{ width: 'min(24rem, 94vw)' }}
        footer={(
          <FlexBox justifyContent="SpaceBetween" alignItems="Center" gap="8px" wrap="Wrap" style={{ padding: '8px 16px' }}>
            <Button design="Transparent" disabled={draft.size === 0} onClick={() => setDraft(new Set())}>
              Zobrazit vše
            </Button>
            <FlexBox gap="8px">
              <Button onClick={() => setOpen(false)}>Zrušit</Button>
              <Button design="Emphasized" onClick={save}>Použít</Button>
            </FlexBox>
          </FlexBox>
        )}
      >
        <FlexBox direction="Column" style={{ padding: '8px 16px' }}>
          {options.map(({ id, label }) => {
            const checked = !draft.has(id)
            return (
              <CheckBox
                key={id}
                text={label}
                checked={checked}
                disabled={checked && checkedCount === 1}
                onChange={({ target }) => setDraft(previous => {
                  const next = new Set(previous)
                  if (target.checked) next.delete(id)
                  else next.add(id)
                  return next
                })}
              />
            )
          })}
        </FlexBox>
      </Dialog>
    </>
  )

  return { columns: visible.length ? visible : columns, settings }
}
