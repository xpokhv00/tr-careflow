import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SerieDetail } from '../../../../api/serie';
import { mockUzivatel } from '../../../../test/mocks/codebooks';
import { mockSerieDetail, mockWorkflow } from '../../../../test/mocks/serie';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { SerieEditModal } from './SerieEditModal';

const FYZICI = [
  mockUzivatel({ uzivatelID: 1, fullName: 'Novák Jan', role: 'Fyzik' }),
  mockUzivatel({ uzivatelID: 3, fullName: 'Malá Jana', role: 'Fyzik' }),
];

const LEKARI = [
  mockUzivatel({ uzivatelID: 2, fullName: 'Dvořák Karel', role: 'Lekar' }),
];

type ModalOverrides = Partial<React.ComponentProps<typeof SerieEditModal>>;

describe('SerieEditModal', () => {
  it('should prefill the form with the values of the series', () => {
    renderModal(
      mockSerieDetail({
        name: 'C1',
        ctSimDatum: '2026-03-02',
        zahajeniDatum: '2026-03-20',
        zakresleniDatum: '2026-03-05',
        note: 'Boost',
        workflow: mockWorkflow({
          step2Stazeni: {
            done: true,
            uzivatel: { uzivatelID: 3, fullName: 'Malá Jana', role: 'Fyzik' },
            datumCas: '2026-03-03T08:15:00',
          },
        }),
      })
    );

    expect(
      screen.getByRole('heading', { name: 'Upravit sérii' })
    ).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Název' })).toHaveValue('C1');
    expect(screen.getByLabelText('CT Sim datum')).toHaveValue('02.03.2026');
    expect(screen.getByLabelText('Datum zahájení')).toHaveValue('20.03.2026');
    expect(screen.getByLabelText('Datum zakreslení')).toHaveValue('05.03.2026');
    const stazeni = within(getStepGroup('Stažení'));
    expect(stazeni.getByRole('combobox', { name: 'Fyzik' })).toHaveValue('3');
    expect(stazeni.getByLabelText('Datum stažení')).toHaveValue('03.03.2026');
    expect(stazeni.getByLabelText('Čas stažení')).toHaveValue('08:15');
    expect(screen.getByRole('textbox', { name: 'Poznámka' })).toHaveValue(
      'Boost'
    );
  });

  it('should offer physicists for download and planning and doctors for contouring', () => {
    renderModal(mockSerieDetail());

    const getOptions = (group: string, label: string): Array<string | null> =>
      within(within(getStepGroup(group)).getByRole('combobox', { name: label }))
        .getAllByRole('option')
        .map((option) => option.textContent);

    expect(getOptions('Stažení', 'Fyzik')).toEqual([
      '— žádný —',
      'Novák Jan',
      'Malá Jana',
    ]);
    expect(getOptions('Konturace', 'Lékař')).toEqual([
      '— žádný —',
      'Dvořák Karel',
    ]);
    expect(getOptions('Plánování', 'Fyzik')).toEqual([
      '— žádný —',
      'Novák Jan',
      'Malá Jana',
    ]);
  });

  describe('when the user changes the form and saves', () => {
    it('should submit the whole series with the changes', async () => {
      const onSubmit = vi.fn();
      renderModal(mockSerieDetail({ name: 'C1', ctSimDatum: '2026-03-02' }), {
        onSubmit,
      });
      const konturace = within(getStepGroup('Konturace'));

      await userEvent.type(screen.getByRole('textbox', { name: 'Název' }), 'b');
      await userEvent.selectOptions(
        konturace.getByRole('combobox', { name: 'Lékař' }),
        'Dvořák Karel'
      );
      await userEvent.type(
        konturace.getByLabelText('Datum konturace'),
        '04.03.2026'
      );
      await userEvent.type(konturace.getByLabelText('Čas konturace'), '14:00');
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Poznámka' }),
        'Boost'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(onSubmit).toHaveBeenCalledWith({
        name: 'C1b',
        ctSimDatum: '2026-03-02',
        zahajeniDatum: null,
        zakresleniDatum: null,
        stazeniUzivatelId: null,
        stazenoDatumCas: null,
        konturaceUzivatelId: 2,
        konturaceDatumCas: '2026-03-04T14:00:00',
        planovaniUzivatelId: null,
        planovaniDatumCas: null,
        note: 'Boost',
      });
    });
  });

  describe('when the name is empty', () => {
    it('should not allow saving', async () => {
      renderModal(mockSerieDetail({ name: 'C1' }));

      await userEvent.clear(screen.getByRole('textbox', { name: 'Název' }));

      expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
    });
  });

  describe('when a time is not in the hh:mm format', () => {
    it('should explain the format and not allow saving', async () => {
      renderModal(mockSerieDetail());

      await userEvent.type(
        within(getStepGroup('Plánování')).getByLabelText('Čas plánování'),
        '8:5'
      );

      expect(screen.getByText('Zadejte čas ve formátu hh:mm')).toBeVisible();
      expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
    });
  });

  it('should close when the user cancels', async () => {
    const onClose = vi.fn();
    renderModal(mockSerieDetail(), { onClose });

    await userEvent.click(screen.getByRole('button', { name: 'Zrušit' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('should show progress while the series is being saved', () => {
    renderModal(mockSerieDetail(), { isSaving: true });

    expect(screen.getByText('Ukládání…')).toBeVisible();
  });

  it('should explain why saving failed', () => {
    renderModal(mockSerieDetail(), {
      errorMessages: ['Datum zahájení nesmí být před CT simulací'],
    });

    expect(screen.getByText('Uložení se nezdařilo')).toBeVisible();
    expect(
      screen.getByText('Datum zahájení nesmí být před CT simulací')
    ).toBeVisible();
  });
});

function renderModal(serie: SerieDetail, overrides: ModalOverrides = {}): void {
  renderWithProviders(
    <SerieEditModal
      serie={serie}
      fyzici={FYZICI}
      lekari={LEKARI}
      isSaving={false}
      errorMessages={undefined}
      onSubmit={vi.fn()}
      onClose={vi.fn()}
      {...overrides}
    />
  );
}

function getStepGroup(name: string): HTMLElement {
  return screen.getByRole('group', { name });
}
