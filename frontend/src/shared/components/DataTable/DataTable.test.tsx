import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import {
  getCellTexts,
  getTableRows,
  getText,
  isNavigatedRow,
  sortTable,
  toggleAllRowsSelection,
  toggleRowSelection,
} from '../../../test/ui5/interactions';
import { screen, within } from '../../../test/ui5/screen';
import { DataTable } from './DataTable';
import type { DataTableColumn } from './DataTable';

type Pacient = {
  id: number;
  name: string;
  born: string;
};

type TableOverrides = Partial<React.ComponentProps<typeof DataTable<Pacient>>>;

const COLUMNS: Array<DataTableColumn<Pacient>> = [
  { id: 'name', header: 'Pacient', getValue: (pacient) => pacient.name },
  {
    id: 'born',
    header: 'Narozen',
    getValue: (pacient) => pacient.born,
    renderCell: (pacient) => `rok ${pacient.born}`,
  },
  {
    id: 'age',
    header: 'Věk',
    getValue: (pacient) => 2026 - Number(pacient.born),
    renderCell: (pacient) => <strong>{2026 - Number(pacient.born)} let</strong>,
  },
  {
    id: 'actions',
    header: 'Akce',
    getValue: () => undefined,
    renderCell: (pacient) => <button>{`Upravit ${pacient.name}`}</button>,
    isSortable: false,
  },
];

const PACIENTI: Array<Pacient> = [
  { id: 1, name: 'Svoboda Petr', born: '1980' },
  { id: 2, name: 'Černá Eva', born: '1975' },
  { id: 3, name: 'Novotný Jan', born: '1990' },
];

describe('DataTable', () => {
  it('should name the table and show a header for every column', async () => {
    renderTable();

    const table = await screen.findByRole('grid', { name: 'Pacienti' });

    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent)
    ).toEqual(['Pacient', 'Narozen', 'Věk', 'Akce']);
  });

  it('should show the value of a column or the content the column renders for each row', async () => {
    renderTable();

    const table = await screen.findByRole('grid', { name: 'Pacienti' });

    expect(getTableRows(table).map(getCellTexts)).toEqual([
      ['Svoboda Petr', 'rok 1980', '46 let', 'Upravit Svoboda Petr'],
      ['Černá Eva', 'rok 1975', '51 let', 'Upravit Černá Eva'],
      ['Novotný Jan', 'rok 1990', '36 let', 'Upravit Novotný Jan'],
    ]);
  });

  it('should name a cell with rendered content for screen readers by its text and its column', async () => {
    renderTable();
    const table = await screen.findByRole('grid', { name: 'Pacienti' });

    expect(
      within(within(table).getByRole('row', { name: /Černá Eva/ }))
        .getAllByRole('gridcell')
        .map((cell) => cell.getAttribute('aria-label'))
    ).toEqual([null, 'rok 1975 Narozen', '51 Věk', 'Akce']);
  });

  it('should show the empty text when there are no rows', async () => {
    renderTable({ rows: [] });

    expect(await screen.findByText('Žádní pacienti')).toBeVisible();
  });

  it('should show every row when there are more of them than fit without scrolling', async () => {
    renderTable({
      rows: Array.from({ length: 25 }, (_pacient, index) => ({
        id: index,
        name: `Pacient ${index}`,
        born: '1980',
      })),
    });

    expect(
      getTableRows(await screen.findByRole('grid', { name: 'Pacienti' }))
    ).toHaveLength(25);
  });

  it('should show the header above the table', async () => {
    renderTable({ header: <h2>Pacienti (3)</h2> });

    expect(
      await screen.findByRole('heading', { name: 'Pacienti (3)' })
    ).toBeVisible();
    expect(screen.getByRole('grid', { name: 'Pacienti' })).toBeVisible();
  });

  it('should mark the row the user navigated to', async () => {
    renderTable({ navigatedRowId: '2' });

    const table = await screen.findByRole('grid', { name: 'Pacienti' });

    expect(getTableRows(table).map(isNavigatedRow)).toEqual([
      false,
      true,
      false,
    ]);
  });

  it('should mark every row of the record the user navigated to when it has several rows', async () => {
    renderTable({ navigatedRowIds: ['1', '3'] });

    const table = await screen.findByRole('grid', { name: 'Pacienti' });

    expect(getTableRows(table).map(isNavigatedRow)).toEqual([
      true,
      false,
      true,
    ]);
  });

  it('should mark no row while the user navigated to none', async () => {
    renderTable();

    const table = await screen.findByRole('grid', { name: 'Pacienti' });

    expect(getTableRows(table).map(isNavigatedRow)).toEqual([
      false,
      false,
      false,
    ]);
  });

  describe('when the user sorts by a column', () => {
    it('should order the rows by the Czech alphabet', async () => {
      renderTable();
      const table = await screen.findByRole('grid', { name: 'Pacienti' });

      await sortTable(table, 'Pacient', 'Vzestupné třídění');

      expect(getPacientNames(table)).toEqual([
        'Černá Eva',
        'Novotný Jan',
        'Svoboda Petr',
      ]);
    });

    it('should order the rows from the end when sorting descending', async () => {
      renderTable();
      const table = await screen.findByRole('grid', { name: 'Pacienti' });

      await sortTable(table, 'Pacient', 'Sestupné třídění');

      expect(getPacientNames(table)).toEqual([
        'Svoboda Petr',
        'Novotný Jan',
        'Černá Eva',
      ]);
    });

    it('should order by the value of the column, not by what the cell shows', async () => {
      renderTable();
      const table = await screen.findByRole('grid', { name: 'Pacienti' });

      await sortTable(table, 'Narozen', 'Vzestupné třídění');

      expect(getPacientNames(table)).toEqual([
        'Černá Eva',
        'Svoboda Petr',
        'Novotný Jan',
      ]);
    });

    it('should not offer sorting for a column that is not sortable', async () => {
      renderTable();
      const table = await screen.findByRole('grid', { name: 'Pacienti' });

      await userEvent.click(
        within(table).getByRole('columnheader', { name: 'Akce' })
      );

      expect(screen.queryByText('Vzestupné třídění')).not.toBeInTheDocument();
    });
  });

  describe('when the rows can be selected', () => {
    it('should report the ids of the rows the user selects', async () => {
      const onSelectionChange = vi.fn();
      renderTable({ selectedRowIds: [], onSelectionChange });
      const table = await screen.findByRole('grid', { name: 'Pacienti' });

      await toggleRowSelection(
        within(table).getByRole('row', { name: /Černá Eva/ })
      );

      expect(onSelectionChange).toHaveBeenLastCalledWith(['2']);
    });

    it('should mark the selected rows', async () => {
      renderTable({ selectedRowIds: ['3'], onSelectionChange: vi.fn() });
      const table = await screen.findByRole('grid', { name: 'Pacienti' });

      expect(
        within(
          within(table).getByRole('row', { name: /Novotný Jan/ })
        ).getAllByRole('gridcell', { selected: true })
      ).toHaveLength(5);
      expect(
        within(
          within(table).getByRole('row', { name: /Černá Eva/ })
        ).queryAllByRole('gridcell', { selected: true })
      ).toHaveLength(0);
    });

    it('should report every row when the user selects them all at once', async () => {
      const onSelectionChange = vi.fn();
      renderTable({ selectedRowIds: [], onSelectionChange });

      await toggleAllRowsSelection(
        await screen.findByRole('grid', { name: 'Pacienti' })
      );

      expect(onSelectionChange).toHaveBeenLastCalledWith(['1', '2', '3']);
    });

    it('should keep the selection the user builds step by step', async () => {
      renderWithProviders(<SelectableTable />);
      const table = await screen.findByRole('grid', { name: 'Pacienti' });

      await toggleRowSelection(
        within(table).getByRole('row', { name: /Černá Eva/ })
      );
      await toggleRowSelection(
        within(table).getByRole('row', { name: /Svoboda Petr/ })
      );
      await toggleRowSelection(
        within(table).getByRole('row', { name: /Černá Eva/ })
      );

      expect(screen.getByText('Vybráno: 1')).toBeVisible();
    });
  });

  describe('when a column renders its own header', () => {
    it('should show the rendered header and keep the header text as the name of the column', async () => {
      renderTable({
        columns: [
          {
            id: 'name',
            header: 'Pacient',
            getValue: (pacient) => pacient.name,
            renderHeader: () => <em>Příjmení a jméno</em>,
          },
        ],
      });
      const table = await screen.findByRole('grid', { name: 'Pacienti' });

      expect(
        getText(within(table).getByRole('columnheader', { name: 'Pacient' }))
      ).toBe('Příjmení a jméno');
    });
  });

  describe('when a column is aligned', () => {
    it('should align its cells and leave the other columns alone', async () => {
      renderTable({
        columns: [
          {
            id: 'name',
            header: 'Pacient',
            getValue: (pacient) => pacient.name,
          },
          {
            id: 'born',
            header: 'Narozen',
            getValue: (pacient) => pacient.born,
            align: 'end',
          },
        ],
      });
      const table = await screen.findByRole('grid', { name: 'Pacienti' });
      const [nameCell, bornCell] = within(
        within(table).getByRole('row', { name: /Černá Eva/ })
      ).getAllByRole('gridcell');

      expect(bornCell).toHaveStyle({ textAlign: 'end' });
      expect(nameCell).not.toHaveStyle({ textAlign: 'end' });
    });
  });

  describe('when a column is highlighted', () => {
    it('should mark its header and its cells and no other column', async () => {
      renderTable({
        columns: [
          {
            id: 'name',
            header: 'Pacient',
            getValue: (pacient) => pacient.name,
          },
          {
            id: 'born',
            header: 'Narozen',
            getValue: (pacient) => pacient.born,
            isHighlighted: true,
          },
        ],
      });
      const table = await screen.findByRole('grid', { name: 'Pacienti' });
      const [nameCell, bornCell] = within(
        within(table).getByRole('row', { name: /Černá Eva/ })
      ).getAllByRole('gridcell');

      expect(
        within(table).getByRole('columnheader', { name: 'Narozen' })
      ).toHaveClass(/highlighted/);
      expect(bornCell).toHaveClass(/highlighted/);
      expect(
        within(table).getByRole('columnheader', { name: 'Pacient' })
      ).not.toHaveClass(/highlighted/);
      expect(nameCell).not.toHaveClass(/highlighted/);
    });
  });

  describe('when the table is compact', () => {
    it('should make its rows lower', async () => {
      renderTable({ isCompact: true });

      const table = await screen.findByRole('grid', { name: 'Pacienti' });

      expect(within(table).getAllByRole('gridcell')[0]).toHaveStyle({
        height: '32px',
      });
    });
  });

  describe('when the rows cannot be selected', () => {
    it('should not offer a selection column', async () => {
      renderTable();

      const table = await screen.findByRole('grid', { name: 'Pacienti' });

      expect(
        within(table).queryByRole('columnheader', { name: 'Sloupec výběru' })
      ).not.toBeInTheDocument();
    });
  });

  describe('when the user clicks a row', () => {
    it('should report the clicked row', async () => {
      const onRowClick = vi.fn();
      renderTable({ onRowClick });

      await userEvent.click(await screen.findByText('Černá Eva'));

      expect(onRowClick).toHaveBeenCalledWith({
        id: 2,
        name: 'Černá Eva',
        born: '1975',
      });
    });
  });
});

const SelectableTable: React.FC = () => {
  const [selectedRowIds, setSelectedRowIds] = useState<Array<string>>([]);

  return (
    <>
      <p>{`Vybráno: ${selectedRowIds.join(', ')}`}</p>
      <DataTable
        ariaLabel="Pacienti"
        columns={COLUMNS}
        rows={PACIENTI}
        getRowId={getPacientId}
        emptyText="Žádní pacienti"
        selectedRowIds={selectedRowIds}
        onSelectionChange={setSelectedRowIds}
      />
    </>
  );
};

function renderTable(overrides: TableOverrides = {}): void {
  renderWithProviders(
    <DataTable
      ariaLabel="Pacienti"
      columns={COLUMNS}
      rows={PACIENTI}
      getRowId={getPacientId}
      emptyText="Žádní pacienti"
      {...overrides}
    />
  );
}

function getPacientId(pacient: Pacient): string {
  return String(pacient.id);
}

function getPacientNames(table: HTMLElement): Array<string | undefined> {
  return getTableRows(table).map((row) => getCellTexts(row)[0]);
}
