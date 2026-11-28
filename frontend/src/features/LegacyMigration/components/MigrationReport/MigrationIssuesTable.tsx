import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@carbon/react';
import type { LegacyMigrationIssue } from '../../../../api/legacyMigration';
import { useLegacyMigrationTranslation } from '../../../../i18n/hooks';
import {
  localizeIssueCode,
  localizeIssueEntity,
} from '../../utils/localizeLegacyMigration';
import { IssueSeverityTag } from './IssueSeverityTag';
import styles from './MigrationReport.module.scss';

type MigrationIssuesTableProps = {
  issues: Array<LegacyMigrationIssue>;
  totalCount: number;
};

export const MigrationIssuesTable: React.FC<MigrationIssuesTableProps> = ({
  issues,
  totalCount,
}) => {
  const { t } = useLegacyMigrationTranslation();

  return (
    <TableContainer
      title={t('IssuesTitle')}
      description={t('IssuesWithCount', { count: totalCount })}
    >
      <Table size="md" aria-label={t('IssuesTitle')}>
        <TableHead>
          <TableRow>
            <TableHeader>{t('ColumnSeverity')}</TableHeader>
            <TableHeader>{t('ColumnIssueEntity')}</TableHeader>
            <TableHeader>{t('ColumnLegacyId')}</TableHeader>
            <TableHeader>{t('ColumnIssue')}</TableHeader>
            <TableHeader>{t('ColumnMessage')}</TableHeader>
          </TableRow>
        </TableHead>
        <TableBody>
          {issues.map((issue, index) => (
            <TableRow key={`${index}-${issue.code}-${issue.legacyId}`}>
              <TableCell>
                <IssueSeverityTag severity={issue.severity} />
              </TableCell>
              <TableCell>{localizeIssueEntity(issue.entity)}</TableCell>
              <TableCell>{issue.legacyId ?? t('NoValue')}</TableCell>
              <TableCell className={styles.issueCode}>
                {localizeIssueCode(issue.code)}
              </TableCell>
              <TableCell className={styles.issueMessage}>
                {issue.message}
              </TableCell>
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </TableContainer>
  );
};
