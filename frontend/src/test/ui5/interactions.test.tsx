import { render } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { AnalyticalTable } from '@ui5/webcomponents-react/AnalyticalTable';
import type { AnalyticalTableColumnDefinition } from '@ui5/webcomponents-react/AnalyticalTable';
import { Input } from '@ui5/webcomponents-react/Input';
import { Label } from '@ui5/webcomponents-react/Label';
import { ObjectStatus } from '@ui5/webcomponents-react/ObjectStatus';
import { Option } from '@ui5/webcomponents-react/Option';
import { Select } from '@ui5/webcomponents-react/Select';
import { ThemeProvider } from '@ui5/webcomponents-react/ThemeProvider';
import { describe, expect, it, vi } from 'vitest';
import {
  clearInput,
  getCellTexts,
  getOptionNames,
  getTableRows,
  getText,
  isNavigatedRow,
  selectOption,
  sortTable,
  toggleAllRowsSelection,
  toggleRowSelection,
} from './interactions';
import { screen, within } from './screen';

type SelectionListener = (selectedRowIds: Array<string>) => void;

const COLUMNS: Array<AnalyticalTableColumnDefinition> = [
  { Header: 'Pacient', accessor: 'name' },
  {
    Header: 'Stav',
    accessor: 'stav',
    Cell: ({ value }) => (
      <ObjectStatus state="Positive" showDefaultIcon>
        {value}
      </ObjectStatus>
    ),
  },
];
const ROWS = [
  { name: 'Svoboda Petr', stav: 'Zpracováno' },
  { name: 'Dvořák Eva', stav: 'Čeká' },
];

describe('interactions', () => {
  describe('getText', () => {
    it('should read the text a UI5 component shows through its slot', async () => {
      render(<UserSelect />);

      await userEvent.click(
        await screen.findByRole('combobox', { name: 'Uživatel' })
      );

      expect(screen.getAllByRole('option').map(getText)).toEqual([
        'Novák Jan',
        'Dvořák Karel',
      ]);
    });

    it('should leave out the texts UI5 adds only for screen readers', async () => {
      render(
        <ThemeProvider>
          <ObjectStatus state="Positive" showDefaultIcon>
            Zpracováno
          </ObjectStatus>
        </ThemeProvider>
      );

      const status = await screen.findByRole('group');

      expect(status).toHaveTextContent(
        'Status objektuZpracovánoZáznam úspěšně ověřen'
      );
      expect(getText(status)).toBe('Zpracováno');
    });
  });

  describe('clearInput', () => {
    it('should empty a UI5 input the way a user selecting and deleting its text does', async () => {
      const onInput = vi.fn();
      render(
        <>
          <Label for="name">Název</Label>
          <Input
            id="name"
            value="C1"
            onInput={(event) => onInput(event.target.value)}
          />
        </>
      );
      const input = await screen.findByLabelText('Název');

      await clearInput(input);

      expect(input).toHaveValue('');
      expect(onInput).toHaveBeenLastCalledWith('');
    });
  });

  describe('getOptionNames', () => {
    it('should list the options of a select and close it again', async () => {
      render(<UserSelect />);
      const select = await screen.findByRole('combobox', { name: 'Uživatel' });

      expect(await getOptionNames(select)).toEqual([
        'Novák Jan',
        'Dvořák Karel',
      ]);
      expect(screen.queryAllByRole('option')).toEqual([]);
    });
  });

  describe('selectOption', () => {
    it('should pick the option with the given name', async () => {
      const onChange = vi.fn();
      render(<UserSelect onChange={onChange} />);
      const select = await screen.findByRole('combobox', { name: 'Uživatel' });

      await selectOption(select, 'Dvořák Karel');

      expect(onChange).toHaveBeenCalledWith('2');
      expect(select).toHaveTextContent('Dvořák Karel');
    });

    it('should fail when the select has no such option', async () => {
      render(<UserSelect />);
      const select = await screen.findByRole('combobox', { name: 'Uživatel' });

      await expect(selectOption(select, 'Nikdo')).rejects.toThrow(
        'Unable to find an element with the role "option" and name "Nikdo".'
      );
    });
  });

  describe('table helpers', () => {
    it('should read the visible text of every cell of every row', async () => {
      renderTable();

      const table = await screen.findByRole('grid', { name: 'Záznamy' });

      expect(getTableRows(table).map(getCellTexts)).toEqual([
        ['Svoboda Petr', 'Zpracováno'],
        ['Dvořák Eva', 'Čeká'],
      ]);
    });

    it('should leave the selection column out of the cells', async () => {
      renderTable(vi.fn());

      const table = await screen.findByRole('grid', { name: 'Záznamy' });

      expect(getTableRows(table).map(getCellTexts)).toEqual([
        ['Svoboda Petr', 'Zpracováno'],
        ['Dvořák Eva', 'Čeká'],
      ]);
    });

    it('should select and deselect a row through its selection cell', async () => {
      const onSelect = vi.fn();
      renderTable(onSelect);
      const table = await screen.findByRole('grid', { name: 'Záznamy' });
      const row = within(table).getByRole('row', { name: /Dvořák Eva/ });

      await toggleRowSelection(row);

      expect(onSelect).toHaveBeenLastCalledWith(['1']);

      await toggleRowSelection(row);

      expect(onSelect).toHaveBeenLastCalledWith([]);
    });

    it('should refuse to select a row of a table without selection', async () => {
      renderTable();
      const table = await screen.findByRole('grid', { name: 'Záznamy' });

      await expect(
        toggleRowSelection(within(table).getByRole('row', { name: /Dvořák/ }))
      ).rejects.toThrow('The rows of this table cannot be selected.');
    });

    it('should select every row through the header of the selection column', async () => {
      const onSelect = vi.fn();
      renderTable(onSelect);

      await toggleAllRowsSelection(
        await screen.findByRole('grid', { name: 'Záznamy' })
      );

      expect(onSelect).toHaveBeenLastCalledWith(['0', '1']);
    });

    it('should tell the row the table marks as navigated from the other rows', async () => {
      render(
        <ThemeProvider>
          <AnalyticalTable
            accessibleName="Záznamy"
            columns={COLUMNS}
            data={ROWS}
            withNavigationHighlight
            markNavigatedRow={isSecondRow}
          />
        </ThemeProvider>
      );
      const table = await screen.findByRole('grid', { name: 'Záznamy' });

      expect(getTableRows(table).map(isNavigatedRow)).toEqual([false, true]);
    });

    it.each([
      ['Vzestupné třídění', ['Dvořák Eva', 'Svoboda Petr']],
      ['Sestupné třídění', ['Svoboda Petr', 'Dvořák Eva']],
    ] as const)(
      'should sort through the menu of a column header with "%s"',
      async (direction, names) => {
        renderTable();
        const table = await screen.findByRole('grid', { name: 'Záznamy' });

        await sortTable(table, 'Pacient', direction);

        expect(getTableRows(table).map((row) => getCellTexts(row)[0])).toEqual(
          names
        );
      }
    );
  });
});

const UserSelect: React.FC<{
  onChange?: (value: string | undefined) => void;
}> = ({ onChange }) => (
  <>
    <Label for="user">Uživatel</Label>
    <Select
      id="user"
      onChange={(event) => onChange?.(event.detail.selectedOption.value)}
    >
      <Option value="1">Novák Jan</Option>
      <Option value="2">Dvořák Karel</Option>
    </Select>
  </>
);

function isSecondRow({ id }: { id: string }): boolean {
  return id === '1';
}

function renderTable(onSelect?: SelectionListener): void {
  render(
    <ThemeProvider>
      <AnalyticalTable
        accessibleName="Záznamy"
        columns={COLUMNS}
        data={ROWS}
        sortable
        selectionMode={onSelect ? 'Multiple' : 'None'}
        onRowSelect={(event) =>
          onSelect?.(Object.keys(event.detail.selectedRowIds))
        }
      />
    </ThemeProvider>
  );
}
