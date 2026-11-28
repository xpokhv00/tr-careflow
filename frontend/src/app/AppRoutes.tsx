import { Navigate, Route, Routes } from 'react-router';
import { LoginPage } from '../features/Auth/components/LoginPage/LoginPage';
import { RequireAuth } from '../features/Auth/components/RequireAuth';
import { CodebooksPage } from '../features/Codebooks/CodebooksPage';
import { ImportPage } from '../features/Import/ImportPage';
import { LegacyMigrationPage } from '../features/LegacyMigration/LegacyMigrationPage';
import { LuDashboardPage } from '../features/LuDashboard/LuDashboardPage';
import { PacientDetailPane } from '../features/Pacient/PacientDetailPane';
import { PacientPage } from '../features/Pacient/PacientPage';
import { SerieDetailPane } from '../features/Serie/SerieDetailPane';
import { SeriePage } from '../features/Serie/SeriePage';
import { StatisticsPage } from '../features/Statistics/StatisticsPage';
import { ROUTE } from '../routes';
import { AppShell } from './AppShell/AppShell';

export const AppRoutes: React.FC = () => (
  <Routes>
    <Route path={ROUTE.login} element={<LoginPage />} />
    <Route
      element={
        <RequireAuth>
          <AppShell />
        </RequireAuth>
      }
    >
      <Route path={ROUTE.serie} element={<SeriePage />}>
        <Route path={ROUTE.serieDetail} element={<SerieDetailPane />} />
      </Route>
      <Route path={ROUTE.pacienti} element={<PacientPage />}>
        <Route path={ROUTE.pacientDetail} element={<PacientDetailPane />} />
      </Route>
      <Route path={ROUTE.statistika} element={<StatisticsPage />} />
      <Route path={ROUTE.provozLu} element={<LuDashboardPage />} />
      <Route path={ROUTE.ciselniky} element={<CodebooksPage />} />
      <Route path={ROUTE.import} element={<ImportPage />} />
      <Route path={ROUTE.migrace} element={<LegacyMigrationPage />} />
      <Route path="*" element={<Navigate to={ROUTE.serie} replace />} />
    </Route>
  </Routes>
);
