import userEvent from '@testing-library/user-event';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import {
  mockGetPacientDetail,
  mockPacientDetail,
} from '../../test/mocks/pacient';
import { mockPagedResult } from '../../test/mocks/paging';
import { mockSerieListItem } from '../../test/mocks/serie';
import { renderWithProviders } from '../../test/renderWithProviders';
import { getTableRows, isNavigatedRow } from '../../test/ui5/interactions';
import { screen } from '../../test/ui5/screen';
import { PacientDetailPane } from './PacientDetailPane';
import { PacientPage } from './PacientPage';
import { mockPacientListRequests } from './test/mocks/pacientPage';

describe('PacientPage', () => {
  const serie = mockSerieListItem({
    serieID: 5,
    pacientID: 4,
    pacientFullName: 'Svoboda Petr',
    rodneCislo: '8001011234',
  });
  const list = mockPagedResult([serie]);
  const pacient = mockPacientDetail({
    pacientID: 4,
    fullName: 'Svoboda Petr',
    rodneCislo: '8001011234',
    serie: [serie],
  });

  it('should show only the list of patients on /pacienti', async () => {
    renderWithProviders(<PacientRoutes />, {
      route: '/pacienti',
      mocks: mockPacientListRequests(list),
    });

    expect(await screen.findByText('8001011234')).toBeVisible();
    expect(
      screen.getByRole('heading', { name: 'Pacienti', level: 1 })
    ).toBeVisible();
    expect(
      screen.queryByRole('button', { name: 'Zavřít detail' })
    ).not.toBeInTheDocument();
  });

  it('should show the detail next to the list on /pacienti/:id and mark the row of the patient', async () => {
    renderWithProviders(<PacientRoutes />, {
      route: '/pacienti/4',
      mocks: [
        ...mockPacientListRequests(list),
        mockGetPacientDetail({ result: pacient }),
      ],
    });

    expect(
      await screen.findByRole('heading', { name: 'Svoboda Petr', level: 2 })
    ).toBeVisible();
    expect(
      getTableRows(await screen.findByRole('grid', { name: 'Pacienti' })).map(
        isNavigatedRow
      )
    ).toEqual([true]);
  });

  describe('when the user opens a patient from the list', () => {
    it('should show the detail of the patient', async () => {
      renderWithProviders(<PacientRoutes />, {
        route: '/pacienti',
        mocks: [
          ...mockPacientListRequests(list),
          mockGetPacientDetail({ result: pacient }),
        ],
      });

      await userEvent.click(await screen.findByText('8001011234'));

      expect(
        await screen.findByRole('heading', { name: 'Svoboda Petr', level: 2 })
      ).toBeVisible();
      expect(screen.getByText('RČ: 8001011234')).toBeVisible();
    });

    it('should show the detail when the user follows the link of the surname', async () => {
      renderWithProviders(<PacientRoutes />, {
        route: '/pacienti',
        mocks: [
          ...mockPacientListRequests(list),
          mockGetPacientDetail({ result: pacient }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('link', {
          name: 'Otevřít detail pacienta Svoboda Petr',
        })
      );

      expect(
        await screen.findByRole('heading', { name: 'Svoboda Petr', level: 2 })
      ).toBeVisible();
    });
  });

  describe('when the user closes the detail', () => {
    it('should return to the list alone', async () => {
      renderWithProviders(<PacientRoutes />, {
        route: '/pacienti/4',
        mocks: [
          ...mockPacientListRequests(list),
          mockGetPacientDetail({ result: pacient }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Zavřít detail' })
      );

      expect(
        screen.queryByRole('heading', { name: 'Svoboda Petr', level: 2 })
      ).not.toBeInTheDocument();
      expect(screen.getByText('8001011234')).toBeVisible();
    });
  });

  describe('when the user follows the breadcrumb of the list', () => {
    it('should return to the list alone', async () => {
      renderWithProviders(<PacientRoutes />, {
        route: '/pacienti/4',
        mocks: [
          ...mockPacientListRequests(list),
          mockGetPacientDetail({ result: pacient }),
        ],
      });

      await userEvent.click(
        await screen.findByRole('link', { name: 'Pacienti 1 z 2' })
      );

      expect(
        screen.queryByRole('heading', { name: 'Svoboda Petr', level: 2 })
      ).not.toBeInTheDocument();
      expect(screen.getByText('8001011234')).toBeVisible();
    });
  });
});

const PacientRoutes: React.FC = () => (
  <Routes>
    <Route path="/pacienti" element={<PacientPage />}>
      <Route path="/pacienti/:id" element={<PacientDetailPane />} />
    </Route>
  </Routes>
);
