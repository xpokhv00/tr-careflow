import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { PacientSerieCreateModal } from './PacientSerieCreateModal';

type ModalOverrides = Partial<
  React.ComponentProps<typeof PacientSerieCreateModal>
>;

describe('PacientSerieCreateModal', () => {
  it('should name the patient and not allow saving until the series has a name', async () => {
    renderModal();

    expect(screen.getByRole('heading', { name: 'Nová série' })).toBeVisible();
    expect(screen.getByText('Svoboda Petr')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Název série' }),
      '  '
    );

    expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
  });

  describe('when the user fills in the form and saves', () => {
    it('should submit the patient, the trimmed name and the CT sim date', async () => {
      const onSubmit = vi.fn();
      renderModal({ onSubmit });

      await userEvent.type(
        screen.getByRole('textbox', { name: 'Název série' }),
        ' C2 '
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'CT Sim datum' }),
        '09.03.2026'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(onSubmit).toHaveBeenCalledWith({
        pacientId: 4,
        name: 'C2',
        ctSimDatum: '2026-03-09',
      });
    });

    it('should submit no CT sim date when it was left empty', async () => {
      const onSubmit = vi.fn();
      renderModal({ onSubmit });

      await userEvent.type(
        screen.getByRole('textbox', { name: 'Název série' }),
        'C1'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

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

    await userEvent.click(screen.getByRole('button', { name: 'Zrušit' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('should show progress while the series is being saved', () => {
    renderModal({ isSaving: true });

    expect(screen.getByText('Ukládání…')).toBeVisible();
  });

  it('should explain why saving failed', () => {
    renderModal({ errorMessages: ['Série C1 už u pacienta existuje'] });

    expect(screen.getByText('Uložení se nezdařilo')).toBeVisible();
    expect(screen.getByText('Série C1 už u pacienta existuje')).toBeVisible();
  });
});

function renderModal(overrides: ModalOverrides = {}): void {
  renderWithProviders(
    <PacientSerieCreateModal
      pacient={{ pacientID: 4, fullName: 'Svoboda Petr' }}
      isSaving={false}
      errorMessages={undefined}
      onSubmit={vi.fn()}
      onClose={vi.fn()}
      {...overrides}
    />
  );
}
