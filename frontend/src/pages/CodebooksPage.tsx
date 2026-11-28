import { useMemo, useState, type ComponentProps } from 'react'
import '@ui5/webcomponents-icons/dist/add.js'
import '@ui5/webcomponents-icons/dist/edit.js'
import {
  AnalyticalTable, BusyIndicator, Button, CheckBox, Dialog, FlexBox, Form,
  FormGroup, FormItem, Input, Label, MessageStrip, ObjectStatus, SegmentedButton,
  SegmentedButtonItem, TextArea, Title
} from '@ui5/webcomponents-react'
import {
  useUrychlovace, useSaveUrychlovac,
  useTechniky, useSaveTechnika,
  useLokality, useSaveLokalita
} from '../api/codebooks'

const categories = [
  { key: 'urychlovace', label: 'Urychlovače', create: 'Nový urychlovač', edit: 'Upravit urychlovač' },
  { key: 'techniky', label: 'Techniky', create: 'Nová technika', edit: 'Upravit techniku' },
  { key: 'lokality', label: 'Lokality', create: 'Nová lokalita', edit: 'Upravit lokalitu' }
] as const

type Category = typeof categories[number]

interface Entry {
  id?: number
  name: string
  externalID?: string
  note?: string
  aktivni: boolean
  planningDays?: number
  requiresVerification?: boolean
}

type Draft = Omit<Entry, 'planningDays'> & { planningDays: string }
const emptyDraft: Draft = { name: '', note: '', aktivni: true, planningDays: '', requiresVerification: false }

export default function CodebooksPage() {
  const [category, setCategory] = useState<Category>(categories[0])
  const urychlovace = useUrychlovace(undefined, { includeUnnamed: true })
  const techniky = useTechniky()
  const lokality = useLokality()
  const saveUrychlovac = useSaveUrychlovac()
  const saveTechnika = useSaveTechnika()
  const saveLokalita = useSaveLokalita()
  const { isLoading, isError } = { urychlovace, techniky, lokality }[category.key]
  const { data: accelerators } = urychlovace
  const { data: techniques } = techniky
  const { data: locations } = lokality
  const entries = useMemo<Entry[]>(() => {
    switch (category.key) {
      case 'urychlovace': return accelerators?.map(item => ({ ...item, id: item.urychlovacID })) ?? []
      case 'techniky': return techniques?.map(item => ({ ...item, id: item.technikaID })) ?? []
      case 'lokality': return locations?.map(item => ({ ...item, id: item.lokalitaID })) ?? []
    }
  }, [category.key, accelerators, techniques, locations])

  const saveEntry = (entry: Entry, onSuccess: () => void, onError: () => void) => {
    const { id, name, note, aktivni } = entry
    const fields = { id, name, note, aktivni }
    const callbacks = { onSuccess, onError }
    switch (category.key) {
      case 'urychlovace': return saveUrychlovac.mutate(fields, callbacks)
      case 'lokality': return saveLokalita.mutate(fields, callbacks)
      case 'techniky': return saveTechnika.mutate({
        ...fields, planningDays: entry.planningDays, requiresVerification: entry.requiresVerification ?? false
      }, callbacks)
    }
  }

  return (
    <CodebookList {...{ category, setCategory, entries, isLoading, isError, saveEntry }} />
  )
}

type Columns = ComponentProps<typeof AnalyticalTable>['columns']

interface CodebookListProps {
  category: Category
  setCategory: (category: Category) => void
  entries: Entry[]
  isLoading: boolean
  isError: boolean
  saveEntry: (entry: Entry, onSuccess: () => void, onError: () => void) => void
}

function CodebookList({ category, setCategory, entries, isLoading, isError, saveEntry }: CodebookListProps) {
  const [draft, setDraft] = useState<Draft | null>(null)
  const [saving, setSaving] = useState(false)
  const [saveFailed, setSaveFailed] = useState(false)
  const isAccelerator = category.key === 'urychlovace'
  const isTechnique = category.key === 'techniky'

  const columns = useMemo<Columns>(() => [
    { Header: 'Název', accessor: 'name', minWidth: 150 },
    ...(isAccelerator ? [{
      Header: 'Externí ID', accessor: 'externalID', minWidth: 150
    }] satisfies Columns : []),
    {
      Header: 'Poznámka', accessor: 'note', minWidth: 160,
      Cell: ({ value }) => <span title={value ?? ''}>{value || '–'}</span>
    },
    ...(isTechnique ? [
      {
        Header: 'Dny plánování', accessor: 'planningDays', width: 130,
        Cell: ({ value }) => <span>{value ?? '–'}</span>
      },
      {
        Header: 'Ověření', accessor: 'requiresVerification', width: 110,
        Cell: ({ value }) => <span>{value ? 'Ano' : 'Ne'}</span>
      }
    ] satisfies Columns : []),
    {
      Header: 'Stav', accessor: 'aktivni', width: 110,
      Cell: ({ value }) => (
        <ObjectStatus state={value ? 'Positive' : 'None'}>{value ? 'Aktivní' : 'Neaktivní'}</ObjectStatus>
      )
    },
    {
      Header: 'Akce', id: 'actions', width: 110,
      Cell: ({ row }) => (
        <Button design="Transparent" icon="edit" onClick={() => {
          setSaveFailed(false)
          const entry = row.original as Entry
          setDraft({ ...entry, planningDays: String(entry.planningDays ?? '') })
        }}>Upravit</Button>
      )
    }
  ], [isAccelerator, isTechnique])

  const updateDraft = (fields: Partial<Draft>) => setDraft(current => current && { ...current, ...fields })
  const close = () => setDraft(null)
  const submit = () => {
    if (!draft || saving || !draft.name.trim()) return
    setSaveFailed(false)
    setSaving(true)
    saveEntry({
      ...draft,
      note: draft.note || undefined,
      planningDays: draft.planningDays ? Number(draft.planningDays) : undefined
    }, () => {
      setSaving(false)
      close()
    }, () => {
      setSaving(false)
      setSaveFailed(true)
    })
  }

  return (
    <section aria-labelledby="codebooks-title" style={{ height: '100%', overflow: 'auto' }}>
      <FlexBox alignItems="Center" justifyContent="SpaceBetween" wrap="Wrap" gap="8px 16px"
        style={{ padding: '8px 16px', borderBottom: '1px solid var(--sapList_BorderColor)' }}>
        <FlexBox alignItems="Center" wrap="Wrap" gap="8px 16px">
          <Title id="codebooks-title" level="H3">Číselníky</Title>
          <SegmentedButton accessibleName="Typ číselníku" onSelectionChange={event => {
            const selected = categories.find(item => item.key === event.detail.selectedItems[0]?.id)
            if (selected) setCategory(selected)
          }}>
            {categories.map(item => (
              <SegmentedButtonItem id={item.key} key={item.key} selected={item.key === category.key}>
                {item.label}
              </SegmentedButtonItem>
            ))}
          </SegmentedButton>
        </FlexBox>
        {!isLoading && !isError && (
          <Button design="Emphasized" icon="add" onClick={() => {
            setSaveFailed(false)
            setDraft(emptyDraft)
          }}>{category.create}</Button>
        )}
      </FlexBox>

      {isLoading && <BusyIndicator active style={{ display: 'block', margin: 24 }} />}
      {isError && <MessageStrip design="Negative" style={{ margin: 16 }}>Chyba při načítání číselníku</MessageStrip>}
      {!isLoading && !isError && (
        <AnalyticalTable
          key={category.key}
          accessibleName={category.label}
          columns={columns}
          data={entries}
          rowHeight={44}
          visibleRows={Math.max(1, Math.min(entries.length, 15))}
          noDataText="Žádné záznamy"
        />
      )}

      <Dialog open={draft !== null} headerText={draft?.id ? category.edit : category.create} onClose={close}
        onBeforeClose={event => { if (saving) event.preventDefault() }}
        footer={
          <FlexBox justifyContent="End" gap="8px" style={{ padding: '8px 16px' }}>
            <Button onClick={close} disabled={saving}>Zrušit</Button>
            <Button design="Emphasized" onClick={submit} disabled={saving || !draft?.name.trim()}>
              {saving ? 'Ukládání…' : 'Uložit'}
            </Button>
          </FlexBox>
        }>
        {saveFailed && <MessageStrip design="Negative">Uložení se nezdařilo</MessageStrip>}
        {draft && (
          <Form layout="S1 M1 L1" style={{ width: 'min(360px, 75vw)' }}>
            <FormGroup>
              <FormItem labelContent={<Label required>Název</Label>}>
                <Input value={draft.name} onInput={event => updateDraft({ name: event.target.value })} style={{ width: '100%' }} />
              </FormItem>
              <FormItem labelContent={<Label>Poznámka</Label>}>
                <TextArea value={draft.note ?? ''} onInput={event => updateDraft({ note: event.target.value })} rows={3} style={{ width: '100%' }} />
              </FormItem>
              {isTechnique && (
                <FormItem labelContent={<Label>Počet dnů pro plánování</Label>}>
                  <Input type="Number" value={draft.planningDays} onInput={event => updateDraft({ planningDays: event.target.value })} style={{ width: '100%' }} />
                </FormItem>
              )}
              <FormItem>
                <CheckBox text="Aktivní" checked={draft.aktivni} onChange={event => updateDraft({ aktivni: event.target.checked })} />
              </FormItem>
              {isTechnique && (
                <FormItem>
                  <CheckBox text="Vyžaduje ověření" checked={draft.requiresVerification} onChange={event => updateDraft({ requiresVerification: event.target.checked })} />
                </FormItem>
              )}
            </FormGroup>
          </Form>
        )}
      </Dialog>
    </section>
  )
}
