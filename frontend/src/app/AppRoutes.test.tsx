import { describe, expect, it } from 'vitest';
import { mockImportPageRequests } from '../features/Import/test/mocks/importPage';
import { mockGetDevUsers } from '../test/mocks/auth';
import { mockGetUrychlovace, mockGetUzivatele } from '../test/mocks/codebooks';
import { mockGetLegacyMigrationRuns } from '../test/mocks/legacyMigration';
import { mockGetLuDashboard } from '../test/mocks/luDashboard';
import { mockGetPacientDetail, mockPacientDetail } from '../test/mocks/pacient';
import { mockPagedResult } from '../test/mocks/paging';
import { mockGetSerieList } from '../test/mocks/serie';
import { mockAuthSession } from '../test/mocks/session';
import { mockGetPlanStatistics } from '../test/mocks/statistics';
import { renderWithProviders } from '../test/renderWithProviders';
import { screen } from '../test/ui5/screen';
import { AppRoutes } from './AppRoutes';

describe('AppRoutes', () => {
  describe('for a visitor without a session', () => {
    it.each(['/', '/serie', '/pacienti/3', '/migrace'])(
      'should show the login page instead of %s',
      async (route) => {
        renderWithProviders(<AppRoutes />, {
          route,
          mocks: [mockGetDevUsers()],
        });

        expect(
          await screen.findByRole('button', { name: 'Přihlásit se' })
        ).toBeVisible();
        expect(
          screen.queryByRole('navigation', { name: 'Hlavní navigace' })
        ).not.toBeInTheDocument();
      }
    );
  });

  describe('for a signed-in user', () => {
    it.each(['/', '/neznama-stranka'])(
      'should open the series list on %s',
      async (route) => {
        renderWithProviders(<AppRoutes />, {
          route,
          session: mockAuthSession(),
          mocks: [
            mockGetSerieList({ result: mockPagedResult([]) }),
            mockGetUzivatele(),
          ],
        });

        expect(await screen.findByText('Žádné série')).toBeVisible();
        expect(
          screen.getByRole('navigation', { name: 'Hlavní navigace' })
        ).toBeVisible();
      }
    );

    it('should open the list of patients on /pacienti', async () => {
      renderWithProviders(<AppRoutes />, {
        route: '/pacienti',
        session: mockAuthSession(),
        mocks: [
          mockGetSerieList({ result: mockPagedResult([]) }),
          mockGetUzivatele({ maxUsageCount: 2 }),
        ],
      });

      expect(await screen.findByText('Žádní pacienti')).toBeVisible();
      expect(screen.getByRole('heading', { name: 'Pacienti' })).toBeVisible();
    });

    it('should open the detail of a patient next to the list on /pacienti/3', async () => {
      renderWithProviders(<AppRoutes />, {
        route: '/pacienti/3',
        session: mockAuthSession(),
        mocks: [
          mockGetSerieList({ result: mockPagedResult([]) }),
          mockGetUzivatele({ maxUsageCount: 2 }),
          mockGetPacientDetail({
            result: mockPacientDetail({
              pacientID: 3,
              fullName: 'Svoboda Petr',
            }),
          }),
        ],
      });

      expect(
        await screen.findByRole('heading', { name: 'Svoboda Petr' })
      ).toBeVisible();
      expect(await screen.findByText('Žádní pacienti')).toBeVisible();
    });

    it('should open the codebooks on /ciselniky', async () => {
      renderWithProviders(<AppRoutes />, {
        route: '/ciselniky',
        session: mockAuthSession(),
        mocks: [mockGetUrychlovace({ result: [] })],
      });

      expect(screen.getByRole('heading', { name: 'Číselníky' })).toBeVisible();
      expect(await screen.findByText('Žádné záznamy')).toBeVisible();
    });

    it('should open the statistics on /statistika', async () => {
      renderWithProviders(<AppRoutes />, {
        route: '/statistika',
        session: mockAuthSession(),
        mocks: [mockGetPlanStatistics()],
      });

      expect(screen.getByRole('heading', { name: 'Statistika' })).toBeVisible();
      expect(
        await screen.findByRole('table', {
          name: 'Plány fyziků podle techniky',
        })
      ).toBeVisible();
    });

    it('should open the dashboard of the treatment machines on /provoz-lu', async () => {
      renderWithProviders(<AppRoutes />, {
        route: '/provoz-lu',
        session: mockAuthSession(),
        mocks: [mockGetLuDashboard()],
      });

      expect(screen.getByRole('heading', { name: 'Dashboard' })).toBeVisible();
      expect(
        await screen.findByRole('table', {
          name: 'Provoz ozařovacích přístrojů',
        })
      ).toBeVisible();
    });

    it('should open the import of patients on /import', async () => {
      renderWithProviders(<AppRoutes />, {
        route: '/import',
        session: mockAuthSession(),
        mocks: mockImportPageRequests(),
      });

      expect(
        await screen.findByRole('heading', { name: 'Import pacientů' })
      ).toBeVisible();
      expect(
        await screen.findByRole('tab', { name: 'Ke zpracování (1)' })
      ).toBeVisible();
    });

    it('should open the migration of legacy data on /migrace', async () => {
      renderWithProviders(<AppRoutes />, {
        route: '/migrace',
        session: mockAuthSession(),
        mocks: [mockGetLegacyMigrationRuns()],
      });

      expect(
        screen.getByRole('heading', { name: 'Migrace dat ze starého systému' })
      ).toBeVisible();
      expect(
        await screen.findByRole('table', { name: 'Historie migrací' })
      ).toBeVisible();
    });
  });
});
