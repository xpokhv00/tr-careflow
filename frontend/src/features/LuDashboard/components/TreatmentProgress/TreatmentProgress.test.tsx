import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { LuDashboardMachine } from '../../../../api/luDashboard';
import { mockLuDashboardMachine } from '../../../../test/mocks/luDashboard';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { TreatmentProgress } from './TreatmentProgress';

describe('TreatmentProgress', () => {
  it('should say which day the progress belongs to', () => {
    renderProgress([mockLuDashboardMachine()]);

    const panel = screen.getByRole('region', { name: 'Průběh ozařování' });
    expect(
      within(panel).getByRole('heading', { name: 'Průběh ozařování' })
    ).toBeVisible();
    expect(
      within(panel).getByText('Ozáření a zbývající pacienti dne 10.11.2026')
    ).toBeVisible();
  });

  it('should show the treated patients of every machine out of all its patients of the day', () => {
    renderProgress([
      mockLuDashboardMachine({
        machineId: 'LU1',
        completedPatients: 18,
        remainingPatients: 12,
      }),
      mockLuDashboardMachine({
        machineId: 'LU2',
        completedPatients: 20,
        remainingPatients: 34,
      }),
    ]);

    expect(getProgress('LU1')).toEqual(['18', '30', 'true']);
    expect(
      screen.getByText('Ozářeno pacientů: 18 z 30, zbývá: 12')
    ).toBeVisible();
    expect(getProgress('LU2')).toEqual(['20', '54', 'true']);
    expect(
      screen.getByText('Ozářeno pacientů: 20 z 54, zbývá: 34')
    ).toBeVisible();
  });

  it('should show a machine without remaining patients as finished', () => {
    renderProgress([
      mockLuDashboardMachine({
        machineId: 'LU4',
        completedPatients: 29,
        remainingPatients: 0,
      }),
    ]);

    expect(getProgress('LU4')).toEqual(['29', '29', 'false']);
    expect(
      screen.getByText('Ozářeno pacientů: 29 z 29, zbývá: 0')
    ).toBeVisible();
  });

  it('should say that a machine has no patients while another one has', () => {
    renderProgress([
      mockLuDashboardMachine({ machineId: 'LU1' }),
      mockLuDashboardMachine({
        machineId: 'LU5',
        completedPatients: 0,
        remainingPatients: 0,
      }),
    ]);

    expect(getProgress('LU5')).toEqual(['0', '1', 'true']);
    expect(screen.getByText('Žádní pacienti k ozáření')).toBeVisible();
  });

  describe('when no machine has a patient on the day', () => {
    it('should say so instead of showing empty progress', () => {
      renderProgress([
        mockLuDashboardMachine({ completedPatients: 0, remainingPatients: 0 }),
      ]);

      expect(
        screen.getByText('Na tento den není naplánováno žádné ozařování.')
      ).toBeVisible();
      expect(screen.queryByRole('progressbar')).not.toBeInTheDocument();
    });
  });
});

function renderProgress(machines: Array<LuDashboardMachine>): void {
  renderWithProviders(
    <TreatmentProgress date="2026-11-10" machines={machines} />
  );
}

function getProgress(machineId: string): Array<string | null> {
  const progress = screen.getByRole('progressbar', { name: machineId });
  return ['aria-valuenow', 'aria-valuemax', 'aria-busy'].map((attribute) =>
    progress.getAttribute(attribute)
  );
}
