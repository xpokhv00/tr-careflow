import { Button, DataTableSkeleton, SkeletonText, Stack } from '@carbon/react';
import type { LuDashboard as LuDashboardData } from '../../../../api/luDashboard';
import { useLuDashboardTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { DateControls } from '../DateControls/DateControls';
import { LuDashboardDetail } from './LuDashboardDetail';

const SKELETON_COLUMN_COUNT = 6;
const SKELETON_ROW_COUNT = 5;

type LuDashboardProps = {
  date: string;
  dashboard: LuDashboardData | undefined;
  hasLoadError: boolean;
  isReloading: boolean;
  onDateChange: (date: string) => void;
  onReload: () => void;
};

type LoadErrorProps = Pick<LuDashboardProps, 'isReloading' | 'onReload'>;

export const LuDashboard: React.FC<LuDashboardProps> = ({
  date,
  dashboard,
  hasLoadError,
  isReloading,
  onDateChange,
  onReload,
}) => (
  <Stack gap={6}>
    <DateControls date={date} onChange={onDateChange} />
    {hasLoadError && (
      <LoadError isReloading={isReloading} onReload={onReload} />
    )}
    {!dashboard && !hasLoadError && <LoadingSkeleton />}
    {dashboard && <LuDashboardDetail dashboard={dashboard} />}
  </Stack>
);

const LoadError: React.FC<LoadErrorProps> = ({ isReloading, onReload }) => {
  const { t } = useLuDashboardTranslation();

  return (
    <Stack gap={4}>
      <ErrorNotification title={t('DashboardLoadingFailed')} />
      <div>
        <Button
          kind="tertiary"
          size="sm"
          disabled={isReloading}
          onClick={onReload}
        >
          {t('Retry')}
        </Button>
      </div>
    </Stack>
  );
};

const LoadingSkeleton: React.FC = () => {
  const { t } = useLuDashboardTranslation();

  return (
    <div aria-label={t('DashboardLoading')}>
      <SkeletonText heading />
      <DataTableSkeleton
        columnCount={SKELETON_COLUMN_COUNT}
        rowCount={SKELETON_ROW_COUNT}
        showHeader={false}
        showToolbar={false}
      />
    </div>
  );
};
