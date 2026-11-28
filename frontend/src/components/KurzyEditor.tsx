import { useEffect, useState } from 'react'
import {
  Button, Label, Text, CheckBox, Input, Select, Option, FlexBox, BusyIndicator, Tag
} from '@ui5/webcomponents-react'
import { useLokality, useTechniky, useUrychlovace } from '../api/codebooks'
import {
  useKurzList, useCreateKurz, useUpdateKurz, useDeleteKurz, useRestoreKurz,
  type UpdateKurzRequest
} from '../api/kurz'
import type { KurzDto, LokalitaDto, TechnikaDto, UrychlovacDto } from '../api/types'

const thStyle: React.CSSProperties = {
  padding: '8px 12px', textAlign: 'left',
  borderBottom: '1px solid var(--sapList_BorderColor)', fontWeight: 600, fontSize: 13
}
const tdStyle: React.CSSProperties = { padding: '4px 8px', verticalAlign: 'middle' }

interface RowProps {
  kurz: KurzDto
  lokality: LokalitaDto[]
  techniky: TechnikaDto[]
  urychlovace: UrychlovacDto[]
  onSave: (data: UpdateKurzRequest) => void
  onDelete: (kurzId: number) => void
  saving: boolean
}

function KurzRow({ kurz, lokality, techniky, urychlovace, onSave, onDelete, saving }: RowProps) {
  const [draft, setDraft] = useState(kurz)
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
    note: d.note ?? null
  })

  const commit = (patch: Partial<KurzDto>) => {
    const next = { ...draft, ...patch }
    if (!requiresVerification(next.technikaID)) next.overeno = false
    setDraft(next)
    onSave(buildPayload(next))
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
        <Input
          value={draft.note ?? ''}
          onInput={(e: any) => setDraft({ ...draft, note: e.target.value })}
          onChange={() => commit({ note: draft.note })}
          style={{ width: '100%' }}
        />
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

export default function KurzyEditor({ serieId }: { serieId: number }) {
  const [showArchived, setShowArchived] = useState(false)

  const { data: active = [], isLoading } = useKurzList(serieId, false)
  const { data: archived = [] } = useKurzList(serieId, true)
  const { data: lokality = [] } = useLokality()
  const { data: techniky = [] } = useTechniky()
  const { data: urychlovace = [] } = useUrychlovace()

  const createMutation = useCreateKurz(serieId)
  const updateMutation = useUpdateKurz(serieId)
  const deleteMutation = useDeleteKurz(serieId)
  const restoreMutation = useRestoreKurz(serieId)

  const handleAdd = () => createMutation.mutate({
    serieId, name: 'Nový kurz', naplanovano: false, overeno: false
  })

  if (isLoading) return <BusyIndicator active style={{ display: 'block', margin: '20px auto' }} />

  return (
    <FlexBox direction="Column" gap="12px">
      <FlexBox justifyContent="SpaceBetween" alignItems="Center">
        <Label style={{ fontWeight: 600 }}>Aktivní kurzy ({active.length})</Label>
        <Button icon="add" design="Emphasized" onClick={handleAdd} disabled={createMutation.isPending}>
          Přidat kurz
        </Button>
      </FlexBox>

      {active.length === 0
        ? <Text>Žádné kurzy</Text>
        : (
          <table style={{ width: '100%', borderCollapse: 'collapse' }}>
            <thead>
              <tr style={{ background: 'var(--sapList_HeaderBackground)' }}>
                <th style={{ ...thStyle, width: '18%' }}>Název</th>
                <th style={{ ...thStyle, width: '16%' }}>Lokalita</th>
                <th style={{ ...thStyle, width: '14%' }}>Technika</th>
                <th style={{ ...thStyle, width: '14%' }}>Urychlovač</th>
                <th style={{ ...thStyle, width: '9%', textAlign: 'center' }}>Naplánováno</th>
                <th style={{ ...thStyle, width: '9%', textAlign: 'center' }}>Ověřeno</th>
                <th style={{ ...thStyle, width: '16%' }}>Poznámka</th>
                <th style={{ ...thStyle, width: '4%' }}></th>
              </tr>
            </thead>
            <tbody>
              {active.map(k => (
                <KurzRow
                  key={k.kurzID}
                  kurz={k}
                  lokality={lokality}
                  techniky={techniky}
                  urychlovace={urychlovace}
                  onSave={(data) => updateMutation.mutate(data)}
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
