import { waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { HttpHandler } from 'msw';
import { Route, Routes, useParams } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { mockGetKurzy, mockKurz } from '../../../../test/mocks/kurz';
import {
  mockGetPacientDetail,
  mockPacientDetail,
} from '../../../../test/mocks/pacient';
import {
  mockAcquirePacientEditLock,
  mockPacientLockedBy,
  mockReleasePacientEditLock,
} from '../../../../test/mocks/pacientEditLock';
import {
  mockCreateSerie,
  mockSerieDetail,
  mockSerieListItem,
} from '../../../../test/mocks/serie';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { screen, within } from '../../../../test/ui5/screen';
import { PacientDetailContainer } from './PacientDetailContainer';

describe('PacientDetailContainer', () => {
  it('should load the patient with their series', async () => {
    renderDetail(4, [
      mockGetPacientDetail({
        result: mockPacientDetail({
          pacientID: 4,
          fullName: 'Svoboda Petr',
          serie: [mockSerieListItem({ serieID: 5, name: 'C1' })],
        }),
      }),
    ]);

    expect(screen.getByRole('status', { name: 'Načítání…' })).toBeVisible();
    expect(
      await screen.findByRole('heading', { name: 'Svoboda Petr', level: 2 })
    ).toBeVisible();
    expect(
      screen.getByRole('link', { name: 'Otevřít detail série C1' })
    ).toBeVisible();
  });

  it('should say the patient was not found when the patient cannot be loaded', async () => {
    renderDetail(99, [mockGetPacientDetail({ pacientId: 99, status: 404 })]);

    expect(await screen.findByText('Pacient nenalezen')).toBeVisible();
  });

  it('should say the patient was not found for an id that is not a number', async () => {
    renderDetail(Number.NaN, []);

    expect(await screen.findByText('Pacient nenalezen')).toBeVisible();
  });

  it('should ask to close when the user closes the detail', async () => {
    const onClose = vi.fn();
    renderDetail(1, [mockGetPacientDetail()], onClose);

    await userEvent.click(
      await screen.findByRole('button', { name: 'Zavřít detail' })
    );

    expect(onClose).toHaveBeenCalledOnce();
  });

  describe('when the user expands a series', () => {
    const pacient = mockPacientDetail({
      pacientID: 4,
      serie: [
        mockSerieListItem({ serieID: 5, name: 'C1' }),
        mockSerieListItem({ serieID: 6, name: 'C2' }),
      ],
    });

    it('should load and show its active courses', async () => {
      renderDetail(4, [
        mockGetPacientDetail({ result: pacient }),
        mockGetKurzy({
          serieId: 5,
          archived: false,
          result: [
            mockKurz({ serieID: 5, name: 'C1.1', technikaName: 'VMAT' }),
          ],
        }),
      ]);

      await userEvent.click(
        await screen.findByRole('button', { name: 'Zobrazit kurzy série C1' })
      );

      const kurzy = await screen.findByRole('grid', {
        name: 'Kurzy série C1',
      });
      expect(within(kurzy).getByText('C1.1')).toBeVisible();
      expect(within(kurzy).getByText('VMAT')).toBeVisible();
    });

    it('should hide the courses when the user collapses the series', async () => {
      renderDetail(4, [
        mockGetPacientDetail({ result: pacient }),
        mockGetKurzy({ serieId: 5, archived: false }),
      ]);
      await userEvent.click(
        await screen.findByRole('button', { name: 'Zobrazit kurzy série C1' })
      );
      await screen.findByRole('grid', { name: 'Kurzy série C1' });

      await userEvent.click(
        screen.getByRole('button', { name: 'Skrýt kurzy série C1' })
      );

      expect(
        screen.queryByRole('grid', { name: 'Kurzy série C1' })
      ).not.toBeInTheDocument();
    });

    it('should show the courses of one series at a time', async () => {
      renderDetail(4, [
        mockGetPacientDetail({ result: pacient }),
        mockGetKurzy({ serieId: 5, archived: false }),
        mockGetKurzy({
          serieId: 6,
          archived: false,
          result: [mockKurz({ serieID: 6, name: 'C2.1' })],
        }),
      ]);
      await userEvent.click(
        await screen.findByRole('button', { name: 'Zobrazit kurzy série C1' })
      );
      await screen.findByRole('grid', { name: 'Kurzy série C1' });

      await userEvent.click(
        screen.getByRole('button', { name: 'Zobrazit kurzy série C2' })
      );

      expect(
        await screen.findByRole('grid', { name: 'Kurzy série C2' })
      ).toBeVisible();
      expect(
        screen.queryByRole('grid', { name: 'Kurzy série C1' })
      ).not.toBeInTheDocument();
    });

    it('should explain that the courses could not be loaded', async () => {
      renderDetail(4, [
        mockGetPacientDetail({ result: pacient }),
        mockGetKurzy({ serieId: 5, archived: false, status: 500 }),
      ]);

      await userEvent.click(
        await screen.findByRole('button', { name: 'Zobrazit kurzy série C1' })
      );

      expect(await screen.findByText('Chyba při načítání dat')).toBeVisible();
    });
  });

  describe('when the user creates a series', () => {
    it('should lock the patient, suggest the next name, save the series and open its detail', async () => {
      const onRequest = vi.fn();
      const onRelease = vi.fn();
      const existing = mockSerieListItem({
        serieID: 8,
        pacientID: 4,
        name: 'C1',
      });
      const pacient = mockPacientDetail({ pacientID: 4, serie: [] });
      const refreshed = { ...pacient, serie: [existing] };
      const created = mockSerieDetail({ serieID: 9, pacientID: 4, name: 'C2' });
      renderDetail(4, [
        mockGetPacientDetail({ result: pacient }),
        mockAcquirePacientEditLock({ pacientId: 4 }),
        mockGetPacientDetail({ result: refreshed }),
        mockCreateSerie({ result: created, onRequest }),
        mockGetPacientDetail({
          result: { ...pacient, serie: [existing, created] },
        }),
        mockReleasePacientEditLock({ pacientId: 4, onRequest: onRelease }),
      ]);

      await userEvent.click(
        await screen.findByRole('button', { name: 'Nová série' })
      );
      expect(
        await screen.findByRole('textbox', { name: 'Název série' })
      ).toHaveValue('C2');
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(await screen.findByText('Detail série 9')).toBeVisible();
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: { pacientId: 4, name: 'C2', ctSimDatum: null },
      });
      await waitFor(() => expect(onRelease).toHaveBeenCalledOnce());
    });

    it('should let the user type the name when the patient cannot be refreshed for the suggestion', async () => {
      renderDetail(4, [
        mockGetPacientDetail({
          result: mockPacientDetail({ pacientID: 4, serie: [] }),
        }),
        mockAcquirePacientEditLock({ pacientId: 4 }),
        mockGetPacientDetail({ pacientId: 4, status: 500 }),
      ]);

      await userEvent.click(
        await screen.findByRole('button', { name: 'Nová série' })
      );

      expect(
        await screen.findByText(
          'Návrh názvu se nepodařilo načíst. Název můžete zadat ručně.'
        )
      ).toBeVisible();
      expect(screen.getByRole('textbox', { name: 'Název série' })).toHaveValue(
        ''
      );
    });

    it('should keep the dialog open and show the API message when saving fails', async () => {
      const pacient = mockPacientDetail({ pacientID: 4, serie: [] });
      renderDetail(4, [
        mockGetPacientDetail({ result: pacient }),
        mockAcquirePacientEditLock({ pacientId: 4 }),
        mockGetPacientDetail({ result: pacient }),
        mockCreateSerie({
          status: 400,
          errorBody: {
            type: 'ValidationError',
            errors: { Name: ['Série C1 už u pacienta existuje'] },
          },
        }),
      ]);

      await userEvent.click(
        await screen.findByRole('button', { name: 'Nová série' })
      );
      await userEvent.click(
        await screen.findByRole('button', { name: 'Uložit' })
      );

      expect(
        await screen.findByText('Série C1 už u pacienta existuje')
      ).toBeVisible();
      expect(screen.getByRole('dialog')).toBeVisible();
    });

    it('should close the dialog and release the lock when the user cancels', async () => {
      const onRelease = vi.fn();
      renderDetail(1, [
        mockGetPacientDetail(),
        mockAcquirePacientEditLock({ pacientId: 1 }),
        mockGetPacientDetail(),
        mockReleasePacientEditLock({ pacientId: 1, onRequest: onRelease }),
      ]);

      await userEvent.click(
        await screen.findByRole('button', { name: 'Nová série' })
      );
      await userEvent.click(
        await screen.findByRole('button', { name: 'Zrušit' })
      );

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      await waitFor(() => expect(onRelease).toHaveBeenCalledOnce());
      expect(screen.getByRole('button', { name: 'Nová série' })).toBeEnabled();
    });

    it('should say who is editing the patient and open nothing when the patient is locked', async () => {
      renderDetail(4, [
        mockGetPacientDetail({
          result: mockPacientDetail({ pacientID: 4, serie: [] }),
        }),
        mockAcquirePacientEditLock({
          pacientId: 4,
          ...mockPacientLockedBy('Novák Jan'),
        }),
      ]);

      await userEvent.click(
        await screen.findByRole('button', { name: 'Nová série' })
      );

      expect(
        await screen.findByText('Pacienta právě upravuje Novák Jan.')
      ).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('should close the dialog and say who is editing the patient when the lock is lost while saving', async () => {
      const pacient = mockPacientDetail({ pacientID: 4, serie: [] });
      renderDetail(4, [
        mockGetPacientDetail({ result: pacient }),
        mockAcquirePacientEditLock({ pacientId: 4 }),
        mockGetPacientDetail({ result: pacient }),
        mockCreateSerie(mockPacientLockedBy('Horáková Eva')),
      ]);
      await userEvent.click(
        await screen.findByRole('button', { name: 'Nová série' })
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Uložit' })
      );

      expect(
        await screen.findByText('Pacienta právě upravuje Horáková Eva.')
      ).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });
});

const SerieDetailStub: React.FC = () => {
  const { id } = useParams();

  return <p>Detail série {id}</p>;
};

function renderDetail(
  pacientId: number,
  mocks: Array<HttpHandler>,
  onClose: () => void = vi.fn()
): void {
  renderWithProviders(
    <Routes>
      <Route
        path="/pacienti/:id"
        element={
          <PacientDetailContainer pacientId={pacientId} onClose={onClose} />
        }
      />
      <Route path="/serie/:id" element={<SerieDetailStub />} />
    </Routes>,
    { route: '/pacienti/4', mocks }
  );
}
