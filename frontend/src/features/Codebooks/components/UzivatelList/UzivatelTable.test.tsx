import { describe, expect, it } from 'vitest';
import { mockUzivatel } from '../../../../test/mocks/codebooks';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import {
  getCellTexts,
  getTableRows,
  sortTable,
} from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import { UzivatelTable } from './UzivatelTable';

describe('UzivatelTable', () => {
  it('should name the table and show the number of records and every column', async () => {
    renderWithProviders(<UzivatelTable uzivatele={[mockUzivatel()]} />);

    const table = await screen.findByRole('grid', { name: 'Uživatelé' });

    expect(screen.getByRole('heading', { name: '1 záznam' })).toBeVisible();
    expect(
      within(table)
        .getAllByRole('columnheader')
        .map((header) => header.textContent)
    ).toEqual(['Jméno', 'Role', 'Stav']);
  });

  it('should show the name, the profession in Czech and the status of every worker', async () => {
    renderWithProviders(
      <UzivatelTable
        uzivatele={[
          mockUzivatel({
            uzivatelID: 1,
            fullName: 'Novák Jan',
            role: 'Fyzik',
            aktivni: true,
          }),
          mockUzivatel({
            uzivatelID: 2,
            fullName: 'Dvořák Karel',
            role: 'Lekar',
            aktivni: false,
          }),
        ]}
      />
    );

    const table = await screen.findByRole('grid', { name: 'Uživatelé' });

    expect(getTableRows(table).map(getCellTexts)).toEqual([
      ['Novák Jan', 'Fyzik', 'Aktivní'],
      ['Dvořák Karel', 'Lékař', 'Neaktivní'],
    ]);
  });

  it('should say there are no workers', async () => {
    renderWithProviders(<UzivatelTable uzivatele={[]} />);

    expect(await screen.findByText('Žádné záznamy')).toBeVisible();
  });

  describe('when the user sorts by the profession', () => {
    it('should order the workers by its Czech name', async () => {
      renderWithProviders(
        <UzivatelTable
          uzivatele={[
            mockUzivatel({
              uzivatelID: 1,
              fullName: 'Dvořák Karel',
              role: 'Lekar',
            }),
            mockUzivatel({
              uzivatelID: 2,
              fullName: 'Novák Jan',
              role: 'Fyzik',
            }),
          ]}
        />
      );
      const table = await screen.findByRole('grid', { name: 'Uživatelé' });

      await sortTable(table, 'Role', 'Vzestupné třídění');

      expect(getTableRows(table).map((row) => getCellTexts(row)[0])).toEqual([
        'Novák Jan',
        'Dvořák Karel',
      ]);
    });
  });
});
