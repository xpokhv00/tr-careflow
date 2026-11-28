import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockImportZaznam } from '../../../../test/mocks/import';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import type { ImportActionResult } from '../../hooks/useImportAction';
import { ImportResultModal } from './ImportResultModal';

describe('ImportResultModal', () => {
  const zaznam = mockImportZaznam({
    importZaznamID: 4,
    lastName: 'Svoboda',
    firstName: 'Petr',
    courseId: 'C2.1',
  });

  it.each([
    ['zpracovat', 'Výsledek zpracování'],
    ['zamitnout', 'Zamítnuté záznamy'],
  ] as const)('should title the result of "%s" "%s"', (kind, title) => {
    renderModal({ kind, zaznamy: [zaznam], vysledky: [] });

    expect(screen.getByRole('heading', { name: title })).toBeVisible();
  });

  it('should show what happened to every record', () => {
    renderModal({
      kind: 'zpracovat',
      zaznamy: [zaznam],
      vysledky: [
        {
          importZaznamID: 4,
          stav: 'Zpracovano',
          vysledek: 'Pacient již existoval, založena nová série C2.',
          serieID: 9,
        },
      ],
    });

    expect(getCells('Svoboda Petr')).toEqual([
      'Svoboda Petr · C2.1',
      'Zpracováno',
      'Pacient již existoval, založena nová série C2.',
      'Otevřít sérii',
    ]);
  });

  it('should link a confirmed record to its series', () => {
    renderModal({
      kind: 'zpracovat',
      zaznamy: [zaznam],
      vysledky: [{ importZaznamID: 4, stav: 'Zpracovano', serieID: 9 }],
    });

    expect(screen.getByRole('link', { name: 'Otevřít sérii' })).toHaveAttribute(
      'href',
      '/serie/9'
    );
  });

  it.each(['Duplicita', 'Zamitnuto', 'Chyba'] as const)(
    'should not link a record in the state "%s" to a series',
    (stav) => {
      renderModal({
        kind: 'zpracovat',
        zaznamy: [zaznam],
        vysledky: [{ importZaznamID: 4, stav, serieID: 9 }],
      });

      expect(
        screen.queryByRole('link', { name: 'Otevřít sérii' })
      ).not.toBeInTheDocument();
    }
  );

  it('should name a record that no longer exists by its number', () => {
    renderModal({
      kind: 'zamitnout',
      zaznamy: [zaznam],
      vysledky: [
        { importZaznamID: 99, stav: 'NotFound', vysledek: 'Záznam neexistuje' },
      ],
    });

    expect(getCells('Záznam 99')).toEqual([
      'Záznam 99',
      'Nenalezeno',
      'Záznam neexistuje',
      '–',
    ]);
  });

  it('should close when the user presses the close button', async () => {
    const onClose = vi.fn();
    renderModal({ kind: 'zpracovat', zaznamy: [], vysledky: [] }, onClose);

    await userEvent.click(screen.getByRole('button', { name: 'Zavřít' }));

    expect(onClose).toHaveBeenCalledOnce();
  });
});

function renderModal(
  result: ImportActionResult,
  onClose: () => void = vi.fn()
): void {
  renderWithProviders(<ImportResultModal result={result} onClose={onClose} />);
}

function getCells(rowName: string): Array<string | null> {
  return within(screen.getByRole('row', { name: new RegExp(rowName) }))
    .getAllByRole('cell')
    .map((cell) => cell.textContent);
}
