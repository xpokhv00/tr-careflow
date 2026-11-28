import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { HttpHandler } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import {
  mockGetPlanStatistics,
  mockGetStatistics,
  mockPlanStatistics,
  mockStatistics,
} from '../../../../test/mocks/statistics';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { StatisticsContainer } from './StatisticsContainer';

describe('StatisticsContainer', () => {
  it('should load the plans of physicists for the whole period first', async () => {
    const onRequest = vi.fn();
    renderStatistics([
      mockGetPlanStatistics({
        result: mockPlanStatistics({
          rows: [
            {
              jmeno: 'Novák Jan',
              technikyCounts: { VMAT: 3 },
              nevyplneno: 1,
              celkem: 4,
            },
          ],
        }),
        onRequest,
      }),
    ]);

    expect(
      await screen.findByRole('table', { name: 'Plány fyziků podle techniky' })
    ).toBeVisible();
    expect(screen.getByRole('cell', { name: 'Novák Jan' })).toBeVisible();
    expect(onRequest).toHaveBeenCalledWith({
      query: { typ: 'Fyzici' },
      body: undefined,
    });
  });

  it('should explain that the plans could not be loaded', async () => {
    renderStatistics([mockGetPlanStatistics({ status: 500 })]);

    expect(
      await screen.findByText('Chyba při načítání statistik')
    ).toBeVisible();
  });

  describe('when the user switches to doctors', () => {
    it('should load the plans of doctors', async () => {
      const onRequest = vi.fn();
      renderStatistics([
        mockGetPlanStatistics(),
        mockGetPlanStatistics({
          result: mockPlanStatistics({
            rows: [
              {
                jmeno: 'Dvořák Karel',
                technikyCounts: { VMAT: 2 },
                nevyplneno: 0,
                celkem: 2,
              },
            ],
          }),
          onRequest,
        }),
      ]);
      await screen.findByRole('cell', { name: 'Novák Jan' });

      await userEvent.click(screen.getByRole('tab', { name: 'Lékaři' }));

      expect(
        await screen.findByRole('cell', { name: 'Dvořák Karel' })
      ).toBeVisible();
      expect(
        screen.getByRole('table', { name: 'Plány lékařů podle techniky' })
      ).toBeVisible();
      expect(onRequest).toHaveBeenCalledWith({
        query: { typ: 'Lekari' },
        body: undefined,
      });
    });
  });

  describe('when the user switches to the workload of the department', () => {
    it('should load the counts per machine, location, physicist and doctor', async () => {
      const onRequest = vi.fn();
      renderStatistics([
        mockGetPlanStatistics(),
        mockGetStatistics({
          result: mockStatistics({
            pristroje: [{ label: 'TrueBeam 1', count: 12 }],
          }),
          onRequest,
        }),
      ]);
      await screen.findByRole('cell', { name: 'Novák Jan' });

      await userEvent.click(
        screen.getByRole('tab', { name: 'Vytížení pracoviště' })
      );

      expect(
        within(
          await screen.findByRole('table', { name: 'Přístroje (dle kurzů)' })
        ).getByRole('cell', { name: 'TrueBeam 1' })
      ).toBeVisible();
      expect(
        screen.getByRole('table', { name: 'Lokality (dle kurzů)' })
      ).toBeVisible();
      expect(
        screen.getByRole('table', { name: 'Fyzici (dle sérií)' })
      ).toBeVisible();
      expect(
        screen.getByRole('table', { name: 'Lékaři (dle sérií)' })
      ).toBeVisible();
      expect(
        screen.queryByRole('tab', { name: 'Fyzici' })
      ).not.toBeInTheDocument();
      expect(onRequest).toHaveBeenCalledWith({ query: {}, body: undefined });
    });

    it('should explain that the workload could not be loaded', async () => {
      renderStatistics([
        mockGetPlanStatistics(),
        mockGetStatistics({ status: 500 }),
      ]);
      await screen.findByRole('cell', { name: 'Novák Jan' });

      await userEvent.click(
        screen.getByRole('tab', { name: 'Vytížení pracoviště' })
      );

      expect(
        await screen.findByText('Chyba při načítání statistik')
      ).toBeVisible();
    });
  });

  describe('when the user limits the period', () => {
    it('should load the plans of series started in that period', async () => {
      const onRequest = vi.fn();
      renderStatistics([
        mockGetPlanStatistics(),
        mockGetPlanStatistics({ onRequest }),
      ]);
      await screen.findByRole('cell', { name: 'Novák Jan' });

      await userEvent.type(screen.getByLabelText('Zahájení od'), '02.03.2026');
      await userEvent.click(screen.getByLabelText('Zahájení do'));

      await waitFor(() =>
        expect(onRequest).toHaveBeenCalledWith({
          query: { od: '2026-03-02', typ: 'Fyzici' },
          body: undefined,
        })
      );
    });

    it('should keep the period for the workload of the department', async () => {
      const onRequest = vi.fn();
      renderStatistics([
        mockGetPlanStatistics({ maxUsageCount: 2 }),
        mockGetStatistics({ onRequest }),
      ]);
      await screen.findByRole('cell', { name: 'Novák Jan' });
      await userEvent.type(screen.getByLabelText('Zahájení od'), '02.03.2026');
      await userEvent.click(screen.getByLabelText('Zahájení do'));

      await userEvent.click(
        screen.getByRole('tab', { name: 'Vytížení pracoviště' })
      );

      await screen.findByRole('table', { name: 'Přístroje (dle kurzů)' });
      expect(onRequest).toHaveBeenCalledWith({
        query: { zahajeniOd: '2026-03-02' },
        body: undefined,
      });
    });

    it('should load the whole period again when the filter is cleared', async () => {
      const onRequest = vi.fn();
      renderStatistics([
        mockGetPlanStatistics({ maxUsageCount: 2 }),
        mockGetPlanStatistics({ onRequest }),
      ]);
      await screen.findByRole('cell', { name: 'Novák Jan' });
      await userEvent.type(screen.getByLabelText('Zahájení od'), '02.03.2026');
      await userEvent.click(screen.getByLabelText('Zahájení do'));

      await userEvent.click(
        await screen.findByRole('button', { name: 'Zrušit filtr' })
      );

      await waitFor(() =>
        expect(onRequest).toHaveBeenCalledWith({
          query: { typ: 'Fyzici' },
          body: undefined,
        })
      );
      expect(screen.getByLabelText('Zahájení od')).toHaveValue('');
      expect(
        screen.queryByRole('button', { name: 'Zrušit filtr' })
      ).not.toBeInTheDocument();
    });
  });
});

function renderStatistics(mocks: Array<HttpHandler>): void {
  renderWithProviders(<StatisticsContainer />, { mocks });
}
