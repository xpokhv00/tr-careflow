import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { MessageStrip } from '@ui5/webcomponents-react/MessageStrip';
import { Tag } from '@ui5/webcomponents-react/Tag';
import type { LegacyMigrationRun } from '../../../../api/legacyMigration';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { SPACE } from '../../../../shared/utils/space';
import { MigrationEntitiesTable } from './MigrationEntitiesTable';
import { MigrationIssues } from './MigrationIssues';
import { MigrationStatus } from './MigrationStatus';

type MigrationReportProps = {
  run: LegacyMigrationRun;
};

export const MigrationReport: React.FC<MigrationReportProps> = ({ run }) => {
  const { t } = useLegacyMigrationTranslation();
  const isFailed = run.status === 'Failed';

  return (
    <FlexBox direction="Column" gap={SPACE.small}>
      <FlexBox
        alignItems="Center"
        wrap="Wrap"
        gap={SPACE.tiny}
        role="group"
        aria-label={t('RunStatus')}
      >
        <MigrationStatus status={run.status} />
        {run.dryRun && (
          <Tag design="Information" hideStateIcon>
            {t('DryRunTag')}
          </Tag>
        )}
      </FlexBox>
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
      {run.issues.length === 0 && !isFailed && (
        <MessageStrip design="Positive" hideCloseButton>
          {t('NoIssues')}
        </MessageStrip>
      )}
    </FlexBox>
  );
};
