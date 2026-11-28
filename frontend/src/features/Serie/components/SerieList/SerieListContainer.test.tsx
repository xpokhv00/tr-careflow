import { screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { HttpHandler } from 'msw';
import { Route, Routes } from 'react-router';
import { afterEach, describe, expect, it, vi } from 'vitest';
import {
  mockGetUzivatele,
  mockUzivatel,
} from '../../../../test/mocks/codebooks';
import { mockDownloadSerieExport } from '../../../../test/mocks/exports';
import {
  mockGetPacientDetail,
  mockGetPacienti,
  mockPacient,
  mockPacientDetail,
} from '../../../../test/mocks/pacient';
import {
  mockAcquirePacientEditLock,
  mockPacientEditLockRequests,
  mockPacientLockedBy,
  mockReleasePacientEditLock,
} from '../../../../test/mocks/pacientEditLock';
import { mockPagedResult } from '../../../../test/mocks/paging';
import {
  mockArchiveSerie,
  mockCreateSerie,
  mockGetSerieList,
  mockRestoreSerie,
  mockSerieDetail,
  mockSerieListItem,
} from '../../../../test/mocks/serie';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { SerieListContainer } from './SerieListContainer';

const DEFAULT_QUERY = { page: '1', pageSize: '20', archivovano: 'false' };

describe('SerieListContainer', () => {
  afterEach(() => {
    vi.restoreAllMocks();
  });

  it('should load the first page of active series', async () => {
    const onRequest = vi.fn();
    renderList([
      mockGetSerieList({
        result: mockPagedResult(
          [mockSerieListItem({ pacientFullName: 'Svoboda Petr' })],
          { totalCount: 41 }
        ),
        onRequest,
      }),
    ]);

    expect(await screen.findByText('Svoboda Petr')).toBeVisible();
    expect(screen.getByText('41 záznamů')).toBeVisible();
    expect(screen.getByText('1–20 z 41 záznamů')).toBeVisible();
    expect(onRequest).toHaveBeenCalledWith({
      query: DEFAULT_QUERY,
      body: undefined,
    });
  });

  it('should offer the physicists in the user filters', async () => {
    renderList([mockGetSerieList()]);

    expect(
      await within(
        screen.getByRole('combobox', { name: 'Fyzik stažení' })
      ).findByRole('option', { name: 'Novák Jan' })
    ).toBeVisible();
  });

  it('should explain that the series could not be loaded', async () => {
    renderList([mockGetSerieList({ status: 500 })]);

    expect(await screen.findByText('Chyba při načítání dat')).toBeVisible();
  });

  describe('when the user changes a filter', () => {
    it('should load the first page with that filter', async () => {
      const onRequest = vi.fn();
      renderList([
        mockGetSerieList(),
        mockGetSerieList({
          result: mockPagedResult([
            mockSerieListItem({
              pacientFullName: 'Černá Eva',
              archivovano: true,
            }),
          ]),
          onRequest,
        }),
      ]);
      await screen.findByText('Svoboda Petr');

      await userEvent.selectOptions(
        screen.getByRole('combobox', { name: 'Stav' }),
        'Archivované'
      );

      expect(await screen.findByText('Černá Eva')).toBeVisible();
      expect(onRequest).toHaveBeenCalledWith({
        query: { page: '1', pageSize: '20', archivovano: 'true' },
        body: undefined,
      });
    });

    it('should search while the user types', async () => {
      const onRequest = vi.fn();
      renderList([
        mockGetSerieList(),
        mockGetSerieList({ result: mockPagedResult([]), onRequest }),
      ]);
      await screen.findByText('Svoboda Petr');

      await userEvent.type(
        screen.getByRole('searchbox', { name: 'Hledat' }),
        'X'
      );

      expect(await screen.findByText('Žádné série')).toBeVisible();
      expect(onRequest).toHaveBeenCalledWith({
        query: { ...DEFAULT_QUERY, search: 'X' },
        body: undefined,
      });
    });

    it('should apply a quick filter', async () => {
      const onRequest = vi.fn();
      renderList([
        mockGetSerieList(),
        mockGetSerieList({ result: mockPagedResult([]), onRequest }),
      ]);
      await screen.findByText('Svoboda Petr');

      await userEvent.click(
        screen.getByRole('button', { name: 'K plánování' })
      );

      await screen.findByText('Žádné série');
      expect(onRequest).toHaveBeenCalledWith({
        query: { ...DEFAULT_QUERY, kPlanovani: 'true' },
        body: undefined,
      });
    });
  });

  describe('when the user goes to the next page', () => {
    it('should load that page', async () => {
      const onRequest = vi.fn();
      renderList([
        mockGetSerieList({
          result: mockPagedResult([mockSerieListItem()], { totalCount: 41 }),
        }),
        mockGetSerieList({
          result: mockPagedResult(
            [mockSerieListItem({ pacientFullName: 'Černá Eva' })],
            { totalCount: 41, page: 2 }
          ),
          onRequest,
        }),
      ]);
      await screen.findByText('Svoboda Petr');

      await userEvent.click(
        screen.getByRole('button', { name: 'Další stránka' })
      );

      expect(await screen.findByText('Černá Eva')).toBeVisible();
      expect(onRequest).toHaveBeenCalledWith({
        query: { ...DEFAULT_QUERY, page: '2' },
        body: undefined,
      });
    });
  });

  describe('when the user archives a series', () => {
    it('should lock the patient, ask for confirmation, archive the series and reload the list', async () => {
      const onRelease = vi.fn();
      renderList([
        mockGetSerieList({
          result: mockPagedResult([
            mockSerieListItem({
              serieID: 5,
              pacientID: 7,
              name: 'C1',
              pacientFullName: 'Svoboda Petr',
            }),
          ]),
        }),
        mockAcquirePacientEditLock({ pacientId: 7 }),
        mockArchiveSerie({ serieId: 5 }),
        mockGetSerieList({ result: mockPagedResult([]) }),
        mockReleasePacientEditLock({ pacientId: 7, onRequest: onRelease }),
      ]);

      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Archivovat sérii C1, Svoboda Petr',
        })
      );
      expect(await screen.findByRole('dialog')).toHaveTextContent(
        'Archivovat sérii C1 (Svoboda Petr)?'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Archivovat' }));

      expect(await screen.findByText('Žádné série')).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      await waitFor(() => expect(onRelease).toHaveBeenCalledOnce());
    });

    it('should say who is editing the patient and ask nothing when the patient is locked', async () => {
      renderList([
        mockGetSerieList({
          result: mockPagedResult([
            mockSerieListItem({
              serieID: 5,
              pacientID: 7,
              name: 'C1',
              pacientFullName: 'Svoboda Petr',
            }),
          ]),
        }),
        mockAcquirePacientEditLock({
          pacientId: 7,
          ...mockPacientLockedBy('Novák Jan'),
        }),
      ]);

      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Archivovat sérii C1, Svoboda Petr',
        })
      );

      expect(
        await screen.findByText('Pacienta právě upravuje Novák Jan.')
      ).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });

    it('should keep the series and release the lock when the user cancels the confirmation', async () => {
      const onRelease = vi.fn();
      renderList([
        mockGetSerieList({
          result: mockPagedResult([
            mockSerieListItem({
              pacientID: 7,
              name: 'C1',
              pacientFullName: 'Svoboda Petr',
            }),
          ]),
        }),
        mockAcquirePacientEditLock({ pacientId: 7 }),
        mockReleasePacientEditLock({ pacientId: 7, onRequest: onRelease }),
      ]);

      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Archivovat sérii C1, Svoboda Petr',
        })
      );
      await userEvent.click(
        await screen.findByRole('button', { name: 'Zrušit' })
      );

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      expect(screen.getByText('Svoboda Petr')).toBeVisible();
      await waitFor(() => expect(onRelease).toHaveBeenCalledOnce());
    });

    it('should explain that archiving failed and keep the confirmation open', async () => {
      renderList([
        mockGetSerieList({
          result: mockPagedResult([
            mockSerieListItem({
              serieID: 5,
              name: 'C1',
              pacientFullName: 'Svoboda Petr',
            }),
          ]),
        }),
        mockAcquirePacientEditLock(),
        mockArchiveSerie({ serieId: 5, status: 500 }),
      ]);

      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Archivovat sérii C1, Svoboda Petr',
        })
      );
      await userEvent.click(
        await screen.findByRole('button', { name: 'Archivovat' })
      );

      expect(await screen.findByText('Změna stavu se nezdařila')).toBeVisible();
    });

    describe('and it was the only series on a later page', () => {
      it('should return to the previous page', async () => {
        const onRequest = vi.fn();
        const firstPage = mockPagedResult(
          [mockSerieListItem({ serieID: 1, pacientFullName: 'Černá Eva' })],
          { totalCount: 21 }
        );
        renderList([
          mockGetSerieList({ result: firstPage }),
          mockGetSerieList({
            result: mockPagedResult(
              [
                mockSerieListItem({
                  serieID: 21,
                  name: 'C9',
                  pacientFullName: 'Svoboda Petr',
                }),
              ],
              { totalCount: 21, page: 2 }
            ),
          }),
          ...mockPacientEditLockRequests(),
          mockArchiveSerie({ serieId: 21 }),
          mockGetSerieList({ result: firstPage, onRequest, maxUsageCount: 2 }),
        ]);
        await screen.findByText('Černá Eva');
        await userEvent.click(
          screen.getByRole('button', { name: 'Další stránka' })
        );

        await userEvent.click(
          await screen.findByRole('button', {
            name: 'Archivovat sérii C9, Svoboda Petr',
          })
        );
        await userEvent.click(
          await screen.findByRole('button', { name: 'Archivovat' })
        );

        expect(await screen.findByText('Černá Eva')).toBeVisible();
        await waitFor(() =>
          expect(onRequest).toHaveBeenLastCalledWith({
            query: DEFAULT_QUERY,
            body: undefined,
          })
        );
      });
    });
  });

  describe('when the user restores an archived series', () => {
    it('should restore it after confirmation', async () => {
      const onRequest = vi.fn();
      renderList([
        mockGetSerieList(),
        mockGetSerieList({
          result: mockPagedResult([
            mockSerieListItem({
              serieID: 5,
              name: 'C1',
              pacientFullName: 'Černá Eva',
              archivovano: true,
            }),
          ]),
        }),
        ...mockPacientEditLockRequests(),
        mockRestoreSerie({ serieId: 5, onRequest }),
        mockGetSerieList({ result: mockPagedResult([]), maxUsageCount: 2 }),
      ]);
      await screen.findByText('Svoboda Petr');
      await userEvent.selectOptions(
        screen.getByRole('combobox', { name: 'Stav' }),
        'Archivované'
      );

      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Obnovit sérii C1, Černá Eva',
        })
      );
      await userEvent.click(
        await screen.findByRole('button', { name: 'Obnovit' })
      );

      expect(await screen.findByText('Žádné série')).toBeVisible();
      expect(onRequest).toHaveBeenCalledOnce();
    });
  });

  describe('when the user opens a series', () => {
    it('should navigate to its detail', async () => {
      renderList([
        mockGetSerieList({
          result: mockPagedResult([
            mockSerieListItem({ serieID: 7, rodneCislo: '800101/1234' }),
          ]),
        }),
      ]);

      await userEvent.click(await screen.findByText('800101/1234'));

      expect(screen.getByText('Detail série')).toBeVisible();
    });
  });

  describe('when the user creates a series', () => {
    it('should lock the chosen patient, suggest the next name, save the series and open its detail', async () => {
      const onRequest = vi.fn();
      renderList([
        mockGetSerieList(),
        mockGetPacienti({
          result: mockPagedResult([
            mockPacient({ pacientID: 4, fullName: 'Černá Eva' }),
          ]),
        }),
        mockAcquirePacientEditLock({ pacientId: 4 }),
        mockGetPacientDetail({
          result: mockPacientDetail({
            pacientID: 4,
            serie: [
              mockSerieListItem({ serieID: 7, pacientID: 4, name: 'C1' }),
              mockSerieListItem({ serieID: 8, pacientID: 4, name: 'C2' }),
            ],
          }),
        }),
        mockCreateSerie({
          result: mockSerieDetail({ serieID: 9, pacientID: 4, name: 'C3' }),
          onRequest,
        }),
        mockGetSerieList(),
        mockGetPacientDetail({ pacientId: 4 }),
        mockReleasePacientEditLock({ pacientId: 4 }),
      ]);
      await screen.findByText('Svoboda Petr');

      await userEvent.click(screen.getByRole('button', { name: 'Nová série' }));
      expect(
        screen.getByRole('textbox', { name: 'Název série' })
      ).toBeDisabled();
      await userEvent.click(screen.getByRole('combobox', { name: 'Pacient' }));
      await userEvent.click(
        await screen.findByRole('option', { name: 'Černá Eva' })
      );
      await waitFor(() =>
        expect(
          screen.getByRole('textbox', { name: 'Název série' })
        ).toHaveValue('C3')
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(await screen.findByText('Detail série')).toBeVisible();
      expect(
        screen.queryByRole('textbox', { name: 'Název série' })
      ).not.toBeInTheDocument();
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: { pacientId: 4, name: 'C3', ctSimDatum: null },
      });
    });

    it('should let the user type the name when the suggestion cannot be loaded', async () => {
      renderList([
        mockGetSerieList(),
        mockGetPacienti({
          result: mockPagedResult([
            mockPacient({ pacientID: 4, fullName: 'Černá Eva' }),
          ]),
        }),
        mockAcquirePacientEditLock({ pacientId: 4 }),
        mockGetPacientDetail({ pacientId: 4, status: 500 }),
      ]);
      await screen.findByText('Svoboda Petr');

      await userEvent.click(screen.getByRole('button', { name: 'Nová série' }));
      await userEvent.click(screen.getByRole('combobox', { name: 'Pacient' }));
      await userEvent.click(
        await screen.findByRole('option', { name: 'Černá Eva' })
      );

      expect(
        await screen.findByText(
          'Návrh názvu se nepodařilo načíst. Název můžete zadat ručně.'
        )
      ).toBeVisible();
      expect(
        screen.getByRole('textbox', { name: 'Název série' })
      ).toBeEnabled();
      expect(screen.getByRole('textbox', { name: 'Název série' })).toHaveValue(
        ''
      );
    });

    it('should say who is editing the patient and take the lock when the user tries again', async () => {
      renderList([
        mockGetSerieList(),
        mockGetPacienti({
          result: mockPagedResult([
            mockPacient({ pacientID: 4, fullName: 'Černá Eva' }),
          ]),
        }),
        mockAcquirePacientEditLock({
          pacientId: 4,
          ...mockPacientLockedBy('Novák Jan'),
        }),
        mockAcquirePacientEditLock({ pacientId: 4 }),
        mockGetPacientDetail({
          result: mockPacientDetail({ pacientID: 4, serie: [] }),
        }),
      ]);
      await screen.findByText('Svoboda Petr');
      await userEvent.click(screen.getByRole('button', { name: 'Nová série' }));
      await userEvent.click(screen.getByRole('combobox', { name: 'Pacient' }));
      await userEvent.click(
        await screen.findByRole('option', { name: 'Černá Eva' })
      );
      expect(
        await screen.findByText('Pacienta právě upravuje Novák Jan.')
      ).toBeVisible();
      expect(
        screen.getByRole('textbox', { name: 'Název série' })
      ).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();

      await userEvent.click(
        screen.getByRole('button', { name: 'Zkusit znovu' })
      );

      await waitFor(() =>
        expect(
          screen.getByRole('textbox', { name: 'Název série' })
        ).toHaveValue('C1')
      );
      expect(
        screen.queryByText('Pacienta právě upravuje Novák Jan.')
      ).not.toBeInTheDocument();
    });

    it('should move the lock to another patient that the user chooses', async () => {
      const onRelease = vi.fn();
      renderList([
        mockGetSerieList(),
        mockGetPacienti({
          result: mockPagedResult([
            mockPacient({ pacientID: 4, fullName: 'Černá Eva' }),
            mockPacient({ pacientID: 6, fullName: 'Dlouhý Jan' }),
          ]),
        }),
        mockAcquirePacientEditLock({ pacientId: 4 }),
        mockGetPacientDetail({
          result: mockPacientDetail({ pacientID: 4, serie: [] }),
        }),
        mockReleasePacientEditLock({ pacientId: 4, onRequest: onRelease }),
        mockAcquirePacientEditLock({ pacientId: 6 }),
        mockGetPacientDetail({
          result: mockPacientDetail({
            pacientID: 6,
            serie: [mockSerieListItem({ pacientID: 6, name: 'C4' })],
          }),
        }),
      ]);
      await screen.findByText('Svoboda Petr');
      await userEvent.click(screen.getByRole('button', { name: 'Nová série' }));
      await userEvent.click(screen.getByRole('combobox', { name: 'Pacient' }));
      await userEvent.click(
        await screen.findByRole('option', { name: 'Černá Eva' })
      );
      await waitFor(() =>
        expect(
          screen.getByRole('textbox', { name: 'Název série' })
        ).toHaveValue('C1')
      );

      await userEvent.click(
        screen.getByRole('button', { name: 'Zrušit výběr' })
      );
      await waitFor(() => expect(onRelease).toHaveBeenCalledOnce());
      expect(
        screen.getByRole('textbox', { name: 'Název série' })
      ).toBeDisabled();
      await userEvent.type(
        screen.getByRole('combobox', { name: 'Pacient' }),
        'Dlou'
      );
      await userEvent.click(
        await screen.findByRole('option', { name: 'Dlouhý Jan' })
      );

      await waitFor(() =>
        expect(
          screen.getByRole('textbox', { name: 'Název série' })
        ).toHaveValue('C5')
      );
      expect(onRelease).toHaveBeenCalledOnce();
    });

    it('should release the lock when the user cancels', async () => {
      const onRelease = vi.fn();
      renderList([
        mockGetSerieList(),
        mockGetPacienti({
          result: mockPagedResult([
            mockPacient({ pacientID: 4, fullName: 'Černá Eva' }),
          ]),
        }),
        mockAcquirePacientEditLock({ pacientId: 4 }),
        mockGetPacientDetail({
          result: mockPacientDetail({ pacientID: 4, serie: [] }),
        }),
        mockReleasePacientEditLock({ pacientId: 4, onRequest: onRelease }),
      ]);
      await screen.findByText('Svoboda Petr');
      await userEvent.click(screen.getByRole('button', { name: 'Nová série' }));
      await userEvent.click(screen.getByRole('combobox', { name: 'Pacient' }));
      await userEvent.click(
        await screen.findByRole('option', { name: 'Černá Eva' })
      );
      await waitFor(() =>
        expect(
          screen.getByRole('textbox', { name: 'Název série' })
        ).toHaveValue('C1')
      );

      await userEvent.click(screen.getByRole('button', { name: 'Zrušit' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
      await waitFor(() => expect(onRelease).toHaveBeenCalledOnce());
    });

    it('should keep the dialog and say who is editing the patient when the lock is lost while saving', async () => {
      renderList([
        mockGetSerieList(),
        mockGetPacienti({
          result: mockPagedResult([
            mockPacient({ pacientID: 4, fullName: 'Černá Eva' }),
          ]),
        }),
        mockAcquirePacientEditLock({ pacientId: 4 }),
        mockGetPacientDetail({
          result: mockPacientDetail({ pacientID: 4, serie: [] }),
        }),
        mockCreateSerie(mockPacientLockedBy('Horáková Eva')),
      ]);
      await screen.findByText('Svoboda Petr');
      await userEvent.click(screen.getByRole('button', { name: 'Nová série' }));
      await userEvent.click(screen.getByRole('combobox', { name: 'Pacient' }));
      await userEvent.click(
        await screen.findByRole('option', { name: 'Černá Eva' })
      );
      await waitFor(() =>
        expect(
          screen.getByRole('textbox', { name: 'Název série' })
        ).toHaveValue('C1')
      );

      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(
        await screen.findByText('Pacienta právě upravuje Horáková Eva.')
      ).toBeVisible();
      expect(
        screen.queryByText('Uložení se nezdařilo')
      ).not.toBeInTheDocument();
      expect(
        screen.getByRole('textbox', { name: 'Název série' })
      ).toBeDisabled();
      expect(
        screen.getByRole('button', { name: 'Zkusit znovu' })
      ).toBeVisible();
    });

    it('should show the validation messages of the API when saving fails', async () => {
      renderList([
        mockGetSerieList(),
        mockGetPacienti({
          result: mockPagedResult([
            mockPacient({ pacientID: 4, fullName: 'Černá Eva' }),
          ]),
        }),
        mockAcquirePacientEditLock({ pacientId: 4 }),
        mockGetPacientDetail({
          result: mockPacientDetail({
            pacientID: 4,
            serie: [mockSerieListItem({ pacientID: 4, name: 'C1' })],
          }),
        }),
        mockCreateSerie({
          status: 400,
          errorBody: {
            type: 'ValidationError',
            errors: { Name: ['Série C2 už u pacienta existuje'] },
          },
        }),
      ]);
      await screen.findByText('Svoboda Petr');

      await userEvent.click(screen.getByRole('button', { name: 'Nová série' }));
      await userEvent.click(screen.getByRole('combobox', { name: 'Pacient' }));
      await userEvent.click(
        await screen.findByRole('option', { name: 'Černá Eva' })
      );
      await waitFor(() =>
        expect(
          screen.getByRole('textbox', { name: 'Název série' })
        ).toHaveValue('C2')
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(await screen.findByText('Uložení se nezdařilo')).toBeVisible();
      expect(screen.getByText('Série C2 už u pacienta existuje')).toBeVisible();
    });
  });

  describe('when the user exports the series', () => {
    it('should download the export as a dated file', async () => {
      const downloadedFileNames: Array<string> = [];
      vi.spyOn(HTMLAnchorElement.prototype, 'click').mockImplementation(
        function (this: HTMLAnchorElement) {
          downloadedFileNames.push(this.download);
        }
      );
      renderList([
        mockGetSerieList(),
        mockDownloadSerieExport({ format: 'xlsx' }),
      ]);
      await screen.findByText('Svoboda Petr');

      await userEvent.click(screen.getByRole('button', { name: 'Export' }));
      await userEvent.click(
        await screen.findByRole('menuitem', { name: 'Export XLSX' })
      );

      await waitFor(() => expect(downloadedFileNames).toHaveLength(1));
      expect(downloadedFileNames[0]).toMatch(
        /^serie-export-\d{4}-\d{2}-\d{2}\.xlsx$/
      );
    });

    it('should explain that the export failed', async () => {
      renderList([
        mockGetSerieList(),
        mockDownloadSerieExport({ format: 'csv', status: 500 }),
      ]);
      await screen.findByText('Svoboda Petr');

      await userEvent.click(screen.getByRole('button', { name: 'Export' }));
      await userEvent.click(
        await screen.findByRole('menuitem', { name: 'Export CSV' })
      );

      expect(await screen.findByText('Export se nezdařil')).toBeVisible();
    });
  });
});

function renderList(mocks: Array<HttpHandler>): void {
  renderWithProviders(
    <Routes>
      <Route
        path="/serie"
        element={<SerieListContainer selectedSerieId={undefined} />}
      />
      <Route path="/serie/:id" element={<p>Detail série</p>} />
    </Routes>,
    {
      route: '/serie',
      mocks: [
        mockGetUzivatele({
          result: [mockUzivatel({ uzivatelID: 3, fullName: 'Novák Jan' })],
        }),
        ...mocks,
      ],
    }
  );
}
