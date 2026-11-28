import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockImportZaznam } from '../../../../test/mocks/import';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { getText } from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import type { ImportActionResult } from '../../hooks/useImportAction';
import { ImportResultModal } from './ImportResultModal';

type ModalOverrides = Partial<React.ComponentProps<typeof ImportResultModal>>;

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
  ] as const)('should title the result of "%s" "%s"', async (kind, title) => {
    renderModal({ kind, zaznamy: [zaznam], vysledky: [] });

    expect(await screen.findByRole('dialog', { name: title })).toBeVisible();
  });

  it('should show what happened to every record', async () => {
    renderModal({
      kind: 'zpracovat',
      zaznamy: [
        zaznam,
        mockImportZaznam({
          importZaznamID: 5,
          lastName: 'Černá',
          firstName: 'Eva',
          courseId: 'C1.1',
        }),
      ],
      vysledky: [
        {
          importZaznamID: 4,
          stav: 'Zpracovano',
          vysledek: 'Pacient již existoval, založena nová série C2.',
          serieID: 9,
        },
        {
          importZaznamID: 5,
          stav: 'Duplicita',
          vysledek: 'Série C1 už existuje.',
        },
      ],
    });

    const dialog = await screen.findByRole('dialog', {
      name: 'Výsledek zpracování',
    });

    expect(within(dialog).getAllByRole('listitem').map(getText)).toEqual([
      'Svoboda Petr · C2.1ZpracovánoPacient již existoval, založena nová série C2.Otevřít sérii',
      'Černá Eva · C1.1DuplicitaSérie C1 už existuje.',
    ]);
  });

  it('should ask to open the series of a confirmed record', async () => {
    const onOpenSerie = vi.fn();
    renderModal(
      {
        kind: 'zpracovat',
        zaznamy: [zaznam],
        vysledky: [{ importZaznamID: 4, stav: 'Zpracovano', serieID: 9 }],
      },
      { onOpenSerie }
    );

    await userEvent.click(
      await screen.findByRole('button', { name: 'Otevřít sérii' })
    );

    expect(onOpenSerie).toHaveBeenCalledWith(9);
  });

  it.each(['Duplicita', 'Zamitnuto', 'Chyba'] as const)(
    'should not offer the series of a record in the state "%s"',
    async (stav) => {
      renderModal({
        kind: 'zpracovat',
        zaznamy: [zaznam],
        vysledky: [{ importZaznamID: 4, stav, serieID: 9 }],
      });
      await screen.findByRole('dialog', { name: 'Výsledek zpracování' });

      expect(
        screen.queryByRole('button', { name: 'Otevřít sérii' })
      ).not.toBeInTheDocument();
    }
  );

  it('should name a record that no longer exists by its number', async () => {
    renderModal({
      kind: 'zamitnout',
      zaznamy: [zaznam],
      vysledky: [
        { importZaznamID: 99, stav: 'NotFound', vysledek: 'Záznam neexistuje' },
      ],
    });

    const dialog = await screen.findByRole('dialog', {
      name: 'Zamítnuté záznamy',
    });

    expect(within(dialog).getAllByRole('listitem').map(getText)).toEqual([
      'Záznam 99NenalezenoZáznam neexistuje',
    ]);
  });

  it('should close when the user presses the close button', async () => {
    const onClose = vi.fn();
    renderModal({ kind: 'zpracovat', zaznamy: [], vysledky: [] }, { onClose });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Zavřít' })
    );

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('should close when the user presses Escape', async () => {
    const onClose = vi.fn();
    renderModal({ kind: 'zpracovat', zaznamy: [], vysledky: [] }, { onClose });
    await screen.findByRole('dialog', { name: 'Výsledek zpracování' });

    await userEvent.keyboard('{Escape}');

    expect(onClose).toHaveBeenCalledOnce();
  });
});

function renderModal(
  result: ImportActionResult,
  overrides: ModalOverrides = {}
): void {
  renderWithProviders(
    <ImportResultModal
      result={result}
      onOpenSerie={vi.fn()}
      onClose={vi.fn()}
      {...overrides}
    />
  );
}
