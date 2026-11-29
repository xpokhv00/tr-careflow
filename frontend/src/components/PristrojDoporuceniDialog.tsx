import { useState } from 'react'
import { BusyIndicator, Button, DatePicker, Dialog, FlexBox, Label, MessageStrip, StepInput, Tag, Text } from '@ui5/webcomponents-react'
import { usePristrojeDoporuceni } from '../api/pristroje'
import PristrojeTabulka from './PristrojeTabulka'

const fmt = (iso?: string) => {
  if (!iso) return '–'
  const [y, m, d] = iso.split('-')
  return `${Number(d)}.${Number(m)}.${y}`
}

interface Props {
  open: boolean
  serieId: number
  technikaId?: number
  /** Fractions prescribed on the course (doctor); empty = estimate from data. */
  pocetFrakci?: number
  vybranyId?: number
  onClose: () => void
  /** Machine chosen; frakci is set when the doctor changed the number of fractions in the dialog. */
  onPick: (urychlovacId: number, frakci?: number) => void
}

/**
 * Which linac to assign the course to: for each suitable machine (technique, child patient) the earliest date from
 * which it has a free place on every day of the whole course. The machine where the patient can start soonest wins.
 */
export default function PristrojDoporuceniDialog({ open, serieId, technikaId, pocetFrakci, vybranyId, onClose, onPick }: Props) {
  const [od, setOd] = useState<string>('')                 // empty = serie start / today
  // Start from the course's prescribed fractions; undefined = typical from data.
  const [frakci, setFrakci] = useState<number | undefined>(pocetFrakci)
  const zmeneno = frakci !== undefined && frakci !== pocetFrakci
  const { data, isLoading, isFetching, isError } = usePristrojeDoporuceni(
    { serieId, technikaId, od: od || undefined, frakci }, open)

  return (
    <Dialog open={open} onClose={onClose} headerText="Doporučení přístroje" style={{ width: 'min(1150px, 96vw)' }}
      footer={<FlexBox justifyContent="End" style={{ width: '100%', padding: '8px 16px' }}><Button onClick={onClose}>Zavřít</Button></FlexBox>}>
      <FlexBox direction="Column" gap="10px" style={{ padding: 12 }}>
        <Text>
          Pacient chodí na ozařování <b>každý pracovní den na stejný přístroj</b> po celou dobu kurzu. Pro každý vhodný
          přístroj hledáme <b>nejbližší den, od kterého je volné místo ve všech dnech kurzu</b> — kde může začít nejdřív,
          ten doporučíme.
        </Text>

        <FlexBox gap="20px" alignItems="End" wrap="Wrap">
          <FlexBox direction="Column" gap="4px">
            <Label>Začátek nejdříve od:</Label>
            <DatePicker formatPattern="yyyy-MM-dd" value={od || data?.od || ''} style={{ width: 170 }}
              onChange={(e: any) => setOd(e.detail.valid ? e.detail.value : '')} />
          </FlexBox>
          <FlexBox direction="Column" gap="4px">
            <Label>Počet frakcí (dní ozařování):</Label>
            <StepInput min={1} max={60} value={frakci ?? data?.pocetFrakci ?? 18} style={{ width: 150 }}
              onChange={(e: any) => setFrakci(Number(e.target.value))} />
          </FlexBox>
          {frakci !== undefined && pocetFrakci === undefined && <Button design="Transparent" onClick={() => setFrakci(undefined)}>Podle dat</Button>}
          {isFetching && <BusyIndicator active size="S" />}
        </FlexBox>
        {data && (
          <Text style={{ fontSize: 12, color: frakci === undefined ? 'var(--sapCriticalTextColor)' : 'var(--sapContent_LabelColor)' }}>
            Počet frakcí: {data.pocetFrakciZdroj}.
            {frakci === undefined && ' Zadejte skutečný počet z předpisu — termíny pak budou přesné.'}
            {zmeneno && ' Po „Použít“ se počet frakcí uloží i do kurzu.'}
          </Text>
        )}

        {isLoading && <BusyIndicator active />}
        {isError && <MessageStrip design="Negative" hideCloseButton>Doporučení se nepodařilo načíst</MessageStrip>}
        {data && (
          <>
            {data.pozadavky.length > 0 && (
              <FlexBox gap="6px" alignItems="Center">
                <Text>Požadavky pacienta:</Text>
                {data.pozadavky.map(p => <Tag key={p} colorScheme="6" hideStateIcon>{p}</Tag>)}
              </FlexBox>
            )}
            {data.upozorneni && <MessageStrip design="Critical" hideCloseButton>{data.upozorneni}</MessageStrip>}
            <PristrojeTabulka pristroje={data.pristroje} pocetFrakci={data.pocetFrakci} vybranyId={vybranyId}
              onPick={id => { onPick(id, zmeneno ? frakci : undefined); onClose() }} />
            <Text style={{ fontSize: 12, color: 'var(--sapContent_LabelColor)' }}>
              Doporučení je pomůcka — rozhoduje lékař/fyzik. Kapacita = nejvíc pacientů za den v historii ARIA (skutečná
              kapacita přístroje není známa); specializace přístrojů (stereotaxe, děti, TBI) i typické délky kurzů se
              zjišťují z dat ARIA (do {fmt(data.dataDo)}).
            </Text>
          </>
        )}
      </FlexBox>
    </Dialog>
  )
}
