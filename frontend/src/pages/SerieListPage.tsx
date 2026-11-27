import { useState } from 'react'
import { useNavigate } from 'react-router-dom'
import {
  DynamicPage, DynamicPageTitle, DynamicPageHeader,
  AnalyticalTable, Label, Input, Button, FlexBox,
  Badge, BusyIndicator, MessageStrip, Select, Option
} from '@ui5/webcomponents-react'
import { useSerieList } from '../api/serie'

const PAGE_SIZE = 20

export default function SerieListPage() {
  const navigate = useNavigate()
  const [page, setPage] = useState(1)
  const [search, setSearch] = useState('')
  const [archivovano, setArchivovano] = useState<boolean | undefined>(false)

  const { data, isLoading, isError } = useSerieList({ page, pageSize: PAGE_SIZE, search: search || undefined, archivovano })

  const columns = [
    { Header: 'Pacient',    accessor: 'pacientFullName', minWidth: 180 },
    { Header: 'Série',      accessor: 'name',            minWidth: 200 },
    { Header: 'CT Sim',     accessor: 'ctSimDatum',      width: 110 },
    { Header: 'Zahájení',   accessor: 'zahajeniDatum',   width: 110 },
    { Header: 'OVS',        accessor: 'ovs',             width: 110 },
    { Header: 'Zakreslení', accessor: 'zakresleniDatum', width: 110 },
    {
      Header: 'Workflow',
      accessor: 'workflow',
      width: 140,
      Cell: ({ value }: any) => (
        <Badge colorScheme={
          value.completedSteps === value.totalSteps ? '8' :
          value.zakresleniChybi || value.planovatChybi ? '2' : '1'
        }>
          {value.completedSteps}/{value.totalSteps}
        </Badge>
      )
    },
    {
      Header: 'Stav',
      accessor: 'archivovano',
      width: 100,
      Cell: ({ value }: any) => value ? <Badge colorScheme="1">Archiv</Badge> : <Badge colorScheme="8">Aktivní</Badge>
    }
  ]

  return (
    <DynamicPage
      headerTitle={
        <DynamicPageTitle
          header={<Label style={{ fontSize: 20, fontWeight: 600 }}>Serie</Label>}
          actionsBar={
            <FlexBox gap="8px">
              <Button icon="download" onClick={() => window.open('/api/v1/export/serie/xlsx')}>Export XLSX</Button>
              <Button icon="download" onClick={() => window.open('/api/v1/export/serie/csv')}>Export CSV</Button>
            </FlexBox>
          }
        />
      }
      headerContent={
        <DynamicPageHeader>
          <FlexBox wrap="Wrap" gap="8px" alignItems="Center">
            <Input
              placeholder="Hledat pacienta, sérii..."
              value={search}
              onInput={(e: any) => { setSearch(e.target.value); setPage(1) }}
              style={{ width: 280 }}
            />
            <Select onChange={(e: any) => {
              const v = e.detail.selectedOption.value
              setArchivovano(v === '' ? undefined : v === 'true')
              setPage(1)
            }}>
              <Option value="false" selected>Aktivní</Option>
              <Option value="">Vše</Option>
              <Option value="true">Archivované</Option>
            </Select>
          </FlexBox>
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
            onRowClick={(e: any) => navigate(`/serie/${e.detail.row.original.serieID}`)}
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
