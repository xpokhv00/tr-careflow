import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { Statistics } from '../../../../api/statistics';
import { mockStatistics } from '../../../../test/mocks/statistics';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { getCellTexts, getTableRows } from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import { mockStatItems } from '../../test/mocks/statItems';
import { WorkloadStatistics } from './WorkloadStatistics';

describe('WorkloadStatistics', () => {
  it('should show that the statistics are loading', () => {
    renderStatistics(undefined);

    expect(screen.getByRole('status', { name: 'Načítání…' })).toBeVisible();
  });

  it('should explain that the statistics could not be loaded', async () => {
    renderStatistics(undefined, true);

    expect(
      await screen.findByText('Chyba při načítání statistik')
    ).toBeVisible();
  });

  it('should show the four statistics, each with its total', async () => {
    renderStatistics(
      mockStatistics({
        pristroje: [
          { label: 'TrueBeam 1', count: 12 },
          { label: 'Halcyon', count: 3 },
        ],
        lokality: [{ label: 'Prostata', count: 7 }],
        fyzici: [{ label: 'Novák Jan', count: 9 }],
        lekari: [{ label: 'Dvořák Karel', count: 5 }],
      })
    );

    expect(
      within(await findBlock('Přístroje (dle kurzů)')).getByText('Celkem: 15')
    ).toBeVisible();
    expect(
      within(await findBlock('Lokality (dle kurzů)')).getByText('Celkem: 7')
    ).toBeVisible();
    expect(
      within(await findBlock('Fyzici (dle sérií)')).getByText('Celkem: 9')
    ).toBeVisible();
    expect(
      within(await findBlock('Lékaři (dle sérií)')).getByText('Celkem: 5')
    ).toBeVisible();
  });

  it('should title every statistic', async () => {
    renderStatistics(mockStatistics());

    expect(
      await screen.findByRole('heading', { name: 'Přístroje (dle kurzů)' })
    ).toBeVisible();
  });

  it('should list the items of a statistic with their counts', async () => {
    renderStatistics(
      mockStatistics({
        pristroje: [
          { label: 'TrueBeam 1', count: 12 },
          { label: 'Halcyon', count: 3 },
        ],
      })
    );

    expect(await getRows('Přístroje (dle kurzů)')).toEqual([
      ['TrueBeam 1', '12'],
      ['Halcyon', '3'],
    ]);
  });

  it('should draw the items of a statistic as a bar chart of their counts', async () => {
    renderStatistics(
      mockStatistics({
        pristroje: [
          { label: 'TrueBeam 1', count: 12 },
          { label: 'Halcyon', count: 3 },
        ],
      })
    );

    const chart = await screen.findByRole('img', {
      name: 'Přístroje (dle kurzů)',
    });

    expect(await within(chart).findByText('Počet')).toBeVisible();
    expect(within(chart).getByText('TrueBeam 1')).toBeVisible();
    expect(within(chart).getByText('Halcyon')).toBeVisible();
  });

  it('should say that a statistic has no data', async () => {
    renderStatistics(mockStatistics({ lekari: [] }));

    expect(
      within(await findBlock('Lékaři (dle sérií)')).getByText('Žádná data')
    ).toBeVisible();
    expect(
      screen.queryByRole('grid', { name: 'Lékaři (dle sérií)' })
    ).not.toBeInTheDocument();
    expect(
      screen.queryByRole('img', { name: 'Lékaři (dle sérií)' })
    ).not.toBeInTheDocument();
  });

  describe('when a statistic has more than ten items', () => {
    it('should show the ten highest and offer the rest', async () => {
      renderStatistics(mockStatistics({ lokality: mockStatItems(12) }));

      expect(await getRows('Lokality (dle kurzů)')).toHaveLength(10);
      expect(
        screen.getByRole('button', { name: 'Zobrazit vše (12)' })
      ).toBeVisible();
    });

    it('should show every item on request and offer to collapse them again', async () => {
      renderStatistics(mockStatistics({ lokality: mockStatItems(12) }));

      await userEvent.click(
        await screen.findByRole('button', { name: 'Zobrazit vše (12)' })
      );

      expect(await getRows('Lokality (dle kurzů)')).toHaveLength(12);
      expect(
        screen.getByRole('button', { name: 'Zobrazit méně' })
      ).toBeVisible();
    });
  });

  describe('when a statistic has at most ten items', () => {
    it('should not offer to show more', async () => {
      renderStatistics(mockStatistics({ lokality: mockStatItems(10) }));
      await findBlock('Lokality (dle kurzů)');

      expect(
        screen.queryByRole('button', { name: 'Zobrazit vše (10)' })
      ).not.toBeInTheDocument();
    });
  });
});

function renderStatistics(
  statistics: Statistics | undefined,
  hasLoadError = false
): void {
  renderWithProviders(
    <WorkloadStatistics statistics={statistics} hasLoadError={hasLoadError} />
  );
}

function findBlock(title: string): Promise<HTMLElement> {
  return screen.findByRole('region', { name: `Karta ${title}` });
}

async function getRows(title: string): Promise<Array<Array<string>>> {
  return getTableRows(await screen.findByRole('grid', { name: title })).map(
    getCellTexts
  );
}
