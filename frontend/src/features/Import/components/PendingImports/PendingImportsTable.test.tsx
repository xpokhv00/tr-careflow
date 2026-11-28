import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { ImportZaznam } from '../../../../api/import';
import { mockImportZaznam } from '../../../../test/mocks/import';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { PendingImportsTable } from './PendingImportsTable';

type TableOverrides = Partial<React.ComponentProps<typeof PendingImportsTable>>;

describe('PendingImportsTable', () => {
  it('should show the title, the total number of records and every column', () => {
    renderTable([mockImportZaznam()], { totalCount: 42 });

    expect(
      screen.getByRole('heading', { name: 'Záznamy ke zpracování' })
    ).toBeVisible();
    expect(screen.getByText('42 záznamů')).toBeVisible();
    expect(
      screen
        .getAllByRole('columnheader')
        .slice(1)
        .map((header) => header.textContent)
    ).toEqual([
      expect.stringContaining('RČ'),
      expect.stringContaining('Pacient'),
      expect.stringContaining('Kurz'),
      expect.stringContaining('CT Sim'),
      expect.stringContaining('Co se stane po potvrzení'),
      expect.stringContaining('Zdroj'),
      expect.stringContaining('Dávka'),
      expect.stringContaining('Přijato'),
    ]);
  });

  it('should show the values of a record with dates in the Czech format and local time', () => {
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

    expect(getCells('Testová Eva')).toEqual([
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

  it.each([
    [false, false, false, 'Nový pacient + série C3'],
    [true, false, false, 'Existující pacient, nová série C3'],
    [true, true, false, 'Existující série C3, nový kurz C3.1'],
    [true, true, true, 'Bez změny – série C3 už existuje'],
  ])(
    'should preview what confirming does when the patient exists (%s), the series exists (%s) and the course exists (%s)',
    (pacientExistuje, serieExistuje, kurzExistuje, preview) => {
      renderTable([
        mockImportZaznam({
          courseId: 'C3.1',
          pacientExistuje,
          serieExistuje,
          kurzExistuje,
        }),
      ]);

      expect(screen.getByText(preview)).toBeVisible();
    }
  );

  it('should say that nothing waits when the list is empty', () => {
    renderTable([]);

    expect(
      screen.getByText('Žádné záznamy nečekají na zpracování.')
    ).toBeVisible();
  });

  describe('when no record is selected', () => {
    it('should not allow confirming or rejecting', () => {
      renderTable([mockImportZaznam()]);

      expect(
        screen.getByRole('button', { name: 'Zpracovat vybrané (0)' })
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

      await userEvent.click(
        screen.getByRole('checkbox', { name: 'Vybrat záznam Černá Eva, C2.1' })
      );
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

      await userEvent.click(
        screen.getByRole('checkbox', {
          name: 'Vybrat záznam Svoboda Petr, C1.1',
        })
      );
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

      await userEvent.click(
        screen.getByRole('checkbox', { name: 'Vybrat všechny záznamy' })
      );
      await userEvent.click(
        screen.getByRole('button', { name: 'Zpracovat vybrané (2)' })
      );

      expect(onConfirm).toHaveBeenCalledWith(zaznamy);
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
        await userEvent.click(
          screen.getByRole('checkbox', {
            name: 'Vybrat záznam Svoboda Petr, C1.1',
          })
        );

        rerender(
          <PendingImportsTable
            {...getProps([mockImportZaznam()], { pendingAction })}
          />
        );

        expect(
          screen.getByRole('button', { name: 'Zpracovávám…' })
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

    await userEvent.click(screen.getByRole('button', { name: 'Obnovit' }));

    expect(onRefresh).toHaveBeenCalledOnce();
  });

  describe('when the user sorts by a column', () => {
    it('should order the records by that column', async () => {
      renderTable([
        mockImportZaznam({ importZaznamID: 1, lastName: 'Svoboda' }),
        mockImportZaznam({ importZaznamID: 2, lastName: 'Černá' }),
        mockImportZaznam({ importZaznamID: 3, lastName: 'Novotný' }),
      ]);

      await userEvent.click(screen.getByRole('button', { name: 'Pacient' }));

      expect(
        screen
          .getAllByRole('row')
          .slice(1)
          .map((row) => within(row).getAllByRole('cell')[2]?.textContent)
      ).toEqual(['Černá Petr', 'Novotný Petr', 'Svoboda Petr']);
    });
  });
});

function getProps(
  zaznamy: Array<ImportZaznam>,
  overrides: TableOverrides = {}
): React.ComponentProps<typeof PendingImportsTable> {
  return {
    zaznamy,
    totalCount: zaznamy.length,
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

function getCells(rowName: string): Array<string | null> {
  return within(screen.getByRole('row', { name: new RegExp(rowName) }))
    .getAllByRole('cell')
    .slice(1)
    .map((cell) => cell.textContent);
}
