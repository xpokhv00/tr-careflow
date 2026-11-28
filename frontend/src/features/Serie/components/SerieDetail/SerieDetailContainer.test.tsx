import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import {
  mockGetUzivatele,
  mockUzivatel,
} from '../../../../test/mocks/codebooks';
import { mockKurz } from '../../../../test/mocks/kurz';
import {
  mockArchiveSerie,
  mockGetSerieDetail,
  mockSerieDetail,
  mockUpdateSerie,
} from '../../../../test/mocks/serie';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { mockSerieDetailPageRequests } from '../../test/mocks/serieDetailPage';
import { SerieDetailContainer } from './SerieDetailContainer';

describe('SerieDetailContainer', () => {
  it('should load the series and its courses', async () => {
    const serie = mockSerieDetail({
      serieID: 5,
      name: 'C1',
      pacientFullName: 'Svoboda Petr',
    });
    renderWithProviders(
      <SerieDetailContainer serieId={5} onClose={vi.fn()} />,
      {
        mocks: mockSerieDetailPageRequests({
          serie,
          activeKurzy: [mockKurz({ serieID: 5, name: 'C1.1' })],
        }),
      }
    );

    expect(
      await screen.findByRole('heading', { name: 'C1', level: 3 })
    ).toBeVisible();
    expect(
      await screen.findByRole('textbox', { name: 'Název kurzu C1.1' })
    ).toBeVisible();
  });

  it('should say the series was not found when it cannot be loaded', async () => {
    renderWithProviders(
      <SerieDetailContainer serieId={99} onClose={vi.fn()} />,
      { mocks: [mockGetSerieDetail({ serieId: 99, status: 404 })] }
    );

    expect(await screen.findByText('Série nenalezena')).toBeVisible();
  });

  it('should say the series was not found for an id that is not a number', () => {
    renderWithProviders(
      <SerieDetailContainer serieId={Number.NaN} onClose={vi.fn()} />
    );

    expect(screen.getByText('Série nenalezena')).toBeVisible();
  });

  it('should ask to close when the user closes the detail', async () => {
    const onClose = vi.fn();
    renderWithProviders(
      <SerieDetailContainer serieId={1} onClose={onClose} />,
      { mocks: mockSerieDetailPageRequests() }
    );

    await userEvent.click(
      await screen.findByRole('button', { name: 'Zavřít detail' })
    );

    expect(onClose).toHaveBeenCalledOnce();
  });

  describe('when the user edits the series', () => {
    it('should save the changes, close the dialog and show the updated series', async () => {
      const onRequest = vi.fn();
      const serie = mockSerieDetail({ serieID: 5, name: 'C1' });
      const updated = mockSerieDetail({ serieID: 5, name: 'C1 boost' });
      renderWithProviders(
        <SerieDetailContainer serieId={5} onClose={vi.fn()} />,
        {
          mocks: [
            ...mockSerieDetailPageRequests({ serie }),
            mockGetUzivatele({
              result: [mockUzivatel({ fullName: 'Novák Jan' })],
              maxUsageCount: 2,
            }),
            mockUpdateSerie({ result: updated, onRequest }),
            mockGetSerieDetail({ result: updated }),
          ],
        }
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Upravit' })
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Název' }),
        ' boost'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(
        await screen.findByRole('heading', { name: 'C1 boost', level: 3 })
      ).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: expect.objectContaining({ name: 'C1 boost' }),
      });
    });

    it('should keep the dialog open and show the API message when saving fails', async () => {
      const serie = mockSerieDetail({ serieID: 5, name: 'C1' });
      renderWithProviders(
        <SerieDetailContainer serieId={5} onClose={vi.fn()} />,
        {
          mocks: [
            ...mockSerieDetailPageRequests({ serie }),
            mockGetUzivatele({ maxUsageCount: 2 }),
            mockUpdateSerie({
              serieId: 5,
              status: 400,
              errorBody: { error: 'Série je uzamčena' },
            }),
          ],
        }
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Upravit' })
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Název' }),
        ' boost'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(await screen.findByText('Série je uzamčena')).toBeVisible();
      expect(screen.getByRole('dialog')).toBeVisible();
    });
  });

  describe('when the user archives the series', () => {
    it('should archive it after confirmation and show the new status', async () => {
      const serie = mockSerieDetail({
        serieID: 5,
        name: 'C1',
        pacientFullName: 'Svoboda Petr',
      });
      renderWithProviders(
        <SerieDetailContainer serieId={5} onClose={vi.fn()} />,
        {
          mocks: [
            ...mockSerieDetailPageRequests({ serie }),
            mockArchiveSerie({ serieId: 5 }),
            mockGetSerieDetail({ result: { ...serie, archivovano: true } }),
          ],
        }
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Archivovat' })
      );
      expect(screen.getByRole('dialog')).toHaveTextContent(
        'Archivovat sérii C1 (Svoboda Petr)?'
      );
      await userEvent.click(
        screen.getAllByRole('button', { name: 'Archivovat' })[1]!
      );

      expect(await screen.findByText('Archivováno')).toBeVisible();
      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      );
    });
  });
});
