import userEvent from '@testing-library/user-event';
import type { HttpHandler } from 'msw';
import { describe, expect, it, vi } from 'vitest';
import {
  mockGetLuDashboard,
  mockLuDashboard,
} from '../../../../test/mocks/luDashboard';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { clearInput } from '../../../../test/ui5/interactions';
import { screen } from '../../../../test/ui5/screen';
import { LuDashboardContainer } from './LuDashboardContainer';

describe('LuDashboardContainer', () => {
  it('should open on the current day in Prague and load its dashboard', async () => {
    const onRequest = vi.fn();
    renderContainer(new Date('2026-11-10T23:30:00Z'), [
      mockGetLuDashboard({
        result: mockLuDashboard({ date: '2026-11-11' }),
        onRequest,
      }),
    ]);

    expect(
      screen.getByRole('status', { name: 'Načítání přehledu…' })
    ).toBeVisible();
    expect(await screen.findByLabelText('Datum přehledu')).toHaveValue(
      '11.11.2026'
    );
    expect(
      await screen.findByText('Ozáření a zbývající pacienti dne 11.11.2026')
    ).toBeVisible();
    expect(
      await screen.findByRole('grid', { name: 'Provoz ozařovacích přístrojů' })
    ).toBeVisible();
    expect(onRequest).toHaveBeenCalledExactlyOnceWith({
      query: { date: '2026-11-11' },
      body: undefined,
    });
  });

  it.each([
    ['Předchozí den', '2026-11-09', '09.11.2026'],
    ['Následující den', '2026-11-11', '11.11.2026'],
  ])(
    'should load the dashboard of the neighbouring day on "%s"',
    async (name, date, shownDate) => {
      const onRequest = vi.fn();
      renderContainer(new Date('2026-11-10T08:00:00+01:00'), [
        mockGetLuDashboard({ date: '2026-11-10' }),
        mockGetLuDashboard({
          date,
          result: mockLuDashboard({ date }),
          onRequest,
        }),
      ]);
      await screen.findByText('Ozáření a zbývající pacienti dne 10.11.2026');

      await userEvent.click(screen.getByRole('button', { name }));

      expect(
        await screen.findByText(`Ozáření a zbývající pacienti dne ${shownDate}`)
      ).toBeVisible();
      expect(screen.getByLabelText('Datum přehledu')).toHaveValue(shownDate);
      expect(onRequest).toHaveBeenCalledExactlyOnceWith({
        query: { date },
        body: undefined,
      });
    }
  );

  describe('when the user types another day', () => {
    it('should load the dashboard of that day', async () => {
      const onRequest = vi.fn();
      renderContainer(new Date('2026-11-10T08:00:00+01:00'), [
        mockGetLuDashboard({ date: '2026-11-10' }),
        mockGetLuDashboard({
          date: '2026-11-26',
          result: mockLuDashboard({ date: '2026-11-26' }),
          onRequest,
        }),
      ]);
      await screen.findByRole('grid', {
        name: 'Provoz ozařovacích přístrojů',
      });

      await clearInput(screen.getByLabelText('Datum přehledu'));
      await userEvent.type(
        screen.getByLabelText('Datum přehledu'),
        '26.11.2026'
      );
      await userEvent.tab();

      expect(
        await screen.findByText('Ozáření a zbývající pacienti dne 26.11.2026')
      ).toBeVisible();
      expect(onRequest).toHaveBeenCalledExactlyOnceWith({
        query: { date: '2026-11-26' },
        body: undefined,
      });
    });
  });

  describe('when the dashboard cannot be loaded', () => {
    it('should explain it and load the dashboard on another try', async () => {
      renderContainer(new Date('2026-11-10T08:00:00+01:00'), [
        mockGetLuDashboard({ date: '2026-11-10', status: 500 }),
        mockGetLuDashboard({ date: '2026-11-10' }),
      ]);
      expect(
        await screen.findByText('Přehled se nepodařilo načíst.')
      ).toBeVisible();

      await userEvent.click(
        screen.getByRole('button', { name: 'Zkusit znovu' })
      );

      expect(
        await screen.findByRole('grid', {
          name: 'Provoz ozařovacích přístrojů',
        })
      ).toBeVisible();
      expect(
        screen.queryByText('Přehled se nepodařilo načíst.')
      ).not.toBeInTheDocument();
    });

    it('should load another day without the error of the failed one', async () => {
      renderContainer(new Date('2026-11-10T08:00:00+01:00'), [
        mockGetLuDashboard({ date: '2026-11-10', status: 500 }),
        mockGetLuDashboard({
          date: '2026-11-11',
          result: mockLuDashboard({ date: '2026-11-11' }),
        }),
      ]);
      await screen.findByText('Přehled se nepodařilo načíst.');

      await userEvent.click(
        screen.getByRole('button', { name: 'Následující den' })
      );

      expect(
        await screen.findByText('Ozáření a zbývající pacienti dne 11.11.2026')
      ).toBeVisible();
      expect(
        screen.queryByText('Přehled se nepodařilo načíst.')
      ).not.toBeInTheDocument();
    });
  });
});

function renderContainer(today: Date, mocks: Array<HttpHandler>): void {
  renderWithProviders(<LuDashboardContainer today={today} />, { mocks });
}
