import { Panel } from '@ui5/webcomponents-react/Panel';
import { Text } from '@ui5/webcomponents-react/Text';
import { useMemo } from 'react';
import type { Kurz } from '../../../../api/kurz';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { DataTable } from '../../../../shared/components/DataTable/DataTable';
import type { DataTableColumn } from '../../../../shared/components/DataTable/DataTable';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { LoadingIndicator } from '../../../../shared/components/LoadingIndicator/LoadingIndicator';
import { StatusIndicator } from '../../../../shared/components/StatusIndicator/StatusIndicator';

type SerieKurzyProps = {
  serieName: string;
  kurzy: Array<Kurz> | undefined;
  hasError: boolean;
};

type KurzyTableProps = {
  title: string;
  kurzy: Array<Kurz>;
};

type YesNoStatusProps = {
  value: boolean;
};

export const SerieKurzy: React.FC<SerieKurzyProps> = ({
  serieName,
  kurzy,
  hasError,
}) => {
  const { t } = usePacientTranslation();
  const title = t('SerieKurzyTitle', { name: serieName });

  return (
    <Panel headerText={title} headerLevel="H4" accessibleRole="Region" fixed>
      {hasError && <ErrorNotification title={t('LoadingFailed')} />}
      {!hasError && !kurzy && <LoadingIndicator />}
      {!hasError && kurzy?.length === 0 && <Text>{t('NoKurzy')}</Text>}
      {!hasError && kurzy && kurzy.length > 0 && (
        <KurzyTable title={title} kurzy={kurzy} />
      )}
    </Panel>
  );
};

const KurzyTable: React.FC<KurzyTableProps> = ({ title, kurzy }) => {
  const { t } = usePacientTranslation();
  // DataTable needs the same `columns` array on every render.
  const columns = useMemo<Array<DataTableColumn<Kurz>>>(
    () => [
      {
        id: 'name',
        header: t('KurzColumnName'),
        getValue: (kurz) => kurz.name,
        minWidth: 100,
      },
      {
        id: 'technika',
        header: t('KurzColumnTechnika'),
        getValue: (kurz) => kurz.technikaName,
        renderCell: (kurz) => kurz.technikaName ?? t('NoValue'),
        minWidth: 110,
      },
      {
        id: 'urychlovac',
        header: t('KurzColumnUrychlovac'),
        getValue: (kurz) => kurz.urychlovacName,
        renderCell: (kurz) => kurz.urychlovacName ?? t('NoValue'),
        minWidth: 110,
      },
      {
        id: 'lokalita',
        header: t('KurzColumnLokalita'),
        getValue: (kurz) => kurz.lokalitaName,
        renderCell: (kurz) => kurz.lokalitaName ?? t('NoValue'),
        minWidth: 110,
      },
      {
        id: 'naplanovano',
        header: t('KurzColumnNaplanovano'),
        getValue: (kurz) => Number(kurz.naplanovano),
        renderCell: (kurz) => <YesNoStatus value={kurz.naplanovano} />,
        width: 120,
      },
      {
        id: 'overeno',
        header: t('KurzColumnOvereno'),
        getValue: (kurz) => Number(kurz.overeno),
        renderCell: (kurz) => <YesNoStatus value={kurz.overeno} />,
        width: 110,
      },
    ],
    [t]
  );

  return (
    <DataTable
      ariaLabel={title}
      columns={columns}
      rows={kurzy}
      getRowId={getKurzRowId}
      emptyText={t('NoKurzy')}
      maxVisibleRows={kurzy.length}
      isCompact
    />
  );
};

const YesNoStatus: React.FC<YesNoStatusProps> = ({ value }) => {
  const { t } = usePacientTranslation();

  return value ? (
    <StatusIndicator kind="succeeded" label={t('Yes')} />
  ) : (
    <StatusIndicator kind="neutral" label={t('No')} />
  );
};

function getKurzRowId({ kurzID: kurzId }: Kurz): string {
  return String(kurzId);
}
