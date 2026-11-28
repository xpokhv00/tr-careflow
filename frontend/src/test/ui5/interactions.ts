import userEvent from '@testing-library/user-event';
import { getVisibleText } from './composedTree';
import { screen, within } from './screen';

const SELECTION_CELL_SELECTOR = '[data-selection-cell="true"]';
const SELECTION_COLUMN_NAME = 'Sloupec výběru';
const NAVIGATED_CELL_SELECTOR =
  '[data-component-name="AnalyticalTableNavigatedCell"]';

type SortDirection = 'Vzestupné třídění' | 'Sestupné třídění';

export function getText(element: HTMLElement): string {
  return getVisibleText(element).trim();
}

export async function clearInput(input: HTMLElement): Promise<void> {
  await userEvent.click(input);
  await userEvent.keyboard('{Control>}a{/Control}{Delete}');
}

export async function selectOption(
  combobox: HTMLElement,
  optionName: string
): Promise<void> {
  await userEvent.click(combobox);
  await userEvent.click(screen.getByRole('option', { name: optionName }));
}

export async function getOptionNames(
  combobox: HTMLElement
): Promise<Array<string>> {
  await userEvent.click(combobox);
  const names = screen.getAllByRole('option').map(getText);
  await userEvent.keyboard('{Escape}');
  return names;
}

export function getTableRows(grid: HTMLElement): Array<HTMLElement> {
  return within(grid)
    .getAllByRole('row')
    .filter((row) => within(row).queryAllByRole('gridcell').length > 0);
}

export function getCellTexts(row: HTMLElement): Array<string> {
  return within(row)
    .getAllByRole('gridcell')
    .filter((cell) => !cell.matches(SELECTION_CELL_SELECTOR))
    .map(getText);
}

export function isNavigatedRow(row: HTMLElement): boolean {
  return row.querySelector(NAVIGATED_CELL_SELECTOR) !== null;
}

export async function toggleRowSelection(row: HTMLElement): Promise<void> {
  const [selectionCell] = within(row).getAllByRole('gridcell');
  if (!selectionCell?.matches(SELECTION_CELL_SELECTOR)) {
    throw new Error('The rows of this table cannot be selected.');
  }
  await userEvent.click(selectionCell);
}

export async function toggleAllRowsSelection(grid: HTMLElement): Promise<void> {
  await userEvent.click(
    within(grid).getByRole('columnheader', { name: SELECTION_COLUMN_NAME })
  );
}

export async function sortTable(
  grid: HTMLElement,
  columnName: string,
  direction: SortDirection
): Promise<void> {
  await userEvent.click(
    within(grid).getByRole('columnheader', { name: columnName })
  );
  await userEvent.click(screen.getByText(direction));
}
