import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it } from 'vitest';
import { mockUzivatel } from '../../../../test/mocks/codebooks';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { UzivatelTable } from './UzivatelTable';

describe('UzivatelTable', () => {
  it('should show the title, the number of records and every column', () => {
    renderWithProviders(<UzivatelTable uzivatele={[mockUzivatel()]} />);

    expect(screen.getByRole('heading', { name: 'Uživatelé' })).toBeVisible();
    expect(screen.getByText('1 záznam')).toBeVisible();
    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent)
    ).toEqual([
      expect.stringContaining('Jméno'),
      expect.stringContaining('Role'),
      expect.stringContaining('Stav'),
    ]);
  });

  it('should show the name, the profession in Czech and the status of every worker', () => {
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

    expect(getCells('Novák Jan')).toEqual(['Novák Jan', 'Fyzik', 'Aktivní']);
    expect(getCells('Dvořák Karel')).toEqual([
      'Dvořák Karel',
      'Lékař',
      'Neaktivní',
    ]);
  });

  it('should say there are no workers', () => {
    renderWithProviders(<UzivatelTable uzivatele={[]} />);

    expect(screen.getByText('Žádné záznamy')).toBeVisible();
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

      await userEvent.click(screen.getByRole('button', { name: 'Role' }));

      expect(
        screen
          .getAllByRole('row')
          .slice(1)
          .map((row) => within(row).getAllByRole('cell')[0]?.textContent)
      ).toEqual(['Novák Jan', 'Dvořák Karel']);
    });
  });
});

function getCells(rowName: string): Array<string | null> {
  return within(screen.getByRole('row', { name: new RegExp(rowName) }))
    .getAllByRole('cell')
    .map((cell) => cell.textContent);
}
