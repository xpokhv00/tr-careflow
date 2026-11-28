import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import type { SerieDetail } from '../../../../api/serie';
import { mockSerieDetail } from '../../../../test/mocks/serie';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { clearInput } from '../../../../test/ui5/interactions';
import { screen } from '../../../../test/ui5/screen';
import { SerieEditModal } from './SerieEditModal';

type ModalOverrides = Partial<React.ComponentProps<typeof SerieEditModal>>;

describe('SerieEditModal', () => {
  it('should prefill the form with the name, the CT simulation and the note of the series', async () => {
    renderModal(
      mockSerieDetail({
        name: 'C1',
        ctSimDatum: '2026-03-02',
        note: 'Boost',
      })
    );

    expect(
      await screen.findByRole('heading', { name: 'Upravit sérii' })
    ).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Název' })).toHaveValue('C1');
    expect(screen.getByLabelText('CT Sim datum')).toHaveValue('02.03.2026');
    expect(screen.getByRole('textbox', { name: 'Poznámka' })).toHaveValue(
      'Boost'
    );
  });

  it('should not offer to change the workflow stages, which are recorded by their own actions', async () => {
    renderModal(mockSerieDetail());
    await screen.findByRole('dialog', { name: 'Upravit sérii' });

    expect(
      screen
        .getAllByRole('textbox')
        .map((field) => field.getAttribute('aria-label'))
    ).toEqual(['Název', 'CT Sim datum', 'Poznámka']);
    expect(screen.queryByRole('combobox')).not.toBeInTheDocument();
  });

  describe('when the user changes the form and saves', () => {
    it('should submit the changes and keep every workflow stage as it is', async () => {
      const onSubmit = vi.fn();
      renderModal(mockSerieDetail({ name: 'C1', ctSimDatum: '2026-03-02' }), {
        onSubmit,
      });

      await userEvent.type(
        await screen.findByRole('textbox', { name: 'Název' }),
        'b'
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Poznámka' }),
        'Boost'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(onSubmit).toHaveBeenCalledWith({
        name: 'C1b',
        ctSimDatum: '2026-03-02',
        note: 'Boost',
        preserveFyzikStages: true,
        preserveZakresleni: true,
        preserveZahajeni: true,
      });
    });
  });

  describe('when the name is empty', () => {
    it('should not allow saving', async () => {
      renderModal(mockSerieDetail({ name: 'C1' }));

      await clearInput(await screen.findByRole('textbox', { name: 'Název' }));

      expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
    });
  });

  it('should close when the user cancels', async () => {
    const onClose = vi.fn();
    renderModal(mockSerieDetail(), { onClose });

    await userEvent.click(await screen.findByRole('button', { name: 'Zrušit' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('should show progress while the series is being saved', async () => {
    renderModal(mockSerieDetail(), { isSaving: true });

    expect(
      await screen.findByRole('button', { name: 'Ukládání…' })
    ).toBeDisabled();
  });

  it('should explain why saving failed', async () => {
    renderModal(mockSerieDetail(), {
      errorMessages: ['Název je povinný'],
    });

    expect(await screen.findByText('Uložení se nezdařilo')).toBeVisible();
    expect(screen.getByText('Název je povinný')).toBeVisible();
  });
});

function renderModal(serie: SerieDetail, overrides: ModalOverrides = {}): void {
  renderWithProviders(
    <SerieEditModal
      serie={serie}
      isSaving={false}
      errorMessages={undefined}
      onSubmit={vi.fn()}
      onClose={vi.fn()}
      {...overrides}
    />
  );
}
