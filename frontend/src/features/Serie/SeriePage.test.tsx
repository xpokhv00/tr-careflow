import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { mockGetUzivatele } from '../../test/mocks/codebooks';
import { mockPagedResult } from '../../test/mocks/paging';
import {
  mockGetSerieList,
  mockSerieDetail,
  mockSerieListItem,
} from '../../test/mocks/serie';
import { renderWithProviders } from '../../test/renderWithProviders';
import { SerieDetailPane } from './SerieDetailPane';
import { SeriePage } from './SeriePage';
import { mockSerieDetailPageRequests } from './test/mocks/serieDetailPage';

describe('SeriePage', () => {
  const list = mockPagedResult([
    mockSerieListItem({ serieID: 5, name: 'C1', rodneCislo: '800101/1234' }),
  ]);

  it('should show only the list of series on /serie', async () => {
    renderWithProviders(<SerieRoutes />, {
      route: '/serie',
      mocks: [mockGetSerieList({ result: list }), mockGetUzivatele()],
    });

    expect(await screen.findByText('800101/1234')).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Zavřít detail' })
    ).not.toBeInTheDocument();
  });

  it('should show the detail next to the list on /serie/:id and highlight its row', async () => {
    renderWithProviders(<SerieRoutes />, {
      route: '/serie/5',
      mocks: [
        mockGetSerieList({ result: list }),
        mockGetUzivatele(),
        ...mockSerieDetailPageRequests({
          serie: mockSerieDetail({ serieID: 5, name: 'C1' }),
        }),
      ],
    });

    expect(
      await screen.findByRole('heading', { name: 'C1', level: 3 })
    ).toBeVisible();
    expect((await screen.findByText('800101/1234')).closest('tr')).toHaveClass(
      'cds--data-table--selected'
    );
  });

  describe('when the user opens a series from the list', () => {
    it('should show its detail', async () => {
      renderWithProviders(<SerieRoutes />, {
        route: '/serie',
        mocks: [
          mockGetSerieList({ result: list }),
          mockGetUzivatele(),
          ...mockSerieDetailPageRequests({
            serie: mockSerieDetail({ serieID: 5, name: 'C1' }),
          }),
        ],
      });

      await userEvent.click(await screen.findByText('800101/1234'));

      expect(
        await screen.findByRole('heading', { name: 'C1', level: 3 })
      ).toBeVisible();
    });
  });

  describe('when the user closes the detail', () => {
    it('should return to the list alone', async () => {
      renderWithProviders(<SerieRoutes />, {
        route: '/serie/5',
        mocks: [
          mockGetSerieList({ result: list }),
          mockGetUzivatele(),
          ...mockSerieDetailPageRequests({
            serie: mockSerieDetail({ serieID: 5, name: 'C1' }),
          }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Zavřít detail' })
      );

      expect(
        screen.queryByRole('heading', { name: 'C1', level: 3 })
      ).not.toBeInTheDocument();
      expect(screen.getByText('800101/1234')).toBeVisible();
    });
  });
});

const SerieRoutes: React.FC = () => (
  <Routes>
    <Route path="/serie" element={<SeriePage />}>
      <Route path="/serie/:id" element={<SerieDetailPane />} />
    </Route>
  </Routes>
);
