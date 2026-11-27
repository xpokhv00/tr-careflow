import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  DynamicPage, DynamicPageTitle, DynamicPageHeader,
  AnalyticalTable, Label, Input, Button, FlexBox,
  BusyIndicator, MessageStrip
} from '@ui5/webcomponents-react'
import api from '../api/client'
import type { PagedResult, PacientDto } from '../api/types'

const PAGE_SIZE = 20

export default function PacientListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')

  const { data, isLoading, isError } = useQuery({
    queryKey: ['pacienti', page, search],
    queryFn: () => api.get<PagedResult<PacientDto>>('/pacienti', {
      params: { page, pageSize: PAGE_SIZE, search: search || undefined }
    }).then(r => r.data)
  })

  const columns = [
    { Header: 'Příjmení', accessor: 'lastName',  minWidth: 160 },
    { Header: 'Jméno',    accessor: 'firstName', minWidth: 140 },
  ]

  return (
    <DynamicPage
      headerTitle={
        <DynamicPageTitle
          header={<Label style={{ fontSize: 20, fontWeight: 600 }}>Pacienti</Label>}
        />
      }
      headerContent={
        <DynamicPageHeader>
          <Input
            placeholder="Hledat pacienta..."
            value={search}
            onInput={(e: any) => { setSearch(e.target.value); setPage(1) }}
            style={{ width: 280 }}
          />
        </DynamicPageHeader>
      }
    >
      {isLoading && <BusyIndicator active style={{ display: 'block', margin: '40px auto' }} />}
      {isError && <MessageStrip design="Negative" style={{ margin: 16 }}>Chyba při načítání dat</MessageStrip>}
      {data && (
        <>
          <AnalyticalTable
            data={data.items}
            columns={columns}
            onRowClick={(e: any) => navigate(`/pacienti/${e.detail.row.original.pacientID}`)}
            rowHeight={44}
            visibleRows={Math.min(data.items.length, PAGE_SIZE)}
            style={{ cursor: 'pointer' }}
          />
          <FlexBox justifyContent="End" alignItems="Center" gap="8px" style={{ padding: '8px 16px' }}>
            <Label>Strana {page} z {Math.ceil(data.totalCount / PAGE_SIZE)} ({data.totalCount} záznamů)</Label>
            <Button disabled={page <= 1} onClick={() => setPage(p => p - 1)}>‹ Předchozí</Button>
            <Button disabled={page >= Math.ceil(data.totalCount / PAGE_SIZE)} onClick={() => setPage(p => p + 1)}>Další ›</Button>
          </FlexBox>
        </>
      )}
    </DynamicPage>
  )
}
