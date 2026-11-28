import { LuDashboardContainer } from './components/LuDashboard/LuDashboardContainer';

export const LuDashboardPage: React.FC = () => (
  <LuDashboardContainer today={new Date()} />
);
