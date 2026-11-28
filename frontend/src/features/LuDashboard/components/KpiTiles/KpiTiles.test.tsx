import { describe, expect, it } from 'vitest';
import { mockLuDashboardKpis } from '../../../../test/mocks/luDashboard';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { screen } from '../../../../test/ui5/screen';
import { KpiTiles } from './KpiTiles';

describe('KpiTiles', () => {
  it('should show the five numbers of patients of the day, each with its label', () => {
    renderWithProviders(
      <KpiTiles
        kpis={mockLuDashboardKpis({
          treatmentPatients: 221,
          newSetups: 16,
          pediatricPatients: 6,
          stereotacticPatients: 7,
          interruptedPatients: 14,
        })}
      />
    );

    expect(getKpis()).toEqual([
      ['Počet ozařovaných pacientů', '221'],
      ['Počet nových nastavení', '16'],
      ['Počet dětských pacientů', '6'],
      ['Počet stereotaktických pacientů', '7'],
      ['Počet přerušených pacientů', '14'],
    ]);
  });

  it('should show a zero for a group without patients', () => {
    renderWithProviders(
      <KpiTiles kpis={mockLuDashboardKpis({ pediatricPatients: 0 })} />
    );

    expect(getKpis()).toContainEqual(['Počet dětských pacientů', '0']);
  });
});

function getKpis(): Array<Array<string | null | undefined>> {
  const values = screen.getAllByRole('definition');
  return screen
    .getAllByRole('term')
    .map((label, index) => [label.textContent, values[index]?.textContent]);
}
