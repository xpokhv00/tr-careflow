import { useEffect, useState } from 'react'
import '@ui5/webcomponents-icons/dist/edit.js'
import '@ui5/webcomponents-icons/dist/lightbulb.js'
import { nextIdentifier } from './nextIdentifier'
import {
  Button, Label, Text, CheckBox, Input, Select, Option, FlexBox, BusyIndicator, Tag,
  Dialog, MessageStrip, TextArea
} from '@ui5/webcomponents-react'
import { useLokality, useTechniky, useUrychlovace } from '../api/codebooks'
import {
  useKurzList, useCreateKurz, useUpdateKurz, useDeleteKurz, useRestoreKurz,
  type UpdateKurzRequest
} from '../api/kurz'
import type { KurzDto, LokalitaDto, TechnikaDto, UrychlovacDto } from '../api/types'
import PristrojDoporuceniDialog from './PristrojDoporuceniDialog'

const thStyle: React.CSSProperties = {
  padding: '8px 12px', textAlign: 'left',
  borderBottom: '1px solid var(--sapList_BorderColor)', fontWeight: 600, fontSize: 13
}
const tdStyle: React.CSSProperties = { padding: '4px 8px', verticalAlign: 'middle' }

interface RowProps {
  serieId: number
  kurz: KurzDto
  lokality: LokalitaDto[]
  techniky: TechnikaDto[]
  urychlovace: UrychlovacDto[]
  onSave: (data: UpdateKurzRequest) => void
  onSaveNote: (data: UpdateKurzRequest) => Promise<KurzDto>
  updating: boolean
  onDelete: (kurzId: number) => void
  saving: boolean
}

function KurzRow({ serieId, kurz, lokality, techniky, urychlovace, onSave, onSaveNote, onDelete, saving, updating }: RowProps) {
  const [draft, setDraft] = useState(kurz)
  const [doporuceniOpen, setDoporuceniOpen] = useState(false)
  const [noteDraft, setNoteDraft] = useState<string | null>(null)
  const [noteSaving, setNoteSaving] = useState(false)
  const [noteError, setNoteError] = useState(false)
  useEffect(() => { setDraft(kurz) }, [kurz])

  const requiresVerification = (technikaId?: number | null) =>
    techniky.find(t => t.technikaID === technikaId)?.requiresVerification ?? false

  const buildPayload = (d: KurzDto): UpdateKurzRequest => ({
    kurzId: d.kurzID,
    name: d.name,
    lokalitaId: d.lokalitaID ?? null,
    technikaId: d.technikaID ?? null,
    urychlovacId: d.urychlovacID ?? null,
    naplanovano: d.naplanovano,
    overeno: d.overeno,
    note: d.note ?? null,
    pocetFrakci: d.pocetFrakci ?? null
  })

  const commit = (patch: Partial<KurzDto>) => {
    const next = { ...draft, ...patch }
    if (!requiresVerification(next.technikaID)) next.overeno = false
    setDraft(next)
    onSave(buildPayload(next))
  }

  const saveNote = async () => {
    if (noteDraft === null || noteSaving || updating) return
    setNoteSaving(true)
    setNoteError(false)
    try {
      const saved = await onSaveNote(buildPayload({ ...draft, note: noteDraft || undefined }))
      setDraft(saved)
      setNoteDraft(null)
    } catch {
      setNoteError(true)
    } finally {
      setNoteSaving(false)
    }
  }

  const verificationAllowed = requiresVerification(draft.technikaID)

  return (
    <tr style={{ borderBottom: '1px solid var(--sapList_BorderColor)' }}>
      <td style={tdStyle}>
        <Input
          value={draft.name}
          onInput={(e: any) => setDraft({ ...draft, name: e.target.value })}
          onChange={() => commit({ name: draft.name })}
          style={{ width: '100%' }}
        />
      </td>
      <td style={tdStyle}>
        <Select
          key={`lok-${draft.kurzID}-${draft.lokalitaID ?? ''}`}
          onChange={(e: any) => {
            const v = e.detail.selectedOption.value
            commit({ lokalitaID: v ? Number(v) : undefined })
          }}
          style={{ width: '100%' }}
        >
          <Option value="" selected={!draft.lokalitaID}>—</Option>
          {lokality.map(l => (
            <Option key={l.lokalitaID} value={String(l.lokalitaID)} selected={draft.lokalitaID === l.lokalitaID}>
              {l.name}
            </Option>
          ))}
        </Select>
      </td>
      <td style={tdStyle}>
        <Select
          key={`tech-${draft.kurzID}-${draft.technikaID ?? ''}`}
          onChange={(e: any) => {
            const v = e.detail.selectedOption.value
            commit({ technikaID: v ? Number(v) : undefined })
          }}
          style={{ width: '100%' }}
        >
          <Option value="" selected={!draft.technikaID}>—</Option>
          {techniky.map(t => (
            <Option key={t.technikaID} value={String(t.technikaID)} selected={draft.technikaID === t.technikaID}>
              {t.name}
            </Option>
          ))}
        </Select>
      </td>
      <td style={tdStyle}>
        <Select
          key={`ury-${draft.kurzID}-${draft.urychlovacID ?? ''}`}
          onChange={(e: any) => {
            const v = e.detail.selectedOption.value
            commit({ urychlovacID: v ? Number(v) : undefined })
          }}
          style={{ width: '100%' }}
        >
          <Option value="" selected={!draft.urychlovacID}>—</Option>
          {urychlovace.map(u => (
            <Option key={u.urychlovacID} value={String(u.urychlovacID)} selected={draft.urychlovacID === u.urychlovacID}>
              {u.name}
            </Option>
          ))}
        </Select>
        <Button design="Transparent" icon="lightbulb" style={{ marginTop: 2 }}
          tooltip="Doporučit přístroj podle vytížení a typu léčby"
          onClick={() => setDoporuceniOpen(true)}>
          Doporučit
        </Button>
        {doporuceniOpen && (
          <PristrojDoporuceniDialog
            open
            serieId={serieId}
            technikaId={draft.technikaID ?? undefined}
            pocetFrakci={draft.pocetFrakci ?? undefined}
            vybranyId={draft.urychlovacID ?? undefined}
            onClose={() => setDoporuceniOpen(false)}
            onPick={(id, frakci) => commit({ urychlovacID: id, ...(frakci !== undefined && { pocetFrakci: frakci }) })}
          />
        )}
      </td>
      <td style={tdStyle}>
        <Input
          key={`frakce-${draft.kurzID}-${draft.pocetFrakci ?? ''}`}
          type="Number"
          value={draft.pocetFrakci?.toString() ?? ''}
          placeholder="—"
          title="Počet frakcí (dní ozařování) podle předpisu lékaře"
          style={{ width: '100%' }}
          onChange={(e: any) => {
            const raw = String(e.target.value).trim()
            const n = raw === '' ? undefined : Math.round(Number(raw))
            if (n !== undefined && (!Number.isFinite(n) || n < 1 || n > 60)) return
            if (n !== draft.pocetFrakci) commit({ pocetFrakci: n })
          }}
        />
      </td>
      <td style={{ ...tdStyle, textAlign: 'center' }}>
        <CheckBox
          checked={draft.naplanovano}
          onChange={(e: any) => commit({ naplanovano: e.target.checked })}
        />
      </td>
      <td style={{ ...tdStyle, textAlign: 'center' }}>
        <CheckBox
          checked={draft.overeno}
          disabled={!verificationAllowed}
          onChange={(e: any) => commit({ overeno: e.target.checked })}
        />
      </td>
      <td style={tdStyle}>
        <FlexBox alignItems="Center" gap="4px">
          <span title={draft.note} style={{
            maxWidth: 'clamp(64px, 10vw, 180px)', overflow: 'hidden',
            textOverflow: 'ellipsis', whiteSpace: 'nowrap'
          }}>
            {draft.note || '–'}
          </span>
          <Button
            icon="edit"
            design="Transparent"
            tooltip="Upravit poznámku"
            accessibleName={`Upravit poznámku ke kurzu ${draft.name}`}
            disabled={saving}
            onClick={() => {
              setNoteError(false)
              setNoteDraft(draft.note ?? '')
            }}
          />
        </FlexBox>
        <Dialog
          open={noteDraft !== null}
          headerText="Poznámka ke kurzu"
          initialFocus={`kurz-note-${kurz.kurzID}`}
          onBeforeClose={event => { if (noteSaving) event.preventDefault() }}
          onClose={() => setNoteDraft(null)}
          footer={
            <FlexBox justifyContent="End" gap="8px" style={{ padding: '8px 16px' }}>
              <Button disabled={noteSaving} onClick={() => setNoteDraft(null)}>Zrušit</Button>
              <Button
                design="Emphasized"
                disabled={noteSaving || updating || noteDraft === (draft.note ?? '')}
                onClick={saveNote}
              >
                {noteSaving ? 'Ukládání…' : 'Uložit'}
              </Button>
            </FlexBox>
          }
        >
          <div style={{ width: 'min(640px, 78vw)', display: 'grid', gap: 8 }}>
            <Label>{draft.name}</Label>
            <TextArea
              id={`kurz-note-${kurz.kurzID}`}
              accessibleName="Poznámka"
              rows={8}
              value={noteDraft ?? ''}
              readonly={noteSaving}
              onInput={event => setNoteDraft(event.target.value)}
              style={{ width: '100%' }}
            />
            {noteError && <MessageStrip design="Negative">Poznámku se nepodařilo uložit</MessageStrip>}
          </div>
        </Dialog>
      </td>
      <td style={{ ...tdStyle, textAlign: 'center' }}>
        <Button
          icon="delete"
          design="Transparent"
          disabled={saving}
          onClick={() => onDelete(draft.kurzID)}
          tooltip="Archivovat kurz"
        />
      </td>
    </tr>
  )
}

export default function KurzyEditor({ serieId, serieName }: { serieId: number; serieName: string }) {
  const [showArchived, setShowArchived] = useState(false)
  const [newKurzName, setNewKurzName] = useState<string | null>(null)

  const { data: active = [], isLoading, isFetching: loadingActive, isError: activeError } = useKurzList(serieId, false)
  const { data: archived = [], isFetching: loadingArchived, isError: archivedError } = useKurzList(serieId, true)
  const { data: lokality = [] } = useLokality()
  const { data: techniky = [] } = useTechniky()
  const { data: urychlovace = [] } = useUrychlovace()

  const createMutation = useCreateKurz(serieId)
  const updateMutation = useUpdateKurz(serieId)
  const deleteMutation = useDeleteKurz(serieId)
  const restoreMutation = useRestoreKurz(serieId)

  const openCreate = () => {
    createMutation.reset()
    setNewKurzName(activeError || archivedError ? '' : nextIdentifier(serieName.trim() + '.', [...active, ...archived]))
  }

  const handleAdd = () => {
    const name = newKurzName?.trim()
    if (!name || createMutation.isPending) return
    createMutation.mutate(
      { serieId, name, naplanovano: false, overeno: false },
      { onSuccess: () => setNewKurzName(null) }
    )
  }

  if (isLoading) return <BusyIndicator active style={{ display: 'block', margin: '20px auto' }} />

  return (
    <FlexBox direction="Column" gap="12px">
      <Dialog
        open={newKurzName !== null}
        headerText="Nový kurz"
        initialFocus="new-kurz-name"
        onBeforeClose={event => { if (createMutation.isPending) event.preventDefault() }}
        onClose={() => setNewKurzName(null)}
        footer={
          <FlexBox justifyContent="End" gap="8px" style={{ padding: '8px 16px' }}>
            <Button disabled={createMutation.isPending} onClick={() => setNewKurzName(null)}>Zrušit</Button>
            <Button design="Emphasized" disabled={createMutation.isPending || !newKurzName?.trim()} onClick={handleAdd}>
              {createMutation.isPending ? 'Ukládání…' : 'Uložit'}
            </Button>
          </FlexBox>
        }
      >
        <FlexBox direction="Column" gap="8px" style={{ width: 'min(320px, 75vw)' }}>
          <Label for="new-kurz-name" required>Název kurzu</Label>
          <Input id="new-kurz-name" value={newKurzName ?? ''} onInput={event => setNewKurzName(event.target.value)} />
          {(activeError || archivedError) && (
            <MessageStrip design="Information">Návrh názvu se nepodařilo načíst. Název můžete zadat ručně.</MessageStrip>
          )}
          {createMutation.isError && <MessageStrip design="Negative">Kurz se nepodařilo uložit</MessageStrip>}
        </FlexBox>
      </Dialog>
      <FlexBox justifyContent="SpaceBetween" alignItems="Center">
        <Label style={{ fontWeight: 600 }}>Aktivní kurzy ({active.length})</Label>
        <Button icon="add" design="Emphasized" onClick={openCreate} disabled={createMutation.isPending || loadingActive || loadingArchived}>
          Přidat kurz
        </Button>
      </FlexBox>

      {active.length === 0
        ? <Text>Žádné kurzy</Text>
        : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--sapList_HeaderBackground)' }}>
                <th style={{ ...thStyle, width: '16%' }}>Název</th>
                <th style={{ ...thStyle, width: '14%' }}>Lokalita</th>
                <th style={{ ...thStyle, width: '13%' }}>Technika</th>
                <th style={{ ...thStyle, width: '14%' }}>Urychlovač</th>
                <th style={{ ...thStyle, width: '7%' }} title="Počet frakcí (dní ozařování) podle předpisu lékaře">Frakce</th>
                <th style={{ ...thStyle, width: '8%', textAlign: 'center' }}>Naplánováno</th>
                <th style={{ ...thStyle, width: '8%', textAlign: 'center' }}>Ověřeno</th>
                <th style={{ ...thStyle, width: '16%' }}>Poznámka</th>
                <th style={{ ...thStyle, width: '4%' }}></th>
              </tr>
            </thead>
            <tbody>
              {active.map(k => (
                <KurzRow
                  key={k.kurzID}
                  serieId={serieId}
                  kurz={k}
                  lokality={lokality}
                  techniky={techniky}
                  urychlovace={urychlovace}
                  onSave={updateMutation.mutate}
                  onSaveNote={updateMutation.mutateAsync}
                  updating={updateMutation.isPending}
                  onDelete={(id) => deleteMutation.mutate(id)}
                  saving={deleteMutation.isPending}
                />
              ))}
            </tbody>
          </table>
        )}

      {archived.length > 0 && (
        <>
          <FlexBox alignItems="Center" gap="8px" style={{ marginTop: 8 }}>
            <Button
              icon={showArchived ? 'navigation-down-arrow' : 'navigation-right-arrow'}
              design="Transparent"
              onClick={() => setShowArchived(s => !s)}
            >
              Archivované kurzy ({archived.length})
            </Button>
          </FlexBox>
          {showArchived && (
            <table style={{ width: '100%', borderCollapse: 'collapse', opacity: 0.75 }}>
              <thead>
                <tr style={{ background: 'var(--sapList_HeaderBackground)' }}>
                  <th style={thStyle}>Název</th>
                  <th style={thStyle}>Lokalita</th>
                  <th style={thStyle}>Technika</th>
                  <th style={thStyle}>Urychlovač</th>
                  <th style={{ ...thStyle, textAlign: 'center' }}>Naplánováno</th>
                  <th style={{ ...thStyle, textAlign: 'center' }}>Ověřeno</th>
                  <th style={thStyle}>Poznámka</th>
                  <th style={thStyle}></th>
                </tr>
              </thead>
              <tbody>
                {archived.map(k => (
                  <tr key={k.kurzID} style={{ borderBottom: '1px solid var(--sapList_BorderColor)' }}>
                    <td style={{ padding: '8px 12px' }}>{k.name}</td>
                    <td style={{ padding: '8px 12px' }}>{k.lokalitaName ?? '–'}</td>
                    <td style={{ padding: '8px 12px' }}>{k.technikaName ?? '–'}</td>
                    <td style={{ padding: '8px 12px' }}>{k.urychlovacName ?? '–'}</td>
                    <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                      <Tag hideStateIcon colorScheme={k.naplanovano ? '8' : '1'}>{k.naplanovano ? 'Ano' : 'Ne'}</Tag>
                    </td>
                    <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                      <Tag hideStateIcon colorScheme={k.overeno ? '8' : '1'}>{k.overeno ? 'Ano' : 'Ne'}</Tag>
                    </td>
                    <td style={{ padding: '8px 12px' }}>{k.note ?? '–'}</td>
                    <td style={{ padding: '8px 12px', textAlign: 'center' }}>
                      <Button
                        icon="refresh"
                        design="Transparent"
                        onClick={() => restoreMutation.mutate(k.kurzID)}
                        tooltip="Obnovit kurz"
                      />
                    </td>
                  </tr>
                ))}
              </tbody>
            </table>
          )}
        </>
      )}
    </FlexBox>
  )
}
