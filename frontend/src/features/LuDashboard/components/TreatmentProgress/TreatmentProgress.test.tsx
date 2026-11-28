import { describe, expect, it } from 'vitest';
import type { LuDashboardMachine } from '../../../../api/luDashboard';
import { mockLuDashboardMachine } from '../../../../test/mocks/luDashboard';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { screen, within } from '../../../../test/ui5/screen';
import { TreatmentProgress } from './TreatmentProgress';

describe('TreatmentProgress', () => {
  it('should say which day the progress belongs to', async () => {
    renderProgress([mockLuDashboardMachine()]);

    const panel = await screen.findByRole('region', {
      name: 'Karta Průběh ozařování',
    });
    expect(
      within(panel).getByRole('heading', { name: 'Průběh ozařování' })
    ).toBeVisible();
    expect(
      within(panel).getByText('Ozáření a zbývající pacienti dne 10.11.2026')
    ).toBeVisible();
  });

  it('should draw the treated and the remaining patients of every machine as a stacked bar chart', async () => {
    renderProgress([
      mockLuDashboardMachine({ machineId: 'LU1' }),
      mockLuDashboardMachine({ machineId: 'LU2' }),
    ]);

    const chart = await screen.findByRole('img', { name: 'Průběh ozařování' });

    expect(await within(chart).findByText('Ozářeno pacientů')).toBeVisible();
    expect(within(chart).getByText('Zbývá pacientů')).toBeVisible();
    expect(within(chart).getByText('LU1')).toBeVisible();
    expect(within(chart).getByText('LU2')).toBeVisible();
  });

  it('should say the treated patients of every machine out of all its patients of the day', async () => {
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
    await screen.findByRole('img', { name: 'Průběh ozařování' });

    expect(getSummary()).toEqual([
      ['LU1', 'Ozářeno pacientů: 18 z 30, zbývá: 12'],
      ['LU2', 'Ozářeno pacientů: 20 z 54, zbývá: 34'],
    ]);
  });

  it('should say that a machine without remaining patients treated all of them', async () => {
    renderProgress([
      mockLuDashboardMachine({
        machineId: 'LU4',
        completedPatients: 29,
        remainingPatients: 0,
      }),
    ]);
    await screen.findByRole('img', { name: 'Průběh ozařování' });

    expect(getSummary()).toEqual([
      ['LU4', 'Ozářeno pacientů: 29 z 29, zbývá: 0'],
    ]);
  });

  it('should say that a machine has no patients while another one has', async () => {
    renderProgress([
      mockLuDashboardMachine({ machineId: 'LU1' }),
      mockLuDashboardMachine({
        machineId: 'LU5',
        completedPatients: 0,
        remainingPatients: 0,
      }),
    ]);
    await screen.findByRole('img', { name: 'Průběh ozařování' });

    expect(getSummary()).toContainEqual(['LU5', 'Žádní pacienti k ozáření']);
  });

  describe('when no machine has a patient on the day', () => {
    it('should say so instead of drawing an empty chart', async () => {
      renderProgress([
        mockLuDashboardMachine({ completedPatients: 0, remainingPatients: 0 }),
      ]);

      expect(
        await screen.findByText(
          'Na tento den není naplánováno žádné ozařování.'
        )
      ).toBeVisible();
      expect(screen.queryByRole('img')).not.toBeInTheDocument();
      expect(screen.queryByRole('term')).not.toBeInTheDocument();
    });
  });
});

function renderProgress(machines: Array<LuDashboardMachine>): void {
  renderWithProviders(
    <TreatmentProgress date="2026-11-10" machines={machines} />
  );
}

function getSummary(): Array<Array<string | null | undefined>> {
  const texts = screen.getAllByRole('definition');
  return screen
    .getAllByRole('term')
    .map((machine, index) => [machine.textContent, texts[index]?.textContent]);
}
