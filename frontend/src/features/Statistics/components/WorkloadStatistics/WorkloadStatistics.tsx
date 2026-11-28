import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import type { Statistics } from '../../../../api/statistics';
import { useStatisticsTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { LoadingIndicator } from '../../../../shared/components/LoadingIndicator/LoadingIndicator';
import { SPACE } from '../../../../shared/utils/space';
import { StatBlock } from './StatBlock';

type WorkloadStatisticsProps = {
  statistics: Statistics | undefined;
  hasLoadError: boolean;
};

export const WorkloadStatistics: React.FC<WorkloadStatisticsProps> = ({
  statistics,
  hasLoadError,
}) => {
  const { t } = useStatisticsTranslation();

  if (hasLoadError) {
    return <ErrorNotification title={t('StatisticsLoadingFailed')} />;
  }
  if (!statistics) {
    return <LoadingIndicator />;
  }
  return (
    <FlexBox alignItems="Start" wrap="Wrap" gap={SPACE.small}>
      <StatBlock title={t('StatPristrojeTitle')} items={statistics.pristroje} />
      <StatBlock title={t('StatLokalityTitle')} items={statistics.lokality} />
      <StatBlock title={t('StatFyziciTitle')} items={statistics.fyzici} />
      <StatBlock title={t('StatLekariTitle')} items={statistics.lekari} />
    </FlexBox>
  );
};
