import { waitFor } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import type { HttpHandler } from 'msw';
import { Route, Routes, useParams } from 'react-router';
import { describe, expect, it, vi } from 'vitest';
import { mockCreatePacient, mockPacient } from '../../../../test/mocks/pacient';
import {
  mockAcquirePacientEditLock,
  mockPacientEditLockRequests,
  mockPacientLockedBy,
  mockReleasePacientEditLock,
} from '../../../../test/mocks/pacientEditLock';
import { mockPagedResult } from '../../../../test/mocks/paging';
import {
  mockArchiveSerie,
  mockGetSerieList,
  mockRestoreSerie,
  mockSerieListItem,
} from '../../../../test/mocks/serie';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import {
  getOptionNames,
  getText,
  selectOption,
} from '../../../../test/ui5/interactions';
import { screen } from '../../../../test/ui5/screen';
import { mockPacientListUserRequests } from '../../test/mocks/pacientPage';
import { PacientListContainer } from './PacientListContainer';

const DEFAULT_QUERY = { page: '1', pageSize: '25' };

describe('PacientListContainer', () => {
  it('should load the first page of the series of every status', async () => {
    const onRequest = vi.fn();
    renderList([
      mockGetSerieList({
        result: mockPagedResult(
          [mockSerieListItem({ pacientFullName: 'Svoboda Petr' })],
          { totalCount: 41, pageSize: 25 }
        ),
        onRequest,
      }),
    ]);

    expect(screen.getByRole('status', { name: 'Načítání…' })).toBeVisible();
    expect(await screen.findByText('Svoboda')).toBeVisible();
    expect(screen.getByRole('heading', { name: '41 záznamů' })).toBeVisible();
    expect(screen.getByText('Strana 1 z 2 (41 záznamů)')).toBeVisible();
    expect(onRequest).toHaveBeenCalledWith({
      query: DEFAULT_QUERY,
      body: undefined,
    });
  });

  it('should offer the physicists and the doctors in the worker filters', async () => {
    renderList([mockGetSerieList()]);
    await screen.findByText('Svoboda');

    await waitFor(async () =>
      expect(
        await getOptionNames(screen.getByRole('combobox', { name: 'Staženo' }))
      ).toEqual(['— všichni —', 'Novák Jan', 'Malá Jana'])
    );
    expect(
      await getOptionNames(
        screen.getByRole('combobox', { name: 'Plánující lékař' })
      )
    ).toEqual(['— všichni —', 'Dvořák Karel']);
  });

  it('should explain that the patients could not be loaded', async () => {
    renderList([mockGetSerieList({ status: 500 })]);

    expect(await screen.findByText('Chyba při načítání dat')).toBeVisible();
  });

  describe('when the user changes a filter', () => {
    it('should load the first page with the chosen status', async () => {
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
      await screen.findByText('Svoboda');

      await selectOption(
        screen.getByRole('combobox', { name: 'Stav' }),
        'Archivované'
      );

      expect(await screen.findByText('Černá')).toBeVisible();
      expect(onRequest).toHaveBeenCalledWith({
        query: { ...DEFAULT_QUERY, archivovano: 'true' },
        body: undefined,
      });
    });

    it('should load the series contoured by the chosen doctor', async () => {
      const onRequest = vi.fn();
      renderList([
        mockGetSerieList(),
        mockGetSerieList({ result: mockPagedResult([]), onRequest }),
      ]);
      await screen.findByText('Svoboda');

      await userEvent.click(
        screen.getByRole('combobox', { name: 'Plánující lékař' })
      );
      await userEvent.click(
        await screen.findByRole('option', { name: 'Dvořák Karel' })
      );

      expect(await screen.findByText('Žádní pacienti')).toBeVisible();
      expect(onRequest).toHaveBeenCalledWith({
        query: { ...DEFAULT_QUERY, konturaceUzivatelId: '7' },
        body: undefined,
      });
    });

    it('should search while the user types', async () => {
      const onRequest = vi.fn();
      renderList([
        mockGetSerieList(),
        mockGetSerieList({ result: mockPagedResult([]), onRequest }),
      ]);
      await screen.findByText('Svoboda');

      await userEvent.type(
        screen.getByRole('searchbox', { name: 'Hledat' }),
        'X'
      );

      expect(await screen.findByText('Žádní pacienti')).toBeVisible();
      expect(onRequest).toHaveBeenCalledWith({
        query: { ...DEFAULT_QUERY, search: 'X' },
        body: undefined,
      });
    });
  });

  describe('when the user clears the filters', () => {
    it('should load every series again', async () => {
      const onRequest = vi.fn();
      renderList([
        mockGetSerieList(),
        mockGetSerieList({ result: mockPagedResult([]) }),
        mockGetSerieList({
          result: mockPagedResult([
            mockSerieListItem({ pacientFullName: 'Černá Eva' }),
          ]),
          onRequest,
        }),
      ]);
      await screen.findByText('Svoboda');
      await selectOption(
        screen.getByRole('combobox', { name: 'Stav' }),
        'Aktivní'
      );
      await screen.findByText('Žádní pacienti');

      await userEvent.click(
        screen.getByRole('button', { name: 'Zrušit filtry' })
      );

      expect(await screen.findByText('Černá')).toBeVisible();
      expect(onRequest).toHaveBeenCalledWith({
        query: DEFAULT_QUERY,
        body: undefined,
      });
    });
  });

  describe('when the user goes to the next page', () => {
    it('should load that page', async () => {
      const onRequest = vi.fn();
      renderList([
        mockGetSerieList({
          result: mockPagedResult([mockSerieListItem()], {
            totalCount: 41,
            pageSize: 25,
          }),
        }),
        mockGetSerieList({
          result: mockPagedResult(
            [mockSerieListItem({ pacientFullName: 'Černá Eva' })],
            { totalCount: 41, page: 2, pageSize: 25 }
          ),
          onRequest,
        }),
      ]);
      await screen.findByText('Svoboda');

      await userEvent.click(
        screen.getByRole('button', { name: 'Další stránka' })
      );

      expect(await screen.findByText('Černá')).toBeVisible();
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
        mockReleasePacientEditLock({ pacientId: 7, onRequest: onRelease }),
        mockArchiveSerie({ serieId: 5 }),
        mockGetSerieList({
          result: mockPagedResult([
            mockSerieListItem({
              serieID: 5,
              name: 'C1',
              pacientFullName: 'Svoboda Petr',
              archivovano: true,
            }),
          ]),
        }),
      ]);

      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Aktivní. Archivovat sérii C1, Svoboda Petr',
        })
      );
      expect(
        getText(await screen.findByRole('dialog', { name: 'Archivovat sérii' }))
      ).toContain('Archivovat sérii C1 (Svoboda Petr)?');
      await userEvent.click(screen.getByRole('button', { name: 'Archivovat' }));

      expect(
        await screen.findByRole('button', {
          name: 'Archiv. Obnovit sérii C1, Svoboda Petr',
        })
      ).toBeVisible();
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
          name: 'Aktivní. Archivovat sérii C1, Svoboda Petr',
        })
      );

      expect(
        await screen.findByText('Pacienta právě upravuje Novák Jan.')
      ).toBeVisible();
      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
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
          name: 'Aktivní. Archivovat sérii C1, Svoboda Petr',
        })
      );
      await userEvent.click(
        await screen.findByRole('button', { name: 'Archivovat' })
      );

      expect(await screen.findByText('Změna stavu se nezdařila')).toBeVisible();
      expect(screen.getByRole('dialog')).toBeVisible();
    });

    describe('and it was the only active series on a later page', () => {
      it('should return to the previous page', async () => {
        const onRequest = vi.fn();
        const activeQuery = { ...DEFAULT_QUERY, archivovano: 'false' };
        const firstPage = mockPagedResult(
          [mockSerieListItem({ serieID: 1, pacientFullName: 'Černá Eva' })],
          { totalCount: 26, pageSize: 25 }
        );
        renderList([
          mockGetSerieList(),
          mockGetSerieList({ result: firstPage }),
          mockGetSerieList({
            result: mockPagedResult(
              [
                mockSerieListItem({
                  serieID: 26,
                  name: 'C9',
                  pacientFullName: 'Svoboda Petr',
                }),
              ],
              { totalCount: 26, page: 2, pageSize: 25 }
            ),
          }),
          ...mockPacientEditLockRequests(),
          mockArchiveSerie({ serieId: 26 }),
          mockGetSerieList({ result: firstPage, onRequest, maxUsageCount: 2 }),
        ]);
        await screen.findByText('Svoboda');
        await selectOption(
          screen.getByRole('combobox', { name: 'Stav' }),
          'Aktivní'
        );
        await screen.findByText('Černá');
        await userEvent.click(
          screen.getByRole('button', { name: 'Další stránka' })
        );

        await userEvent.click(
          await screen.findByRole('button', {
            name: 'Aktivní. Archivovat sérii C9, Svoboda Petr',
          })
        );
        await userEvent.click(
          await screen.findByRole('button', { name: 'Archivovat' })
        );

        expect(await screen.findByText('Černá')).toBeVisible();
        await waitFor(() =>
          expect(onRequest).toHaveBeenLastCalledWith({
            query: activeQuery,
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
        mockGetSerieList({
          result: mockPagedResult([
            mockSerieListItem({
              serieID: 5,
              name: 'C1',
              pacientFullName: 'Černá Eva',
            }),
          ]),
        }),
      ]);

      await userEvent.click(
        await screen.findByRole('button', {
          name: 'Archiv. Obnovit sérii C1, Černá Eva',
        })
      );
      await userEvent.click(
        await screen.findByRole('button', { name: 'Obnovit' })
      );

      expect(
        await screen.findByRole('button', {
          name: 'Aktivní. Archivovat sérii C1, Černá Eva',
        })
      ).toBeVisible();
      expect(onRequest).toHaveBeenCalledOnce();
    });
  });

  describe('when the user opens a patient', () => {
    it('should navigate to the detail of the patient', async () => {
      renderList([
        mockGetSerieList({
          result: mockPagedResult([
            mockSerieListItem({ pacientID: 7, rodneCislo: '8001011234' }),
          ]),
        }),
      ]);

      await userEvent.click(await screen.findByText('8001011234'));

      expect(screen.getByText('Detail pacienta 7')).toBeVisible();
    });
  });

  describe('when the user creates a patient', () => {
    it('should save the patient and open the detail', async () => {
      const onRequest = vi.fn();
      renderList([
        mockGetSerieList(),
        mockCreatePacient({
          result: mockPacient({ pacientID: 9, fullName: 'Černá Eva' }),
          onRequest,
        }),
      ]);
      await screen.findByText('Svoboda');

      await userEvent.click(
        screen.getByRole('button', { name: 'Nový pacient' })
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Rodné číslo' }),
        '855101/1234'
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Příjmení' }),
        'Černá'
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Jméno' }),
        'Eva'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(await screen.findByText('Detail pacienta 9')).toBeVisible();
      expect(onRequest).toHaveBeenCalledWith({
        query: {},
        body: { rodneCislo: '8551011234', lastName: 'Černá', firstName: 'Eva' },
      });
    });

    it('should show the validation messages of the API when saving fails', async () => {
      renderList([
        mockGetSerieList(),
        mockCreatePacient({
          status: 400,
          errorBody: {
            type: 'ValidationError',
            errors: {
              RodneCislo: ['Pacient s tímto rodným číslem už existuje'],
            },
          },
        }),
      ]);
      await screen.findByText('Svoboda');

      await userEvent.click(
        screen.getByRole('button', { name: 'Nový pacient' })
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Rodné číslo' }),
        '8551011234'
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Příjmení' }),
        'Černá'
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Jméno' }),
        'Eva'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(await screen.findByText('Uložení se nezdařilo')).toBeVisible();
      expect(
        screen.getByText('Pacient s tímto rodným číslem už existuje')
      ).toBeVisible();
      expect(screen.getByRole('dialog')).toBeVisible();
    });

    it('should close the dialog when the user cancels', async () => {
      renderList([mockGetSerieList()]);
      await screen.findByText('Svoboda');

      await userEvent.click(
        screen.getByRole('button', { name: 'Nový pacient' })
      );
      expect(
        screen.getByRole('dialog', { name: 'Nový pacient' })
      ).toBeVisible();
      await userEvent.click(screen.getByRole('button', { name: 'Zrušit' }));

      expect(screen.queryByRole('dialog')).not.toBeInTheDocument();
    });
  });
});

const PacientDetailStub: React.FC = () => {
  const { id } = useParams();

  return <p>Detail pacienta {id}</p>;
};

function renderList(mocks: Array<HttpHandler>): void {
  renderWithProviders(
    <Routes>
      <Route
        path="/pacienti"
        element={<PacientListContainer selectedPacientId={undefined} />}
      />
      <Route path="/pacienti/:id" element={<PacientDetailStub />} />
    </Routes>,
    {
      route: '/pacienti',
      mocks: [...mockPacientListUserRequests(), ...mocks],
    }
  );
}
