import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import {
  getCellTexts,
  getTableRows,
  sortTable,
} from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import type { CodebookEntry } from '../../utils/codebookEntry';
import { CodebookTable } from './CodebookTable';

type TableOverrides = Partial<React.ComponentProps<typeof CodebookTable>>;

describe('CodebookTable', () => {
  it('should name the table and show the number of records and the common columns', async () => {
    renderTable([
      { id: 1, name: 'LU1', note: 'TrueBeam', aktivni: true },
      { id: 2, name: 'LU2', note: undefined, aktivni: false },
    ]);

    const table = await screen.findByRole('grid', { name: 'Urychlovače' });

    expect(screen.getByRole('heading', { name: '2 záznamy' })).toBeVisible();
    expect(getColumnNames(table)).toEqual([
      'Název',
      'Poznámka',
      'Stav',
      'Akce',
    ]);
  });

  it('should show the name, the note and the status of every entry', async () => {
    renderTable([
      { id: 1, name: 'LU1', note: 'TrueBeam', aktivni: true },
      { id: 2, name: 'LU2', note: undefined, aktivni: false },
    ]);

    const table = await screen.findByRole('grid', { name: 'Urychlovače' });

    expect(getTableRows(table).map(getCellTexts)).toEqual([
      ['LU1', 'TrueBeam', 'Aktivní', 'Upravit'],
      ['LU2', '–', 'Neaktivní', 'Upravit'],
    ]);
  });

  it('should say the codebook is empty', async () => {
    renderTable([]);

    expect(await screen.findByText('Žádné záznamy')).toBeVisible();
    expect(screen.getByRole('heading', { name: '0 záznamů' })).toBeVisible();
  });

  describe('for accelerators', () => {
    it('should also show the identifier of the accelerator in the external system', async () => {
      renderTable(
        [
          {
            id: 1,
            name: 'LU1',
            externalID: 'TrueBeam_LU1',
            note: 'TrueBeam',
            aktivni: true,
          },
          { id: 2, name: 'LU6', note: undefined, aktivni: false },
        ],
        { hasExternalId: true }
      );

      const table = await screen.findByRole('grid', { name: 'Urychlovače' });

      expect(getColumnNames(table)).toEqual([
        'Název',
        'Externí ID',
        'Poznámka',
        'Stav',
        'Akce',
      ]);
      expect(getTableRows(table).map(getCellTexts)).toEqual([
        ['LU1', 'TrueBeam_LU1', 'TrueBeam', 'Aktivní', 'Upravit'],
        ['LU6', '–', '–', 'Neaktivní', 'Upravit'],
      ]);
    });

    it('should offer to edit an accelerator without a name by its external identifier', async () => {
      const onEdit = vi.fn();
      const entry = {
        id: 9,
        name: '',
        externalID: 'TrueBeam_LU9',
        note: undefined,
        aktivni: true,
      };
      renderTable([entry], { hasExternalId: true, onEdit });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Upravit TrueBeam_LU9' })
      );

      expect(onEdit).toHaveBeenCalledWith(entry);
    });
  });

  describe('for techniques', () => {
    it('should also show the planning days and whether a verification is required', async () => {
      renderTable(
        [
          {
            id: 1,
            name: 'VMAT',
            note: 'RapidArc',
            aktivni: true,
            planningDays: 5,
            requiresVerification: true,
          },
          {
            id: 2,
            name: '3DCRT',
            note: undefined,
            aktivni: true,
            requiresVerification: false,
          },
        ],
        { title: 'Techniky', hasTechnikaFields: true }
      );

      const table = await screen.findByRole('grid', { name: 'Techniky' });

      expect(getColumnNames(table)).toEqual([
        'Název',
        'Poznámka',
        'Dny plánování',
        'Ověření',
        'Stav',
        'Akce',
      ]);
      expect(getTableRows(table).map(getCellTexts)).toEqual([
        ['VMAT', 'RapidArc', '5', 'Ano', 'Aktivní', 'Upravit'],
        ['3DCRT', '–', '–', 'Ne', 'Aktivní', 'Upravit'],
      ]);
    });
  });

  describe('when the user sorts by a column', () => {
    it('should order the entries by that column', async () => {
      renderTable([
        { id: 1, name: 'LU3', note: undefined, aktivni: true },
        { id: 2, name: 'LU1', note: undefined, aktivni: true },
        { id: 3, name: 'LU2', note: undefined, aktivni: true },
      ]);
      const table = await screen.findByRole('grid', { name: 'Urychlovače' });

      await sortTable(table, 'Název', 'Vzestupné třídění');

      expect(getTableRows(table).map((row) => getCellTexts(row)[0])).toEqual([
        'LU1',
        'LU2',
        'LU3',
      ]);
    });

    it('should order the planning days of techniques as numbers', async () => {
      renderTable(
        [
          {
            id: 1,
            name: 'VMAT',
            note: undefined,
            aktivni: true,
            planningDays: 10,
          },
          {
            id: 2,
            name: 'IMRT',
            note: undefined,
            aktivni: true,
            planningDays: 5,
          },
        ],
        { title: 'Techniky', hasTechnikaFields: true }
      );
      const table = await screen.findByRole('grid', { name: 'Techniky' });

      await sortTable(table, 'Dny plánování', 'Vzestupné třídění');

      expect(getTableRows(table).map((row) => getCellTexts(row)[0])).toEqual([
        'IMRT',
        'VMAT',
      ]);
    });
  });

  it('should ask to create an entry', async () => {
    const onCreate = vi.fn();
    renderTable([], { createLabel: 'Nový urychlovač', onCreate });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Nový urychlovač' })
    );

    expect(onCreate).toHaveBeenCalledOnce();
  });

  it('should ask to edit the entry of the row', async () => {
    const onEdit = vi.fn();
    const entry = { id: 2, name: 'LU2', note: undefined, aktivni: false };
    renderTable(
      [{ id: 1, name: 'LU1', note: undefined, aktivni: true }, entry],
      { onEdit }
    );

    await userEvent.click(
      await screen.findByRole('button', { name: 'Upravit LU2' })
    );

    expect(onEdit).toHaveBeenCalledWith(entry);
  });
});

function renderTable(
  entries: Array<CodebookEntry>,
  overrides: TableOverrides = {}
): void {
  renderWithProviders(
    <CodebookTable
      title="Urychlovače"
      createLabel="Nový urychlovač"
      entries={entries}
      hasExternalId={false}
      hasTechnikaFields={false}
      onCreate={vi.fn()}
      onEdit={vi.fn()}
      {...overrides}
    />
  );
}

function getColumnNames(table: HTMLElement): Array<string | null> {
  return within(table)
    .getAllByRole('columnheader')
    .map((header) => header.textContent);
}
