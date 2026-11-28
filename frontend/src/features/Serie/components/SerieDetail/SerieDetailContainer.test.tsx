import { screen, waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockKurz } from '../../../../test/mocks/kurz';
import {
  mockAcquirePacientEditLock,
  mockPacientEditLockRequests,
  mockPacientLockedBy,
  mockReleasePacientEditLock,
} from '../../../../test/mocks/pacientEditLock';
import {
  mockArchiveSerie,
  mockGetSerieDetail,
  mockRecordSerieStage,
  mockSerieDetail,
  mockUpdateSerie,
  mockWorkflow,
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
    it('should lock the patient, save the changes, close the dialog and release the lock', async () => {
      const onRequest = vi.fn();
      const onRelease = vi.fn();
      const serie = mockSerieDetail({ serieID: 5, pacientID: 7, name: 'C1' });
      const updated = { ...serie, name: 'C1 boost' };
      renderWithProviders(
        <SerieDetailContainer serieId={5} onClose={vi.fn()} />,
        {
          mocks: [
            ...mockSerieDetailPageRequests({ serie }),
            mockAcquirePacientEditLock({ pacientId: 7 }),
            mockGetSerieDetail({ result: serie }),
            mockUpdateSerie({ result: updated, onRequest }),
            mockGetSerieDetail({ result: updated }),
            mockReleasePacientEditLock({ pacientId: 7, onRequest: onRelease }),
          ],
        }
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Upravit' })
      );
      await userEvent.type(
        await screen.findByRole('textbox', { name: 'Název' }),
        ' boost'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(
        await screen.findByRole('heading', { name: 'C1 boost', level: 3 })
      ).toBeVisible();
      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      );
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: {
          name: 'C1 boost',
          ctSimDatum: null,
          note: null,
          preserveFyzikStages: true,
          preserveZakresleni: true,
          preserveZahajeni: true,
        },
      });
      await waitFor(() => expect(onRelease).toHaveBeenCalledOnce());
    });

    it('should edit the series as it is after the patient was locked', async () => {
      const serie = mockSerieDetail({ serieID: 5, pacientID: 7, name: 'C1' });
      renderWithProviders(
        <SerieDetailContainer serieId={5} onClose={vi.fn()} />,
        {
          mocks: [
            ...mockSerieDetailPageRequests({ serie }),
            mockAcquirePacientEditLock({ pacientId: 7 }),
            mockGetSerieDetail({
              result: { ...serie, name: 'C1 boost', note: 'Změněno jinde' },
            }),
          ],
        }
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Upravit' })
      );

      expect(await screen.findByRole('textbox', { name: 'Název' })).toHaveValue(
        'C1 boost'
      );
      expect(screen.getByRole('textbox', { name: 'Poznámka' })).toHaveValue(
        'Změněno jinde'
      );
    });

    it('should release the lock when the user cancels', async () => {
      const onRelease = vi.fn();
      const serie = mockSerieDetail({ serieID: 5, pacientID: 7 });
      renderWithProviders(
        <SerieDetailContainer serieId={5} onClose={vi.fn()} />,
        {
          mocks: [
            ...mockSerieDetailPageRequests({ serie }),
            mockAcquirePacientEditLock({ pacientId: 7 }),
            mockGetSerieDetail({ result: serie }),
            mockReleasePacientEditLock({ pacientId: 7, onRequest: onRelease }),
          ],
        }
      );
      await userEvent.click(
        await screen.findByRole('button', { name: 'Upravit' })
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Zrušit' })
      );

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      await waitFor(() => expect(onRelease).toHaveBeenCalledOnce());
    });

    it('should keep the dialog open and show the API message when saving fails', async () => {
      const serie = mockSerieDetail({ serieID: 5, pacientID: 7, name: 'C1' });
      renderWithProviders(
        <SerieDetailContainer serieId={5} onClose={vi.fn()} />,
        {
          mocks: [
            ...mockSerieDetailPageRequests({ serie }),
            mockAcquirePacientEditLock({ pacientId: 7 }),
            mockGetSerieDetail({ result: serie }),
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
        await screen.findByRole('textbox', { name: 'Název' }),
        ' boost'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(await screen.findByText('Série je uzamčena')).toBeVisible();
      expect(screen.getByRole('dialog')).toBeVisible();
    });

    it('should say who is editing the patient and open nothing when the patient is locked', async () => {
      const serie = mockSerieDetail({ serieID: 5, pacientID: 7 });
      renderWithProviders(
        <SerieDetailContainer serieId={5} onClose={vi.fn()} />,
        {
          mocks: [
            ...mockSerieDetailPageRequests({ serie }),
            mockAcquirePacientEditLock({
              pacientId: 7,
              ...mockPacientLockedBy('Novák Jan'),
            }),
          ],
        }
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Upravit' })
      );

      expect(
        await screen.findByText('Pacienta právě upravuje Novák Jan.')
      ).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByRole('button', { name: 'Upravit' })).toBeEnabled();
    });

    it('should release the lock and explain the problem when the series cannot be refreshed', async () => {
      const onRelease = vi.fn();
      const serie = mockSerieDetail({ serieID: 5, pacientID: 7 });
      renderWithProviders(
        <SerieDetailContainer serieId={5} onClose={vi.fn()} />,
        {
          mocks: [
            ...mockSerieDetailPageRequests({ serie }),
            mockAcquirePacientEditLock({ pacientId: 7 }),
            mockGetSerieDetail({ serieId: 5, status: 500 }),
            mockReleasePacientEditLock({ pacientId: 7, onRequest: onRelease }),
          ],
        }
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Upravit' })
      );

      expect(await screen.findByText('Chyba při načítání dat')).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      await waitFor(() => expect(onRelease).toHaveBeenCalledOnce());
    });

    it('should close the dialog and say who is editing the patient when the lock is lost while saving', async () => {
      const serie = mockSerieDetail({ serieID: 5, pacientID: 7 });
      renderWithProviders(
        <SerieDetailContainer serieId={5} onClose={vi.fn()} />,
        {
          mocks: [
            ...mockSerieDetailPageRequests({ serie }),
            mockAcquirePacientEditLock({ pacientId: 7 }),
            mockGetSerieDetail({ result: serie }),
            mockUpdateSerie({
              serieId: 5,
              ...mockPacientLockedBy('Horáková Eva'),
            }),
          ],
        }
      );
      await userEvent.click(
        await screen.findByRole('button', { name: 'Upravit' })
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

  describe('when the user archives the series', () => {
    it('should lock the patient, archive it after confirmation and show the new status', async () => {
      const onRelease = vi.fn();
      const serie = mockSerieDetail({
        serieID: 5,
        pacientID: 7,
        name: 'C1',
        pacientFullName: 'Svoboda Petr',
      });
      renderWithProviders(
        <SerieDetailContainer serieId={5} onClose={vi.fn()} />,
        {
          mocks: [
            ...mockSerieDetailPageRequests({ serie }),
            mockAcquirePacientEditLock({ pacientId: 7 }),
            mockArchiveSerie({ serieId: 5 }),
            mockGetSerieDetail({ result: { ...serie, archivovano: true } }),
            mockReleasePacientEditLock({ pacientId: 7, onRequest: onRelease }),
          ],
        }
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Archivovat' })
      );
      expect(await screen.findByRole('dialog')).toHaveTextContent(
        'Archivovat sérii C1 (Svoboda Petr)?'
      );
      await userEvent.click(
        screen.getAllByRole('button', { name: 'Archivovat' })[1]!
      );

      expect(await screen.findByText('Archivováno')).toBeVisible();
      await waitFor(() =>
        expect(screen.queryByRole('dialog')).not.toBeInTheDocument()
      );
      await waitFor(() => expect(onRelease).toHaveBeenCalledOnce());
    });

    it('should say who is editing the patient and ask nothing when the patient is locked', async () => {
      const serie = mockSerieDetail({ serieID: 5, pacientID: 7 });
      renderWithProviders(
        <SerieDetailContainer serieId={5} onClose={vi.fn()} />,
        {
          mocks: [
            ...mockSerieDetailPageRequests({ serie }),
            mockAcquirePacientEditLock({
              pacientId: 7,
              ...mockPacientLockedBy('Novák Jan'),
            }),
          ],
        }
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Archivovat' })
      );

      expect(
        await screen.findByText('Pacienta právě upravuje Novák Jan.')
      ).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });

  describe('when the user records a workflow stage', () => {
    it('should record it under the lock of the patient and show the new state of the workflow', async () => {
      const serie = mockSerieDetail({ serieID: 5, pacientID: 7 });
      const started = {
        ...serie,
        zahajeniDatum: '2026-03-20',
        workflow: mockWorkflow({
          stepZahajeni: {
            done: true,
            datum: '2026-03-20',
            uzivatel: { uzivatelID: 1, fullName: 'Novák Jan', role: 'Fyzik' },
            datumCas: '2026-03-20T09:30:00',
          },
          completedSteps: 1,
        }),
      } satisfies typeof serie;
      renderWithProviders(
        <SerieDetailContainer serieId={5} onClose={vi.fn()} />,
        {
          mocks: [
            ...mockSerieDetailPageRequests({ serie }),
            ...mockPacientEditLockRequests({ pacientId: 7 }),
            mockRecordSerieStage({ serieId: 5, stage: 'Zahajeni' }),
            mockGetSerieDetail({ result: started }),
          ],
        }
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Zaznamenat zahájení' })
      );

      expect(
        await screen.findByText('Novák Jan · 20.03.2026 09:30')
      ).toBeVisible();
      expect(screen.getByText('1/4 kroků')).toBeVisible();
      expect(
        screen.queryByRole('button', { name: 'Zaznamenat zahájení' })
      ).not.toBeInTheDocument();
    });
  });
});
