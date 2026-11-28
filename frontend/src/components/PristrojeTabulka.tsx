import type { PristrojVytizeniDto } from '../api/pristroje'

const DNY = ['ne', 'po', 'út', 'st', 'čt', 'pá', 'so']
const den = (iso: string) => {
  const d = new Date(iso + 'T00:00:00')
  return `${DNY[d.getDay()]} ${d.getDate()}.${d.getMonth() + 1}.`
}

/**
 * One small bar per working day: dark = booked in ARIA, light = expected on top of that (usual average).
 * Red = the machine is at capacity that day. The outlined days are the course when starting at the earliest date.
 */
export function DenniGraf({ p, pocetFrakci, scale }: { p: PristrojVytizeniDto; pocetFrakci: number; scale?: number }) {
  const max = scale ?? Math.max(p.kapacita ?? 0, ...p.dny.map(d => d.pacientu), 1)
  const wide = scale !== undefined
  const startIdx = p.nejblizsiStart ? p.dny.findIndex(d => d.datum === p.nejblizsiStart) : -1
  return (
    <div
      className={wide ? 'statistics-load-plot' : undefined}
      role={wide ? 'img' : undefined}
      aria-label={wide ? `Denní vytížení přístroje ${p.nazev}` : undefined}
      style={wide ? undefined : { display: 'flex', alignItems: 'flex-end', gap: 1, height: 38 }}
    >
      {p.dny.map((d, i) => {
        const plne = p.kapacita != null && d.pacientu >= p.kapacita
        const vKurzu = startIdx >= 0 && i >= startIdx && i < startIdx + pocetFrakci
        return (
          <div key={d.datum}
            title={`${den(d.datum)}: očekáváno ${d.pacientu}, rezervováno v ARIA ${d.rezervovano}` +
              (p.kapacita != null ? `, kapacita ${p.kapacita}` : '') + (vKurzu ? ' — den kurzu' : '')}
            style={{
              width: wide ? undefined : 7, flex: wide ? '1 1 0' : undefined,
              height: '100%', display: 'flex', flexDirection: 'column', justifyContent: 'flex-end',
              background: 'var(--sapList_AlternatingBackground, #f3f4f6)',
              outline: vKurzu ? '1px solid var(--sapPositiveColor)' : undefined,
              outlineOffset: wide ? -1 : undefined,
              marginLeft: !wide && i === startIdx ? 3 : undefined
            }}>
            <div style={{
              height: `${100 * Math.max(0, d.pacientu - d.rezervovano) / max}%`,
              background: plne ? 'var(--sapNegativeColor)' : 'var(--statistics-load-estimate-color, var(--sapContent_ImagePlaceholderBackground, #c7d0db))',
              opacity: wide && !plne ? 1 : 0.6
            }} />
            <div style={{ height: `${100 * Math.min(d.rezervovano, d.pacientu) / max}%`, background: plne ? 'var(--sapNegativeColor)' : 'var(--sapBrandColor)' }} />
          </div>
        )
      })}
    </div>
  )
}
