import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { clearInput } from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import { PacientSerieCreateModal } from './PacientSerieCreateModal';

type ModalOverrides = Partial<
  React.ComponentProps<typeof PacientSerieCreateModal>
>;

describe('PacientSerieCreateModal', () => {
  it('should name the patient and offer the suggested name of the series', async () => {
    renderModal({ suggestedName: 'C3' });

    const dialog = await screen.findByRole('dialog', { name: 'Nová série' });

    expect(within(dialog).getByText('Svoboda Petr')).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Název série' })).toHaveValue(
      'C3'
    );
    expect(screen.getByRole('button', { name: 'Uložit' })).toBeEnabled();
  });

  it('should not allow saving a series without a name', async () => {
    renderModal({ suggestedName: 'C3' });
    const name = await screen.findByRole('textbox', { name: 'Název série' });

    await clearInput(name);
    await userEvent.type(name, '  ');

    expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
  });

  describe('when the name could not be suggested', () => {
    it('should say so and wait for a name typed by the user', async () => {
      renderModal({ suggestedName: undefined });

      expect(await screen.findByRole('status')).toHaveTextContent(
        'Návrh názvu se nepodařilo načíst. Název můžete zadat ručně.'
      );
      expect(screen.getByRole('textbox', { name: 'Název série' })).toHaveValue(
        ''
      );
      expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
    });
  });

  describe('when the user fills in the form and saves', () => {
    it('should submit the patient, the trimmed name and the CT sim date', async () => {
      const onSubmit = vi.fn();
      renderModal({ suggestedName: 'C3', onSubmit });
      const name = await screen.findByRole('textbox', { name: 'Název série' });

      await clearInput(name);
      await userEvent.type(name, ' C2 ');
      await userEvent.type(screen.getByLabelText('CT Sim datum'), '09.03.2026');
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(onSubmit).toHaveBeenCalledWith({
        pacientId: 4,
        name: 'C2',
        ctSimDatum: '2026-03-09',
      });
    });

    it('should submit the suggested name and no CT sim date when the form was left as it is', async () => {
      const onSubmit = vi.fn();
      renderModal({ suggestedName: 'C1', onSubmit });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Uložit' })
      );

      expect(onSubmit).toHaveBeenCalledWith({
        pacientId: 4,
        name: 'C1',
        ctSimDatum: null,
      });
    });
  });

  it('should close when the user cancels', async () => {
    const onClose = vi.fn();
    renderModal({ onClose });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Zrušit' })
    );

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('should show progress and not allow saving again while the series is being saved', async () => {
    renderModal({ isSaving: true });

    expect(
      await screen.findByRole('button', { name: 'Ukládání…' })
    ).toBeDisabled();
  });

  it('should explain why saving failed', async () => {
    renderModal({ errorMessages: ['Série C1 už u pacienta existuje'] });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Uložení se nezdařilo Série C1 už u pacienta existuje'
    );
  });
});

function renderModal(overrides: ModalOverrides = {}): void {
  renderWithProviders(
    <PacientSerieCreateModal
      pacient={{ pacientID: 4, fullName: 'Svoboda Petr' }}
      suggestedName="C1"
      isSaving={false}
      errorMessages={undefined}
      onSubmit={vi.fn()}
      onClose={vi.fn()}
      {...overrides}
    />
  );
}
