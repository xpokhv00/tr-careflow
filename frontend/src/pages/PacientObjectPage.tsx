import { useParams, useNavigate } from 'react-router-dom'
import { useQuery } from '@tanstack/react-query'
import {
  ObjectPage, ObjectPageSection, DynamicPageTitle,
  Label, Text, BusyIndicator, MessageStrip,
  Badge, Breadcrumbs, BreadcrumbsItem,
  AnalyticalTable
} from '@ui5/webcomponents-react'
import api from '../api/client'
import type { PacientDetailDto } from '../api/types'

export default function PacientObjectPage() {
  const { id } = useParams<{ id: string }>()
  const navigate = useNavigate()

  const { data: pacient, isLoading, isError } = useQuery({
    queryKey: ['pacienti', id],
    queryFn: () => api.get<PacientDetailDto>(`/pacienti/${id}`).then(r => r.data),
    enabled: !!id
  })

  if (isLoading) return <BusyIndicator active style={{ display: 'block', margin: '40px auto' }} />
  if (isError || !pacient) return <MessageStrip design="Negative" style={{ margin: 16 }}>Pacient nenalezen</MessageStrip>

  const serieColumns = [
    { Header: 'Série',      accessor: 'name',          minWidth: 200 },
    { Header: 'CT Sim',     accessor: 'ctSimDatum',    width: 110 },
    { Header: 'Zahájení',   accessor: 'zahajeniDatum', width: 110 },
    {
      Header: 'Workflow',
      accessor: 'workflow',
      width: 140,
      Cell: ({ value }: any) => (
        <Badge colorScheme={value.completedSteps === value.totalSteps ? '8' : '1'}>
          {value.completedSteps}/{value.totalSteps}
        </Badge>
      )
    }
  ]

  return (
    <ObjectPage
      headerTitle={
        <DynamicPageTitle
          breadcrumbs={
            <Breadcrumbs>
              <BreadcrumbsItem onClick={() => navigate('/pacienti')}>Pacienti</BreadcrumbsItem>
              <BreadcrumbsItem>{pacient.fullName}</BreadcrumbsItem>
            </Breadcrumbs>
          }
          header={<Label style={{ fontSize: 20, fontWeight: 600 }}>{pacient.fullName}</Label>}
          subHeader={<Label>RČ: {pacient.rodneCislo}</Label>}
        />
      }
    >
      <ObjectPageSection title="Série" id="serie">
        {pacient.serie.length === 0
          ? <Text>Žádné série</Text>
          : (
            <AnalyticalTable
              data={pacient.serie}
              columns={serieColumns}
              onRowClick={(e: any) => navigate(`/serie/${e.detail.row.original.serieID}`)}
              rowHeight={44}
              visibleRows={pacient.serie.length}
              style={{ cursor: 'pointer' }}
            />
          )}
      </ObjectPageSection>
    </ObjectPage>
  )
}
