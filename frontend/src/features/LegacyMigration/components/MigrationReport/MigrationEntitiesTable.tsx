import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@carbon/react';
import type { LegacyEntitySummary } from '../../../../api/legacyMigration';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { localizeEntities } from '../../utils/localizeLegacyMigration';
import { getRunTotals } from '../../utils/migrationRun';

type MigrationEntitiesTableProps = {
  entities: Array<LegacyEntitySummary>;
};

export const MigrationEntitiesTable: React.FC<MigrationEntitiesTableProps> = ({
  entities,
}) => {
  const { t } = useLegacyMigrationTranslation();
  const totals = getRunTotals(entities);

  return (
    <TableContainer title={t('EntitiesTitle')}>
      <Table size="sm" aria-label={t('EntitiesTitle')}>
        <TableHead>
          <TableRow>
            <TableHeader>{t('ColumnEntity')}</TableHeader>
            <TableHeader>{t('ColumnRead')}</TableHeader>
            <TableHeader>{t('ColumnCreated')}</TableHeader>
            <TableHeader>{t('ColumnUpdated')}</TableHeader>
            <TableHeader>{t('ColumnUnchanged')}</TableHeader>
            <TableHeader>{t('ColumnSkipped')}</TableHeader>
          </TableRow>
        </TableHead>
        <TableBody>
          {entities.map((summary) => (
            <TableRow key={summary.entity}>
              <TableCell>{localizeEntities(summary.entity)}</TableCell>
              <TableCell>{summary.read}</TableCell>
              <TableCell>{summary.created}</TableCell>
              <TableCell>{summary.updated}</TableCell>
              <TableCell>{summary.unchanged}</TableCell>
              <TableCell>{summary.skipped}</TableCell>
            </TableRow>
          ))}
          <TableRow>
            <TableCell>
              <strong>{t('Total')}</strong>
            </TableCell>
            <TableCell>
              <strong>{totals.read}</strong>
            </TableCell>
            <TableCell>
              <strong>{totals.created}</strong>
            </TableCell>
            <TableCell>
              <strong>{totals.updated}</strong>
            </TableCell>
            <TableCell>
              <strong>{totals.unchanged}</strong>
            </TableCell>
            <TableCell>
              <strong>{totals.skipped}</strong>
            </TableCell>
          </TableRow>
        </TableBody>
      </Table>
    </TableContainer>
  );
};
