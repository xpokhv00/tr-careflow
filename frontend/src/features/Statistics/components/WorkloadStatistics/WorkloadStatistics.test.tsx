import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import type { Statistics } from '../../../../api/statistics';
import { mockStatistics } from '../../../../test/mocks/statistics';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { mockStatItems } from '../../test/mocks/statItems';
import { WorkloadStatistics } from './WorkloadStatistics';

describe('WorkloadStatistics', () => {
  it('should show a skeleton while the statistics load', () => {
    renderStatistics(undefined);

    expect(screen.getByLabelText('Načítání…')).toBeVisible();
  });

  it('should explain that the statistics could not be loaded', () => {
    renderStatistics(undefined, true);

    expect(screen.getByText('Chyba při načítání statistik')).toBeVisible();
  });

  it('should show the four statistics, each with its total', () => {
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
      within(getBlock('Přístroje (dle kurzů)')).getByText('Celkem: 15')
    ).toBeVisible();
    expect(
      within(getBlock('Lokality (dle kurzů)')).getByText('Celkem: 7')
    ).toBeVisible();
    expect(
      within(getBlock('Fyzici (dle sérií)')).getByText('Celkem: 9')
    ).toBeVisible();
    expect(
      within(getBlock('Lékaři (dle sérií)')).getByText('Celkem: 5')
    ).toBeVisible();
  });

  it('should list the items of a statistic with their counts', () => {
    renderStatistics(
      mockStatistics({
        pristroje: [
          { label: 'TrueBeam 1', count: 12 },
          { label: 'Halcyon', count: 3 },
        ],
      })
    );

    expect(getTableRows('Přístroje (dle kurzů)')).toEqual([
      ['TrueBeam 1', '12'],
      ['Halcyon', '3'],
    ]);
  });

  it('should say that a statistic has no data', () => {
    renderStatistics(mockStatistics({ lekari: [] }));

    expect(
      within(getBlock('Lékaři (dle sérií)')).getByText('Žádná data')
    ).toBeVisible();
    expect(
      screen.queryByRole('table', { name: 'Lékaři (dle sérií)' })
    ).not.toBeInTheDocument();
  });

  describe('when a statistic has more than ten items', () => {
    it('should show the ten highest and offer the rest', () => {
      renderStatistics(mockStatistics({ lokality: mockStatItems(12) }));

      expect(getTableRows('Lokality (dle kurzů)')).toHaveLength(10);
      expect(
        screen.getByRole('button', { name: 'Zobrazit vše (12)' })
      ).toBeVisible();
    });

    it('should show every item on request and offer to collapse them again', async () => {
      renderStatistics(mockStatistics({ lokality: mockStatItems(12) }));

      await userEvent.click(
        screen.getByRole('button', { name: 'Zobrazit vše (12)' })
      );

      expect(getTableRows('Lokality (dle kurzů)')).toHaveLength(12);
      expect(
        screen.getByRole('button', { name: 'Zobrazit méně' })
      ).toBeVisible();
    });
  });

  describe('when a statistic has at most ten items', () => {
    it('should not offer to show more', () => {
      renderStatistics(mockStatistics({ lokality: mockStatItems(10) }));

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

function getBlock(title: string): HTMLElement {
  return screen.getByRole('region', { name: title });
}

function getTableRows(title: string): Array<Array<string | null>> {
  return within(screen.getByRole('table', { name: title }))
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      within(row)
        .getAllByRole('cell')
        .map((cell) => cell.textContent)
    );
}
