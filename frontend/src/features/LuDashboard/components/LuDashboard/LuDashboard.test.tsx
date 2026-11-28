import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  mockLuDashboard,
  mockLuDashboardKpis,
  mockLuDashboardMachine,
} from '../../../../test/mocks/luDashboard';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { screen } from '../../../../test/ui5/screen';
import { LuDashboard } from './LuDashboard';

type LuDashboardOverrides = Partial<React.ComponentProps<typeof LuDashboard>>;

describe('LuDashboard', () => {
  it('should title the page and offer the choice of the day next to the title', async () => {
    renderDashboard();

    expect(
      await screen.findByRole('heading', { name: 'Dashboard', level: 1 })
    ).toBeVisible();
    expect(screen.getByRole('group', { name: 'Výběr data' })).toBeVisible();
  });

  it('should say that the dashboard is loading', async () => {
    renderDashboard({ dashboard: undefined });

    expect(
      screen.getByRole('status', { name: 'Načítání přehledu…' })
    ).toBeVisible();
    expect(await screen.findByLabelText('Datum přehledu')).toHaveValue(
      '10.11.2026'
    );
    expect(
      screen.queryByText('Přehled se nepodařilo načíst.')
    ).not.toBeInTheDocument();
  });

  it('should show the numbers of the day, the progress and the five days of every machine', async () => {
    renderDashboard({
      dashboard: mockLuDashboard({
        kpis: mockLuDashboardKpis({ treatmentPatients: 221 }),
      }),
    });

    expect(
      await screen.findByRole('grid', { name: 'Provoz ozařovacích přístrojů' })
    ).toBeVisible();
    expect(screen.getByText('Počet ozařovaných pacientů')).toBeVisible();
    expect(screen.getByText('221')).toBeVisible();
    expect(screen.getByRole('img', { name: 'Průběh ozařování' })).toBeVisible();
    expect(
      screen.queryByRole('status', { name: 'Načítání přehledu…' })
    ).not.toBeInTheDocument();
  });

  describe('when no machine has a patient in the five days', () => {
    it('should say so instead of the progress and the table, and keep the numbers of the day', async () => {
      renderDashboard({
        dashboard: mockLuDashboard({
          kpis: mockLuDashboardKpis({
            treatmentPatients: 0,
            interruptedPatients: 2,
          }),
          machines: [
            mockLuDashboardMachine({
              completedPatients: 0,
              remainingPatients: 0,
              days: [
                { date: '2026-11-08', patientCount: 0 },
                { date: '2026-11-09', patientCount: 0 },
                { date: '2026-11-10', patientCount: 0 },
                { date: '2026-11-11', patientCount: 0 },
                { date: '2026-11-12', patientCount: 0 },
              ],
            }),
          ],
        }),
      });

      expect(
        await screen.findByText(
          'Od 08.11.2026 do 12.11.2026 není naplánováno žádné ozařování.'
        )
      ).toBeVisible();
      expect(screen.queryByRole('grid')).not.toBeInTheDocument();
      expect(screen.queryByRole('img')).not.toBeInTheDocument();
      expect(screen.getByText('Počet přerušených pacientů')).toBeVisible();
    });
  });

  describe('when the dashboard could not be loaded', () => {
    it('should explain it and offer to try again', async () => {
      const onReload = vi.fn();
      renderDashboard({ dashboard: undefined, hasLoadError: true, onReload });

      expect(
        await screen.findByText('Přehled se nepodařilo načíst.')
      ).toBeVisible();
      expect(
        screen.queryByRole('status', { name: 'Načítání přehledu…' })
      ).not.toBeInTheDocument();

      await userEvent.click(
        screen.getByRole('button', { name: 'Zkusit znovu' })
      );

      expect(onReload).toHaveBeenCalledOnce();
    });

    it('should keep showing the dashboard that was loaded before', async () => {
      renderDashboard({ hasLoadError: true });

      expect(
        await screen.findByRole('grid', {
          name: 'Provoz ozařovacích přístrojů',
        })
      ).toBeVisible();
      expect(screen.getByText('Přehled se nepodařilo načíst.')).toBeVisible();
    });

    it('should not offer another try while it loads again', async () => {
      renderDashboard({ hasLoadError: true, isReloading: true });

      expect(
        await screen.findByRole('button', { name: 'Zkusit znovu' })
      ).toBeDisabled();
    });
  });

  describe('when the user steps to the next day', () => {
    it('should report that day', async () => {
      const onDateChange = vi.fn();
      renderDashboard({ onDateChange });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Následující den' })
      );

      expect(onDateChange).toHaveBeenCalledExactlyOnceWith('2026-11-11');
    });
  });
});

function renderDashboard(overrides: LuDashboardOverrides = {}): void {
  renderWithProviders(
    <LuDashboard
      date="2026-11-10"
      dashboard={mockLuDashboard()}
      hasLoadError={false}
      isReloading={false}
      onDateChange={vi.fn()}
      onReload={vi.fn()}
      {...overrides}
    />
  );
}
