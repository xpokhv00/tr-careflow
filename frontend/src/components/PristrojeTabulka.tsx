import { Button, ObjectStatus, Tag, Text } from '@ui5/webcomponents-react'
import type { PristrojVytizeniDto } from '../api/pristroje'

const th: React.CSSProperties = {
  textAlign: 'left', padding: '6px 8px', fontSize: 12, fontWeight: 600,
  color: 'var(--sapContent_LabelColor)', borderBottom: '1px solid var(--sapList_BorderColor)', whiteSpace: 'nowrap'
}
const td: React.CSSProperties = { padding: '8px', borderBottom: '1px solid var(--sapList_BorderColor)', verticalAlign: 'middle' }

const DNY = ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so']
const den = (iso: string) => {
  const d = new Date(iso + 'T00:00:00')
  return `${DNY[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}.`
}

/**
 * One small bar per working day: dark = booked in ARIA, light = expected on top of that (usual average).
 * Red = the machine is at capacity that day. The outlined days are the course when starting at the earliest date.
 */
function DenniGraf({ p, pocetFrakci }: { p: PristrojVytizeniDto; pocetFrakci: number }) {
  const max = Math.max(p.kapacita ?? 0, ...p.dny.map(d => d.pacientu), 1)
  const startIdx = p.nejblizsiStart ? p.dny.findIndex(d => d.datum === p.nejblizsiStart) : -1
  return (
    <div style={{ display: 'flex', alignItems: 'flex-end', gap: 1, height: 38 }}>
      {p.dny.map((d, i) => {
        const plne = p.kapacita !== undefined && d.pacientu >= p.kapacita
        const vKurzu = startIdx >= 0 && i >= startIdx && i < startIdx + pocetFrakci
        return (
          <div key={d.datum}
            title={`${den(d.datum)}: očekáváno ${d.pacientu}, rezervováno v ARIA ${d.rezervovano}` +
              (p.kapacita !== undefined ? `, kapacita ${p.kapacita}` : '') + (vKurzu ? ' — den kurzu' : '')}
            style={{
              width: 7, height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
              background: 'var(--sapList_AlternatingBackground, #f3f4f6)',
              outline: vKurzu ? '1px solid var(--sapPositiveColor)' : undefined,
              marginLeft: i === startIdx ? 3 : undefined
            }}>
            <div style={{ height: `${100 * Math.max(0, d.pacientu - d.rezervovano) / max}%`, background: plne ? 'var(--sapNegativeColor)' : 'var(--sapContent_ImagePlaceholderBackground, #c7d0db)', opacity: 0.6 }} />
            <div style={{ height: `${100 * Math.min(d.rezervovano, d.pacientu) / max}%`, background: plne ? 'var(--sapNegativeColor)' : 'var(--sapBrandColor)' }} />
          </div>
        )
      })}
    </div>
  )
}

interface Props {
  pristroje: PristrojVytizeniDto[]
  pocetFrakci: number
  /** When set, suitable machines get a "Použít" button. */
  onPick?: (urychlovacId: number) => void
  vybranyId?: number
  /** Statistics view: show specialisation and patient mix instead of suitability. */
  skladba?: boolean
}

export default function PristrojeTabulka({ pristroje, pocetFrakci, onPick, vybranyId, skladba }: Props) {
  return (
    <div style={{ overflowX: 'auto' }}>
      <table style={{ width: '100%', borderCollapse: 'collapse', fontSize: 13 }}>
        <thead>
          <tr>
            <th style={th}>Přístroj</th>
            <th style={th}>{skladba ? 'Specializace' : 'Vhodnost'}</th>
            <th style={th}>Nejbližší začátek</th>
            <th style={th} title="Nejmenší počet volných míst v některém dni kurzu">Volná místa (min.)</th>
            <th style={th} title="Nejvíc pacientů za den v historii">Kapacita</th>
            <th style={th}>Ø pacientů/den</th>
            <th style={th}>Po dnech (orámováno = kurz)</th>
            {skladba && <th style={th}>Skladba pacientů (posl. 20 dní)</th>}
            {onPick && <th style={th}></th>}
          </tr>
        </thead>
        <tbody>
          {pristroje.map(p => (
            <tr key={p.machineId} style={{
              opacity: p.vhodny ? 1 : 0.5,
              background: p.doporuceno ? 'var(--sapSuccessBackground, #f1fdf6)' : undefined
            }}>
              <td style={td}>
                <div style={{ fontWeight: 700 }}>{p.nazev}</div>
                {p.doporuceno && <Tag colorScheme="8" hideStateIcon>⭐ Doporučeno</Tag>}
              </td>
              <td style={{ ...td, maxWidth: 260 }}>
                {skladba
                  ? (p.schopnosti.length ? p.schopnosti.map(s => <Tag key={s} colorScheme="6" hideStateIcon style={{ marginRight: 4 }}>{s}</Tag>) : <Text>Běžná léčba</Text>)
                  : <>
                      <ObjectStatus state={p.doporuceno ? 'Positive' : p.vhodny ? 'None' : 'Negative'} showDefaultIcon={!p.vhodny || p.doporuceno}>
                        {p.vhodny ? 'Vhodný' : 'Nevhodný'}
                      </ObjectStatus>
                      <div style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)' }}>{p.duvod}</div>
                    </>}
              </td>
              <td style={{ ...td, whiteSpace: 'nowrap' }}>
                {!p.vhodny && !skladba ? '–' : p.nejblizsiStart ? (
                  <>
                    <div style={{ fontSize: 16, fontWeight: 700 }}>{den(p.nejblizsiStart)}</div>
                    {p.cekaniPracDni === 0
                      ? <ObjectStatus state="Positive">hned</ObjectStatus>
                      : <ObjectStatus state={(p.cekaniPracDni ?? 0) > 5 ? 'Negative' : 'Critical'}>čekání {p.cekaniPracDni} prac. dní</ObjectStatus>}
                  </>
                ) : <ObjectStatus state="Negative">není volno</ObjectStatus>}
              </td>
              <td style={td}>{p.volnaMistaMin ?? '–'}</td>
              <td style={td}>{p.kapacita ?? '–'}</td>
              <td style={td}>{p.historickyPrumer ?? '–'}</td>
              <td style={td}><DenniGraf p={p} pocetFrakci={pocetFrakci} /></td>
              {skladba && (
                <td style={{ ...td, fontSize: 12 }}>
                  {Object.entries(p.skladbaPacientu).map(([k, v]) => <div key={k}>{k}: <b>{v}</b></div>)}
                </td>
              )}
              {onPick && (
                <td style={td}>
                  {p.urychlovacID !== undefined && p.vhodny && (
                    <Button design={p.doporuceno ? 'Emphasized' : 'Default'} disabled={vybranyId === p.urychlovacID}
                      onClick={() => onPick(p.urychlovacID!)}>
                      {vybranyId === p.urychlovacID ? 'Vybráno' : 'Použít'}
                    </Button>
                  )}
                </td>
              )}
            </tr>
          ))}
        </tbody>
      </table>
      <div style={{ fontSize: 11, color: 'var(--sapContent_LabelColor)', marginTop: 6 }}>
        Sloupečky po pracovních dnech: tmavá část = již rezervováno v ARIA (pacienti v léčbě), světlá = očekávaný zbytek
        (obvyklý denní průměr — noví pacienti se teprve plánují), červeně = přístroj je plný. Orámované dny = kurz při
        nejbližším možném začátku.
      </div>
    </div>
  )
}
