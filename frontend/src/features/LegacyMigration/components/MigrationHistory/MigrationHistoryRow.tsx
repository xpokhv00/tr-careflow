import { Button, TableCell, TableRow } from '@carbon/react';
import type { LegacyMigrationRun } from '../../../../api/legacyMigration';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { formatServerDateTime } from '../../../../shared/utils/date';
import {
  localizeMigrationSource,
  localizeSourceFormat,
} from '../../utils/localizeLegacyMigration';
import { getRunTotals } from '../../utils/migrationRun';
import { MigrationStatusTag } from '../MigrationReport/MigrationStatusTag';
import styles from './MigrationHistory.module.scss';

const FILE_SEPARATOR = ', ';

type MigrationHistoryRowProps = {
  run: LegacyMigrationRun;
  onOpen: (run: LegacyMigrationRun) => void;
};

export const MigrationHistoryRow: React.FC<MigrationHistoryRowProps> = ({
  run,
  onOpen,
}) => {
  const { t } = useLegacyMigrationTranslation();
  const startedAt = formatServerDateTime(run.startedAt) ?? t('NoValue');
  const totals = getRunTotals(run.entities);

  return (
    <TableRow>
      <TableCell className={styles.nowrap}>{startedAt}</TableCell>
      <TableCell>{run.startedBy}</TableCell>
      <TableCell className={styles.nowrap}>
        {localizeMigrationSource(run.source)}
      </TableCell>
      <TableCell className={styles.nowrap}>
        {localizeSourceFormat(run.sourceFormat)}
      </TableCell>
      <TableCell className={styles.files}>
        {run.sourceFiles.join(FILE_SEPARATOR)}
      </TableCell>
      <TableCell>
        <MigrationStatusTag status={run.status} />
      </TableCell>
      <TableCell>{totals.created}</TableCell>
      <TableCell>{totals.updated}</TableCell>
      <TableCell>{totals.unchanged}</TableCell>
      <TableCell>{totals.skipped}</TableCell>
      <TableCell>{run.issues.length}</TableCell>
      <TableCell>
        <Button
          kind="ghost"
          size="sm"
          aria-label={t('ShowReportOf', { date: startedAt })}
          onClick={() => onOpen(run)}
        >
          {t('ShowReport')}
        </Button>
      </TableCell>
    </TableRow>
  );
};
