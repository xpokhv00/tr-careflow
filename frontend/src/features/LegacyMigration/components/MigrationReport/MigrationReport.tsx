import { Stack, Tag } from '@carbon/react';
import type { LegacyMigrationRun } from '../../../../api/legacyMigration';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { MigrationEntitiesTable } from './MigrationEntitiesTable';
import { MigrationIssues } from './MigrationIssues';
import { MigrationStatusTag } from './MigrationStatusTag';

type MigrationReportProps = {
  run: LegacyMigrationRun;
};

export const MigrationReport: React.FC<MigrationReportProps> = ({ run }) => {
  const { t } = useLegacyMigrationTranslation();
  const isFailed = run.status === 'Failed';

  return (
    <Stack gap={6}>
      <div role="group" aria-label={t('RunStatus')}>
        <MigrationStatusTag status={run.status} />
        {run.dryRun && <Tag type="outline">{t('DryRunTag')}</Tag>}
      </div>
      {run.errorMessage && (
        <ErrorNotification
          title={t('RunFailed')}
          messages={[run.errorMessage]}
        />
      )}
      {run.entities.length > 0 && (
        <MigrationEntitiesTable entities={run.entities} />
      )}
      {run.issues.length > 0 && <MigrationIssues issues={run.issues} />}
      {run.issues.length === 0 && !isFailed && <p>{t('NoIssues')}</p>}
    </Stack>
  );
};
