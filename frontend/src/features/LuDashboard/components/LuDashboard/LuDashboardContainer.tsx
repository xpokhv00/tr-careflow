import { useSelectedLuDashboard } from '../../hooks/useSelectedLuDashboard';
import { LuDashboard } from './LuDashboard';

type LuDashboardContainerProps = {
  today: Date;
};

export const LuDashboardContainer: React.FC<LuDashboardContainerProps> = ({
  today,
}) => {
  const { date, dashboard, hasLoadError, isReloading, selectDate, reload } =
    useSelectedLuDashboard(today);

  return (
    <LuDashboard
      date={date}
      dashboard={dashboard}
      hasLoadError={hasLoadError}
      isReloading={isReloading}
      onDateChange={selectDate}
      onReload={reload}
    />
  );
};
