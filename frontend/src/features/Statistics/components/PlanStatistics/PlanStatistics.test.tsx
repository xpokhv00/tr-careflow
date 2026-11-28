import { describe, expect, it } from 'vitest';
import type { PlanStatistics as PlanStatisticsData } from '../../../../api/statistics';
import { mockPlanStatistics } from '../../../../test/mocks/statistics';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import {
  getCellTexts,
  getTableRows,
  getText,
} from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import { PlanStatistics } from './PlanStatistics';

type PlanStatisticsOverrides = Partial<
  React.ComponentProps<typeof PlanStatistics>
>;

describe('PlanStatistics', () => {
  it('should show that the statistics are loading', () => {
    renderPlanStatistics(undefined);

    expect(screen.getByRole('status', { name: 'Načítání…' })).toBeVisible();
  });

  it('should explain that the statistics could not be loaded', async () => {
    renderPlanStatistics(undefined, { hasLoadError: true });

    expect(
      await screen.findByText('Chyba při načítání statistik')
    ).toBeVisible();
  });

  it.each([
    ['Fyzici', 'Plány fyziků podle techniky'],
    ['Lekari', 'Plány lékařů podle techniky'],
  ] as const)('should name the table of "%s" "%s"', async (typ, title) => {
    renderPlanStatistics(mockPlanStatistics(), { typ });

    expect(await screen.findByRole('grid', { name: title })).toBeVisible();
    expect(screen.getByRole('heading', { name: title })).toBeVisible();
  });

  it('should say which date decides the period', async () => {
    renderPlanStatistics(mockPlanStatistics());

    expect(
      await screen.findByText(
        'Počty sérií podle technik jejich kurzů. Do zvoleného období patří série podle data zahájení.'
      )
    ).toBeVisible();
  });

  it('should show one column per technique between the name and the totals', async () => {
    renderPlanStatistics(mockPlanStatistics({ techniky: ['IMRT', 'VMAT'] }));

    expect(
      within(await findTable())
        .getAllByRole('columnheader')
        .map(getText)
    ).toEqual(['Jméno', 'IMRT', 'VMAT', 'Nevyplněno', 'Celkem']);
  });

  it('should show the counts of a worker, with zero for an unused technique', async () => {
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

    expect(await getRows()).toEqual([['Novák Jan', '0', '3', '1', '4']]);
  });

  describe('when the table has several workers', () => {
    it('should end with the total of the period', async () => {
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

      expect(await getRows()).toEqual([
        ['Novák Jan', '3', '1', '4'],
        ['Malá Jana', '2', '0', '2'],
        ['Celkem za období', '5', '1', '6'],
      ]);
    });
  });

  describe('when the table has a single worker', () => {
    it('should not repeat the worker as a total', async () => {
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

      expect(await getRows()).toHaveLength(1);
      expect(screen.queryByText('Celkem za období')).not.toBeInTheDocument();
    });
  });

  it('should say that the filter matches no data', async () => {
    renderPlanStatistics(mockPlanStatistics({ rows: [] }));

    expect(
      await screen.findByText('Žádná data pro vybraný filtr')
    ).toBeVisible();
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

function findTable(): Promise<HTMLElement> {
  return screen.findByRole('grid', { name: 'Plány fyziků podle techniky' });
}

async function getRows(): Promise<Array<Array<string>>> {
  return getTableRows(await findTable()).map(getCellTexts);
}
