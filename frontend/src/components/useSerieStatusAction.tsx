import { useState, type ComponentProps } from 'react'
import { AnalyticalTable, Button, Dialog, FlexBox, MessageStrip } from '@ui5/webcomponents-react'
import { useArchiveSerie, useRestoreSerie } from '../api/serie'
import type { SerieListItemDto } from '../api/types'

export function useSerieStatusAction(onStatusChanged: (serie: SerieListItemDto) => void) {
  const [statusTarget, setStatusTarget] = useState<SerieListItemDto | null>(null)
  const archive = useArchiveSerie()
  const restore = useRestoreSerie()
  const statusMutation = statusTarget?.archivovano ? restore : archive
  const statusAction = statusTarget?.archivovano ? 'Obnovit' : 'Archivovat'
  const confirmStatusChange = () => {
    if (!statusTarget || statusMutation.isPending) return
    const target = statusTarget
    statusMutation.mutate(target.serieID, {
      onSuccess: () => {
        onStatusChanged(target)
        setStatusTarget(null)
      }
    })
  }

  const statusColumn: ComponentProps<typeof AnalyticalTable>['columns'][number] = {
    Header: 'Stav', accessor: 'archivovano', id: 'archivovano', width: 110,
    Cell: ({ row }) => {
      const serie = row.original as SerieListItemDto
      const status = serie.archivovano ? 'Archiv' : 'Aktivní'
      const action = serie.archivovano ? 'Obnovit sérii' : 'Archivovat sérii'

      return (
        <Button
          design="Transparent"
          tooltip={action}
          accessibleName={`${status}. ${action} ${serie.name}, ${serie.pacientFullName}`}
          onKeyDown={event => {
            if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
          }}
          onKeyUp={event => {
            if (event.key === 'Enter' || event.key === ' ') event.stopPropagation()
          }}
          onClick={event => {
            event.stopPropagation()
            const mutation = serie.archivovano ? restore : archive
            mutation.reset()
            setStatusTarget(serie)
          }}
        >
          {status}
        </Button>
      )
    }
  }

  const statusDialog = (
    <Dialog
      open={statusTarget !== null}
      headerText={`${statusAction} sérii`}
      onBeforeClose={event => { if (statusMutation.isPending) event.preventDefault() }}
      onClose={() => setStatusTarget(null)}
      footer={
        <FlexBox justifyContent="End" gap="8px" style={{ padding: '8px 16px' }}>
          <Button disabled={statusMutation.isPending} onClick={() => setStatusTarget(null)}>Zrušit</Button>
          <Button design="Emphasized" disabled={statusMutation.isPending} onClick={confirmStatusChange}>
            {statusMutation.isPending ? 'Ukládání…' : statusAction}
          </Button>
        </FlexBox>
      }
    >
      {statusTarget && (
        <div style={{ padding: 16 }}>
          <p>{statusAction} sérii <strong>{statusTarget.name}</strong> ({statusTarget.pacientFullName})?</p>
          {statusMutation.isError && <MessageStrip design="Negative">Změna stavu se nezdařila</MessageStrip>}
        </div>
      )}
    </Dialog>
  )

  return { statusColumn, statusDialog }
}
