import { Button } from '@ui5/webcomponents-react/Button';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import type { LuDashboard as LuDashboardData } from '../../../../api/luDashboard';
import { useLuDashboardTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { LoadingIndicator } from '../../../../shared/components/LoadingIndicator/LoadingIndicator';
import { PageLayout } from '../../../../shared/components/PageLayout/PageLayout';
import { SPACE } from '../../../../shared/utils/space';
import { DateControls } from '../DateControls/DateControls';
import { LuDashboardDetail } from './LuDashboardDetail';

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
}) => {
  const { t } = useLuDashboardTranslation();

  return (
    <PageLayout
      title={t('LuDashboardTitle')}
      actions={<DateControls date={date} onChange={onDateChange} />}
      isPadded
    >
      <FlexBox direction="Column" gap={SPACE.small}>
        {hasLoadError && (
          <LoadError isReloading={isReloading} onReload={onReload} />
        )}
        {!dashboard && !hasLoadError && (
          <LoadingIndicator label={t('DashboardLoading')} />
        )}
        {dashboard && <LuDashboardDetail dashboard={dashboard} />}
      </FlexBox>
    </PageLayout>
  );
};

const LoadError: React.FC<LoadErrorProps> = ({ isReloading, onReload }) => {
  const { t } = useLuDashboardTranslation();

  return (
    <FlexBox alignItems="Center" wrap="Wrap" gap={SPACE.tiny}>
      <ErrorNotification title={t('DashboardLoadingFailed')} />
      <Button disabled={isReloading} onClick={onReload}>
        {t('Retry')}
      </Button>
    </FlexBox>
  );
};
