import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { PlanStatistics as PlanStatisticsData } from '../../../../api/statistics';
import { mockPlanStatistics } from '../../../../test/mocks/statistics';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { PlanStatistics } from './PlanStatistics';

type PlanStatisticsOverrides = Partial<
  React.ComponentProps<typeof PlanStatistics>
>;

describe('PlanStatistics', () => {
  it('should show a skeleton while the statistics load', () => {
    renderPlanStatistics(undefined);

    expect(screen.getByLabelText('Načítání…')).toBeVisible();
  });

  it('should explain that the statistics could not be loaded', () => {
    renderPlanStatistics(undefined, { hasLoadError: true });

    expect(screen.getByText('Chyba při načítání statistik')).toBeVisible();
  });

  it.each([
    ['Fyzici', 'Plány fyziků podle techniky'],
    ['Lekari', 'Plány lékařů podle techniky'],
  ] as const)('should name the table of "%s" "%s"', (typ, title) => {
    renderPlanStatistics(mockPlanStatistics(), { typ });

    expect(screen.getByRole('heading', { name: title })).toBeVisible();
    expect(screen.getByRole('table', { name: title })).toBeVisible();
  });

  it('should say which date decides the period', () => {
    renderPlanStatistics(mockPlanStatistics());

    expect(
      screen.getByText(
        'Počty sérií podle technik jejich kurzů. Do zvoleného období patří série podle data zahájení.'
      )
    ).toBeVisible();
  });

  it('should show one column per technique between the name and the totals', () => {
    renderPlanStatistics(mockPlanStatistics({ techniky: ['IMRT', 'VMAT'] }));

    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent)
    ).toEqual(['Jméno', 'IMRT', 'VMAT', 'Nevyplněno', 'Celkem']);
  });

  it('should show the counts of a worker, with zero for an unused technique', () => {
    renderPlanStatistics(
      mockPlanStatistics({
        techniky: ['IMRT', 'VMAT'],
        rows: [
          {
            jmeno: 'Novák Jan',
            technikyCounts: { VMAT: 3 },
            nevyplneno: 1,
            celkem: 4,
          },
        ],
      })
    );

    expect(getCells('Novák Jan')).toEqual(['Novák Jan', '0', '3', '1', '4']);
  });

  describe('when the table has several workers', () => {
    it('should end with the total of the period', () => {
      renderPlanStatistics(
        mockPlanStatistics({
          techniky: ['VMAT'],
          rows: [
            {
              jmeno: 'Novák Jan',
              technikyCounts: { VMAT: 3 },
              nevyplneno: 1,
              celkem: 4,
            },
            {
              jmeno: 'Malá Jana',
              technikyCounts: { VMAT: 2 },
              nevyplneno: 0,
              celkem: 2,
            },
          ],
          total: {
            jmeno: 'Celkem',
            technikyCounts: { VMAT: 5 },
            nevyplneno: 1,
            celkem: 6,
          },
        })
      );

      expect(getCells('Celkem za období')).toEqual([
        'Celkem za období',
        '5',
        '1',
        '6',
      ]);
    });
  });

  describe('when the table has a single worker', () => {
    it('should not repeat the worker as a total', () => {
      renderPlanStatistics(
        mockPlanStatistics({
          total: {
            jmeno: 'Celkem',
            technikyCounts: { VMAT: 3 },
            nevyplneno: 1,
            celkem: 4,
          },
        })
      );

      expect(screen.queryByText('Celkem za období')).not.toBeInTheDocument();
    });
  });

  it('should say that the filter matches no data', () => {
    renderPlanStatistics(mockPlanStatistics({ rows: [] }));

    expect(screen.getByText('Žádná data pro vybraný filtr')).toBeVisible();
  });
});

function renderPlanStatistics(
  statistics: PlanStatisticsData | undefined,
  overrides: PlanStatisticsOverrides = {}
): void {
  renderWithProviders(
    <PlanStatistics
      statistics={statistics}
      typ="Fyzici"
      hasLoadError={false}
      {...overrides}
    />
  );
}

function getCells(rowName: string): Array<string | null> {
  return within(screen.getByRole('row', { name: new RegExp(rowName) }))
    .getAllByRole('cell')
    .map((cell) => cell.textContent);
}
