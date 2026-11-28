import { useState } from 'react';
import { useLuDashboard } from '../../../api/luDashboard';
import type { LuDashboard } from '../../../api/luDashboard';
import { getDashboardToday } from '../utils/dashboardDate';

type SelectedLuDashboard = {
  date: string;
  dashboard: LuDashboard | undefined;
  hasLoadError: boolean;
  isReloading: boolean;
  selectDate: (date: string) => void;
  reload: () => void;
};

export function useSelectedLuDashboard(today: Date): SelectedLuDashboard {
  const [date, setDate] = useState(() => getDashboardToday(today));
  const dashboard = useLuDashboard({ date });

  return {
    date,
    dashboard: dashboard.data,
    hasLoadError: dashboard.isError,
    isReloading: dashboard.isRefetching,
    selectDate: setDate,
    reload: () => void dashboard.refetch(),
  };
}
