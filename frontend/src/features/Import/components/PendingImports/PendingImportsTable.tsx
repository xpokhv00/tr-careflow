import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { MessageStrip } from '@ui5/webcomponents-react/MessageStrip';
import { useMemo, useState } from 'react';
import type { ImportZaznam } from '../../../../api/import';
import { useImportTranslation } from '../../../../i18n/hooks';
import { DataTable } from '../../../../shared/components/DataTable/DataTable';
import type { DataTableColumn } from '../../../../shared/components/DataTable/DataTable';
import {
  formatDate,
  formatServerDateTime,
} from '../../../../shared/utils/date';
import { SPACE } from '../../../../shared/utils/space';
import type { ImportActionKind } from '../../hooks/useImportAction';
import { formatPacientName } from '../../utils/formatPacientName';
import { getImportZaznamId } from '../../utils/getImportZaznamId';
import { localizeImportPreview } from '../../utils/localizeImport';
import { ImportPreviewTag } from './ImportPreviewTag';
import { PendingImportsActions } from './PendingImportsActions';

type PendingImportsTableProps = {
  zaznamy: Array<ImportZaznam>;
  pendingAction: ImportActionKind | undefined;
  onConfirm: (zaznamy: Array<ImportZaznam>) => void;
  onReject: (zaznamy: Array<ImportZaznam>) => void;
  onRefresh: () => void;
};

export const PendingImportsTable: React.FC<PendingImportsTableProps> = ({
  zaznamy,
  pendingAction,
  onConfirm,
  onReject,
  onRefresh,
}) => {
  const { t } = useImportTranslation();
  const [selectedIds, setSelectedIds] = useState<Array<string>>([]);
  const selected = zaznamy.filter((zaznam) =>
    selectedIds.includes(getImportZaznamId(zaznam))
  );
  // DataTable needs the same `columns` array on every render.
  const columns = useMemo<Array<DataTableColumn<ImportZaznam>>>(
    () => [
      {
        id: 'rodneCislo',
        header: t('ColumnRodneCislo'),
        getValue: (zaznam) => zaznam.rodneCislo,
        width: 120,
      },
      {
        id: 'pacient',
        header: t('ColumnPacient'),
        getValue: formatPacientName,
        minWidth: 170,
      },
      {
        id: 'kurz',
        header: t('ColumnKurz'),
        getValue: (zaznam) => zaznam.courseId,
        width: 80,
      },
      {
        id: 'ctSim',
        header: t('ColumnCtSim'),
        getValue: (zaznam) => zaznam.ctSimDatum,
        renderCell: (zaznam) => formatDate(zaznam.ctSimDatum) ?? t('NoValue'),
        width: 110,
      },
      {
        id: 'preview',
        header: t('ColumnPreview'),
        getValue: localizeImportPreview,
        renderCell: (zaznam) => <ImportPreviewTag zaznam={zaznam} />,
        minWidth: 280,
      },
      {
        id: 'zdroj',
        header: t('ColumnZdroj'),
        getValue: (zaznam) => zaznam.zdroj,
        width: 80,
      },
      {
        id: 'davka',
        header: t('ColumnDavka'),
        getValue: (zaznam) => zaznam.davkaID,
        minWidth: 180,
      },
      {
        id: 'prijato',
        header: t('ColumnPrijato'),
        getValue: (zaznam) => zaznam.prijatoDatumCas,
        renderCell: (zaznam) =>
          formatServerDateTime(zaznam.prijatoDatumCas) ?? t('NoValue'),
        width: 140,
      },
    ],
    [t]
  );

  return (
    <FlexBox direction="Column" gap={SPACE.tiny}>
      <PendingImportsActions
        selectedCount={selected.length}
        pendingAction={pendingAction}
        onConfirm={() => onConfirm(selected)}
        onReject={() => onReject(selected)}
        onRefresh={onRefresh}
      />
      {zaznamy.length === 0 ? (
        <MessageStrip design="Positive" hideCloseButton>
          {t('NoPendingRecords')}
        </MessageStrip>
      ) : (
        <DataTable
          ariaLabel={t('PendingTitle')}
          columns={columns}
          rows={zaznamy}
          getRowId={getImportZaznamId}
          emptyText={t('NoPendingRecords')}
          selectedRowIds={selectedIds}
          onSelectionChange={setSelectedIds}
        />
      )}
    </FlexBox>
  );
};
