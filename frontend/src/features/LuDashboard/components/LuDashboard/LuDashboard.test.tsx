import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  mockLuDashboard,
  mockLuDashboardKpis,
  mockLuDashboardMachine,
} from '../../../../test/mocks/luDashboard';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { LuDashboard } from './LuDashboard';

type LuDashboardOverrides = Partial<React.ComponentProps<typeof LuDashboard>>;

describe('LuDashboard', () => {
  it('should show a skeleton while the dashboard loads', () => {
    renderDashboard({ dashboard: undefined });

    expect(screen.getByLabelText('Načítání přehledu…')).toBeVisible();
    expect(screen.getByLabelText('Datum přehledu')).toHaveValue('10.11.2026');
    expect(
      screen.queryByText('Přehled se nepodařilo načíst.')
    ).not.toBeInTheDocument();
  });

  it('should show the numbers of the day, the progress and the five days of every machine', () => {
    renderDashboard({
      dashboard: mockLuDashboard({
        kpis: mockLuDashboardKpis({ treatmentPatients: 221 }),
      }),
    });

    expect(screen.getByText('Počet ozařovaných pacientů')).toBeVisible();
    expect(screen.getByText('221')).toBeVisible();
    expect(screen.getByRole('progressbar', { name: 'LU1' })).toBeVisible();
    expect(
      screen.getByRole('table', { name: 'Provoz ozařovacích přístrojů' })
    ).toBeVisible();
    expect(
      screen.queryByLabelText('Načítání přehledu…')
    ).not.toBeInTheDocument();
  });

  describe('when no machine has a patient in the five days', () => {
    it('should say so instead of the progress and the table, and keep the numbers of the day', () => {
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
        screen.getByText(
          'Od 08.11.2026 do 12.11.2026 není naplánováno žádné ozařování.'
        )
      ).toBeVisible();
      expect(screen.queryByRole('table')).not.toBeInTheDocument();
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
      expect(screen.getByText('Počet přerušených pacientů')).toBeVisible();
    });
  });

  describe('when the dashboard could not be loaded', () => {
    it('should explain it and offer to try again', async () => {
      const onReload = vi.fn();
      renderDashboard({ dashboard: undefined, hasLoadError: true, onReload });

      expect(screen.getByText('Přehled se nepodařilo načíst.')).toBeVisible();
      expect(
        screen.queryByLabelText('Načítání přehledu…')
      ).not.toBeInTheDocument();

      await userEvent.click(
        screen.getByRole('button', { name: 'Zkusit znovu' })
      );

      expect(onReload).toHaveBeenCalledOnce();
    });

    it('should keep showing the dashboard that was loaded before', () => {
      renderDashboard({ hasLoadError: true });

      expect(screen.getByText('Přehled se nepodařilo načíst.')).toBeVisible();
      expect(
        screen.getByRole('table', { name: 'Provoz ozařovacích přístrojů' })
      ).toBeVisible();
    });

    it('should not offer another try while it loads again', () => {
      renderDashboard({ hasLoadError: true, isReloading: true });

      expect(
        screen.getByRole('button', { name: 'Zkusit znovu' })
      ).toBeDisabled();
    });
  });

  describe('when the user steps to the next day', () => {
    it('should report that day', async () => {
      const onDateChange = vi.fn();
      renderDashboard({ onDateChange });

      await userEvent.click(
        screen.getByRole('button', { name: 'Následující den' })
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
