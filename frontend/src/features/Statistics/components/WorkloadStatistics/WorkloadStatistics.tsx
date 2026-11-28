import { SkeletonText } from '@carbon/react';
import type { Statistics } from '../../../../api/statistics';
import { useStatisticsTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { StatBlock } from './StatBlock';
import styles from './WorkloadStatistics.module.scss';

const SKELETON_LINE_COUNT = 8;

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
    return (
      <div aria-label={t('Loading')}>
        <SkeletonText heading />
        <SkeletonText paragraph lineCount={SKELETON_LINE_COUNT} />
      </div>
    );
  }
  return (
    <div className={styles.blocks}>
      <StatBlock title={t('StatPristrojeTitle')} items={statistics.pristroje} />
      <StatBlock title={t('StatLokalityTitle')} items={statistics.lokality} />
      <StatBlock title={t('StatFyziciTitle')} items={statistics.fyzici} />
      <StatBlock title={t('StatLekariTitle')} items={statistics.lekari} />
    </div>
  );
};
