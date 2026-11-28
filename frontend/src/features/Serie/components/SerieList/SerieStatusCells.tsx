import { Tag } from '@ui5/webcomponents-react/Tag';
import type { SerieListItem, Workflow } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { StatusIndicator } from '../../../../shared/components/StatusIndicator/StatusIndicator';
import { formatDate } from '../../../../shared/utils/date';
import { getOvsUrgency } from '../../utils/getOvsUrgency';

const WORKFLOW_COLOR_SCHEME = {
  finished: '8',
  blocked: '2',
  open: '1',
} as const;

type SerieCellProps = {
  serie: SerieListItem;
};

type OvsStatusProps = SerieCellProps & {
  today: Date;
};

type WorkflowTagProps = {
  workflow: Workflow;
};

export const OvsStatus: React.FC<OvsStatusProps> = ({ serie, today }) => {
  const { t } = useSerieTranslation();
  const date = formatDate(serie.ovs);
  const urgency = getOvsUrgency(serie, today);

  if (!date) {
    return t('NoValue');
  }
  if (urgency === 'overdue') {
    return <StatusIndicator kind="failed" label={t('OvsOverdue', { date })} />;
  }
  return urgency === 'urgent' ? (
    <StatusIndicator kind="caution-major" label={date} />
  ) : (
    date
  );
};

export const ZakresleniStatus: React.FC<SerieCellProps> = ({ serie }) => {
  const { t } = useSerieTranslation();
  const date = formatDate(serie.zakresleniDatum);

  if (date) {
    return date;
  }
  return serie.workflow.zakresleniChybi ? (
    <StatusIndicator kind="failed" label={t('ZakresleniMissing')} hideIcon />
  ) : (
    t('NoValue')
  );
};

export const PlanovaniStatus: React.FC<SerieCellProps> = ({ serie }) => {
  const { t } = useSerieTranslation();
  const { planovatChybi, step5Planovani } = serie.workflow;

  if (planovatChybi) {
    return (
      <StatusIndicator kind="informative" label={t('KPlanovani')} hideIcon />
    );
  }
  return step5Planovani.done ? (
    <StatusIndicator
      kind="succeeded"
      label={step5Planovani.uzivatel?.fullName ?? t('Naplanovano')}
      hideIcon
    />
  ) : (
    t('NoValue')
  );
};

export const WorkflowTag: React.FC<WorkflowTagProps> = ({ workflow }) => {
  const { t } = useSerieTranslation();
  const { completedSteps, totalSteps } = workflow;

  return (
    <Tag colorScheme={getWorkflowColorScheme(workflow)} hideStateIcon>
      {t('WorkflowStepsRatio', {
        completed: completedSteps,
        total: totalSteps,
      })}
    </Tag>
  );
};

function getWorkflowColorScheme({
  completedSteps,
  totalSteps,
  zakresleniChybi,
  planovatChybi,
}: Workflow): string {
  if (completedSteps === totalSteps) {
    return WORKFLOW_COLOR_SCHEME.finished;
  }
  return zakresleniChybi || planovatChybi
    ? WORKFLOW_COLOR_SCHEME.blocked
    : WORKFLOW_COLOR_SCHEME.open;
}
