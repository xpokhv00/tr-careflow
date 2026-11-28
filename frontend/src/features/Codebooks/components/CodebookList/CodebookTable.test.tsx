import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import type { CodebookEntry } from '../../utils/codebookEntry';
import { CodebookTable } from './CodebookTable';

type TableOverrides = Partial<React.ComponentProps<typeof CodebookTable>>;

describe('CodebookTable', () => {
  it('should show the title, the number of records and the common columns', () => {
    renderTable([
      { id: 1, name: 'LU1', note: 'TrueBeam', aktivni: true },
      { id: 2, name: 'LU2', note: undefined, aktivni: false },
    ]);

    expect(screen.getByRole('heading', { name: 'Urychlovače' })).toBeVisible();
    expect(screen.getByText('2 záznamy')).toBeVisible();
    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent)
    ).toEqual([
      expect.stringContaining('Název'),
      expect.stringContaining('Poznámka'),
      expect.stringContaining('Stav'),
      'Akce',
    ]);
  });

  it('should show the name, the note and the status of every entry', () => {
    renderTable([
      { id: 1, name: 'LU1', note: 'TrueBeam', aktivni: true },
      { id: 2, name: 'LU2', note: undefined, aktivni: false },
    ]);

    expect(getCells('LU1').slice(0, 3)).toEqual(['LU1', 'TrueBeam', 'Aktivní']);
    expect(getCells('LU2').slice(0, 3)).toEqual(['LU2', '–', 'Neaktivní']);
  });

  it('should say the codebook is empty', () => {
    renderTable([]);

    expect(screen.getByText('Žádné záznamy')).toBeVisible();
  });

  describe('for accelerators', () => {
    it('should also show the identifier of the accelerator in the external system', () => {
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

      expect(
        screen.getAllByRole('columnheader').map((header) => header.textContent)
      ).toEqual([
        expect.stringContaining('Název'),
        expect.stringContaining('Externí ID'),
        expect.stringContaining('Poznámka'),
        expect.stringContaining('Stav'),
        'Akce',
      ]);
      expect(getCells('LU1').slice(0, 4)).toEqual([
        'LU1',
        'TrueBeam_LU1',
        'TrueBeam',
        'Aktivní',
      ]);
      expect(getCells('LU6').slice(0, 4)).toEqual([
        'LU6',
        '–',
        '–',
        'Neaktivní',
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
        screen.getByRole('button', { name: 'Upravit TrueBeam_LU9' })
      );

      expect(onEdit).toHaveBeenCalledWith(entry);
    });
  });

  describe('for techniques', () => {
    it('should also show the planning days and whether a verification is required', () => {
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

      expect(
        screen.getAllByRole('columnheader').map((header) => header.textContent)
      ).toEqual([
        expect.stringContaining('Název'),
        expect.stringContaining('Poznámka'),
        expect.stringContaining('Dny plánování'),
        expect.stringContaining('Ověření'),
        expect.stringContaining('Stav'),
        'Akce',
      ]);
      expect(getCells('VMAT').slice(0, 5)).toEqual([
        'VMAT',
        'RapidArc',
        '5',
        'Ano',
        'Aktivní',
      ]);
      expect(getCells('3DCRT').slice(0, 5)).toEqual([
        '3DCRT',
        '–',
        '–',
        'Ne',
        'Aktivní',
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

      await userEvent.click(screen.getByRole('button', { name: 'Název' }));

      expect(
        screen
          .getAllByRole('row')
          .slice(1)
          .map((row) => within(row).getAllByRole('cell')[0]?.textContent)
      ).toEqual(['LU1', 'LU2', 'LU3']);
    });
  });

  it('should ask to create an entry', async () => {
    const onCreate = vi.fn();
    renderTable([], { createLabel: 'Nový urychlovač', onCreate });

    await userEvent.click(
      screen.getByRole('button', { name: 'Nový urychlovač' })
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

    await userEvent.click(screen.getByRole('button', { name: 'Upravit LU2' }));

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

function getCells(rowName: string): Array<string | null> {
  return within(screen.getByRole('row', { name: new RegExp(rowName) }))
    .getAllByRole('cell')
    .map((cell) => cell.textContent);
}
