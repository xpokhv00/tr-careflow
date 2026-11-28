import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ImportZaznam } from '../../../../api/import';
import { mockImportZaznam } from '../../../../test/mocks/import';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import {
  getCellTexts,
  getTableRows,
  sortTable,
  toggleAllRowsSelection,
  toggleRowSelection,
} from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import { PendingImportsTable } from './PendingImportsTable';

type TableOverrides = Partial<React.ComponentProps<typeof PendingImportsTable>>;

describe('PendingImportsTable', () => {
  it('should name the table and show every column after the one for selecting', async () => {
    renderTable([mockImportZaznam()]);

    const table = await findTable();

    expect(
      within(table)
        .getAllByRole('columnheader')
        .slice(1)
        .map((header) => header.textContent)
    ).toEqual([
      'RČ',
      'Pacient',
      'Kurz',
      'CT Sim',
      'Co se stane po potvrzení',
      'Zdroj',
      'Dávka',
      'Přijato',
    ]);
  });

  it('should show the values of a record with dates in the Czech format and local time', async () => {
    renderTable([
      mockImportZaznam({
        rodneCislo: '9001011234',
        lastName: 'Testová',
        firstName: 'Eva',
        courseId: 'C2.1',
        ctSimDatum: '2026-09-17',
        zdroj: 'CSV',
        davkaID: 'pacienti.csv',
        prijatoDatumCas: '2026-01-15T10:30:00',
      }),
    ]);

    expect(getCellTexts(await findRow('Testová Eva'))).toEqual([
      '9001011234',
      'Testová Eva',
      'C2.1',
      '17.09.2026',
      'Nový pacient + série C2',
      'CSV',
      'pacienti.csv',
      '15.01.2026 11:30',
    ]);
  });

  it('should show a dash when a record has no CT simulation date', async () => {
    renderTable([mockImportZaznam({ lastName: 'Svoboda' })]);

    expect(getCellTexts(await findRow('Svoboda Petr'))[3]).toBe('–');
  });

  it.each([
    [false, false, false, 'Nový pacient + série C3'],
    [true, false, false, 'Existující pacient, nová série C3'],
    [true, true, false, 'Existující série C3, nový kurz C3.1'],
    [true, true, true, 'Bez změny – série C3 už existuje'],
  ])(
    'should preview what confirming does when the patient exists (%s), the series exists (%s) and the course exists (%s)',
    async (pacientExistuje, serieExistuje, kurzExistuje, preview) => {
      renderTable([
        mockImportZaznam({
          courseId: 'C3.1',
          pacientExistuje,
          serieExistuje,
          kurzExistuje,
        }),
      ]);

      expect(await screen.findByText(preview)).toBeVisible();
    }
  );

  it('should say that nothing waits instead of showing an empty table', () => {
    renderTable([]);

    expect(
      screen.getByText('Žádné záznamy nečekají na zpracování.')
    ).toBeVisible();
    expect(screen.queryByRole('grid')).not.toBeInTheDocument();
  });

  describe('when no record is selected', () => {
    it('should not allow confirming or rejecting', async () => {
      renderTable([mockImportZaznam()]);

      expect(
        await screen.findByRole('button', { name: 'Zpracovat vybrané (0)' })
      ).toBeDisabled();
      expect(
        screen.getByRole('button', { name: 'Zamítnout vybrané' })
      ).toBeDisabled();
    });
  });

  describe('when the user selects records', () => {
    it('should ask to confirm exactly the selected records', async () => {
      const onConfirm = vi.fn();
      const selected = mockImportZaznam({
        importZaznamID: 2,
        lastName: 'Černá',
        firstName: 'Eva',
        courseId: 'C2.1',
      });
      renderTable([mockImportZaznam({ importZaznamID: 1 }), selected], {
        onConfirm,
      });

      await toggleRowSelection(await findRow('Černá Eva'));
      await userEvent.click(
        screen.getByRole('button', { name: 'Zpracovat vybrané (1)' })
      );

      expect(onConfirm).toHaveBeenCalledWith([selected]);
    });

    it('should ask to reject exactly the selected records', async () => {
      const onReject = vi.fn();
      const selected = mockImportZaznam({
        importZaznamID: 1,
        lastName: 'Svoboda',
        firstName: 'Petr',
        courseId: 'C1.1',
      });
      renderTable(
        [selected, mockImportZaznam({ importZaznamID: 2, lastName: 'Černá' })],
        { onReject }
      );

      await toggleRowSelection(await findRow('Svoboda Petr'));
      await userEvent.click(
        screen.getByRole('button', { name: 'Zamítnout vybrané' })
      );

      expect(onReject).toHaveBeenCalledWith([selected]);
    });

    it('should select every record at once', async () => {
      const onConfirm = vi.fn();
      const zaznamy = [
        mockImportZaznam({ importZaznamID: 1 }),
        mockImportZaznam({ importZaznamID: 2 }),
      ];
      renderTable(zaznamy, { onConfirm });

      await toggleAllRowsSelection(await findTable());
      await userEvent.click(
        screen.getByRole('button', { name: 'Zpracovat vybrané (2)' })
      );

      expect(onConfirm).toHaveBeenCalledWith(zaznamy);
    });

    it('should take a record out of the selection when the user selects it again', async () => {
      renderTable([mockImportZaznam({ lastName: 'Svoboda' })]);

      await toggleRowSelection(await findRow('Svoboda Petr'));
      await toggleRowSelection(await findRow('Svoboda Petr'));

      expect(
        screen.getByRole('button', { name: 'Zpracovat vybrané (0)' })
      ).toBeDisabled();
    });

    it('should forget a selected record that is no longer in the list', async () => {
      const zaznamy = [
        mockImportZaznam({ importZaznamID: 1, lastName: 'Svoboda' }),
        mockImportZaznam({ importZaznamID: 2, lastName: 'Černá' }),
      ];
      const { rerender } = renderWithProviders(
        <PendingImportsTable {...getProps(zaznamy)} />
      );
      await toggleAllRowsSelection(await findTable());

      rerender(<PendingImportsTable {...getProps(zaznamy.slice(1))} />);

      expect(
        await screen.findByRole('button', { name: 'Zpracovat vybrané (1)' })
      ).toBeEnabled();
    });
  });

  describe('while an action is in progress', () => {
    it.each([
      ['zpracovat', 'Zamítnout vybrané'],
      ['zamitnout', 'Zpracovat vybrané (1)'],
    ] as const)(
      'should show the progress of "%s" and block the other action',
      async (pendingAction, otherAction) => {
        const { rerender } = renderWithProviders(
          <PendingImportsTable {...getProps([mockImportZaznam()])} />
        );
        await toggleRowSelection(await findRow('Svoboda Petr'));

        rerender(
          <PendingImportsTable
            {...getProps([mockImportZaznam()], { pendingAction })}
          />
        );

        expect(
          await screen.findByRole('button', { name: 'Zpracovávám…' })
        ).toBeDisabled();
        expect(
          screen.getByRole('button', { name: otherAction })
        ).toBeDisabled();
      }
    );
  });

  it('should ask to refresh the list', async () => {
    const onRefresh = vi.fn();
    renderTable([mockImportZaznam()], { onRefresh });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Obnovit' })
    );

    expect(onRefresh).toHaveBeenCalledOnce();
  });

  describe('when the user sorts by a column', () => {
    it('should order the records by that column', async () => {
      renderTable([
        mockImportZaznam({ importZaznamID: 1, lastName: 'Svoboda' }),
        mockImportZaznam({ importZaznamID: 2, lastName: 'Černá' }),
        mockImportZaznam({ importZaznamID: 3, lastName: 'Novotný' }),
      ]);
      const table = await findTable();

      await sortTable(table, 'Pacient', 'Vzestupné třídění');

      expect(getTableRows(table).map((row) => getCellTexts(row)[1])).toEqual([
        'Černá Petr',
        'Novotný Petr',
        'Svoboda Petr',
      ]);
    });
  });
});

function getProps(
  zaznamy: Array<ImportZaznam>,
  overrides: TableOverrides = {}
): React.ComponentProps<typeof PendingImportsTable> {
  return {
    zaznamy,
    pendingAction: undefined,
    onConfirm: vi.fn(),
    onReject: vi.fn(),
    onRefresh: vi.fn(),
    ...overrides,
  };
}

function renderTable(
  zaznamy: Array<ImportZaznam>,
  overrides: TableOverrides = {}
): void {
  renderWithProviders(
    <PendingImportsTable {...getProps(zaznamy, overrides)} />
  );
}

function findTable(): Promise<HTMLElement> {
  return screen.findByRole('grid', { name: 'Záznamy ke zpracování' });
}

async function findRow(pacient: string): Promise<HTMLElement> {
  return within(await findTable()).getByRole('row', {
    name: new RegExp(pacient),
  });
}
