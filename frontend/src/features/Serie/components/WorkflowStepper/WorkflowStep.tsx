import acceptIcon from '@ui5/webcomponents-icons/dist/accept.js';
import alertIcon from '@ui5/webcomponents-icons/dist/alert.js';
import circleTaskIcon from '@ui5/webcomponents-icons/dist/circle-task.js';
import { Button } from '@ui5/webcomponents-react/Button';
import { Icon } from '@ui5/webcomponents-react/Icon';
import { Label } from '@ui5/webcomponents-react/Label';
import { Title } from '@ui5/webcomponents-react/Title';
import classNames from 'classnames';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { formatDate, formatLocalDateTime } from '../../../../shared/utils/date';
import type { WorkflowStep as WorkflowStepData } from '../../utils/workflowSteps';
import styles from './WorkflowStepper.module.css';

const DETAIL_SEPARATOR = ' · ';

type WorkflowStepAction = {
  text: string;
  isDisabled: boolean;
  onRecord: () => void;
};

type WorkflowStepProps = {
  step: WorkflowStepData;
  title: string;
  action: WorkflowStepAction | undefined;
};

type StepMarker = {
  icon: string;
  description: string;
  className: string | undefined;
};

export const WorkflowStep: React.FC<WorkflowStepProps> = ({
  step,
  title,
  action,
}) => {
  const { t } = useSerieTranslation();
  const detail = getStepDetail(step);

  const getMarker = (): StepMarker => {
    if (step.isDone) {
      return {
        icon: acceptIcon,
        description: t('ProgressStepComplete'),
        className: styles.done,
      };
    }
    return step.isMissing
      ? {
          icon: alertIcon,
          description: t('ProgressStepInvalid'),
          className: styles.missing,
        }
      : {
          icon: circleTaskIcon,
          description: t('ProgressStepIncomplete'),
          className: undefined,
        };
  };
  const marker = getMarker();

  return (
    <li className={styles.step}>
      <span className={classNames(styles.marker, marker.className)}>
        <Icon
          name={marker.icon}
          design="Contrast"
          mode="Image"
          accessibleName={marker.description}
        />
      </span>
      <Title level="H3" size="H6">
        {title}
      </Title>
      {detail !== undefined && (
        <Label className={styles.detail} wrappingType="Normal">
          {detail}
        </Label>
      )}
      {action && (
        <Button
          design="Transparent"
          disabled={action.isDisabled}
          onClick={action.onRecord}
        >
          {action.text}
        </Button>
      )}
    </li>
  );
};

function getStepDetail({
  uzivatelFullName,
  dateTime,
  date,
}: WorkflowStepData): string | undefined {
  const when = formatLocalDateTime(dateTime) ?? formatDate(date);
  const details = [uzivatelFullName, when].filter(
    (detail) => detail !== undefined
  );
  return details.length > 0 ? details.join(DETAIL_SEPARATOR) : undefined;
}
