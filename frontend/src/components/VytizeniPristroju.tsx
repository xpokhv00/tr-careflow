import { useState } from 'react'
import { BusyIndicator, Button, Card, CardHeader, DatePicker, FlexBox, Label, MessageStrip, StepInput, Text } from '@ui5/webcomponents-react'
import { usePristrojeDoporuceni } from '../api/pristroje'
import PristrojeTabulka from './PristrojeTabulka'

const fmt = (iso?: string) => {
  if (!iso) return '–'
  const [y, m, d] = iso.split('-')
  return `${Number(d)}.${Number(m)}.${y}`
}

/** Statistics: load of LU1–LU5 from the ARIA schedule — on which machine can a new patient start soonest. */
export default function VytizeniPristroju() {
  const [od, setOd] = useState<string>('')                  // empty = today
  const [frakci, setFrakci] = useState<number | undefined>() // undefined = typical from data
  const { data, isLoading, isFetching, isError } = usePristrojeDoporuceni({ od: od || undefined, frakci })

  return (
    <FlexBox direction="Column" gap="12px" style={{ padding: 16 }}>
      <FlexBox gap="20px" alignItems="End" wrap="Wrap">
        <FlexBox direction="Column" gap="4px">
          <Label>Začátek nejdříve od (prázdné = dnes):</Label>
          <DatePicker formatPattern="yyyy-MM-dd" value={od} style={{ width: 170 }}
            onChange={(e: any) => setOd(e.detail.valid ? e.detail.value : '')} />
        </FlexBox>
        <FlexBox direction="Column" gap="4px">
          <Label>Počet frakcí kurzu:</Label>
          <StepInput min={1} max={60} value={frakci ?? data?.pocetFrakci ?? 18} style={{ width: 150 }}
            onChange={(e: any) => setFrakci(Number(e.target.value))} />
        </FlexBox>
        {frakci !== undefined && <Button design="Transparent" onClick={() => setFrakci(undefined)}>Podle dat</Button>}
        {isFetching && <BusyIndicator active size="S" />}
      </FlexBox>

      {isLoading && <BusyIndicator active />}
      {isError && <MessageStrip design="Negative" hideCloseButton>Vytížení se nepodařilo načíst</MessageStrip>}
      {data?.upozorneni && <MessageStrip design="Critical" hideCloseButton>{data.upozorneni}</MessageStrip>}
      {data && (
        <Card header={<CardHeader titleText="Vytížení ozařovacích přístrojů — kde může nový pacient začít nejdřív"
          subtitleText={`Od ${fmt(data.od)} · kurz ${data.pocetFrakci} frakcí (${data.pocetFrakciZdroj}) · data ARIA do ${fmt(data.dataDo)}`} />}>
          <div style={{ padding: 12 }}>
            <Text style={{ display: 'block', marginBottom: 8 }}>
              Pacient chodí na ozařování každý pracovní den na stejný přístroj. U každého přístroje je nejbližší den, od kterého
              má volné místo po celý kurz. Konkrétní doporučení pro pacienta (stereotaxe, děti, TBI) je v detailu série u kurzu —
              tlačítko „Doporučit“.
            </Text>
            <PristrojeTabulka pristroje={data.pristroje} pocetFrakci={data.pocetFrakci} skladba />
          </div>
        </Card>
      )}
    </FlexBox>
  )
}
