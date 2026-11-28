import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { PacientCreateModal } from './PacientCreateModal';

type ModalOverrides = Partial<React.ComponentProps<typeof PacientCreateModal>>;

describe('PacientCreateModal', () => {
  it('should not allow saving until the birth number and both names are filled in', async () => {
    renderModal();

    expect(screen.getByRole('heading', { name: 'Nový pacient' })).toBeVisible();
    expect(screen.getByText('10 číslic, lomítko není nutné')).toBeVisible();
    expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Rodné číslo' }),
      '8001011234'
    );
    await userEvent.type(
      screen.getByRole('textbox', { name: 'Příjmení' }),
      'Svoboda'
    );

    expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Jméno' }),
      'Petr'
    );

    expect(screen.getByRole('button', { name: 'Uložit' })).toBeEnabled();
  });

  describe('when the birth number does not have 10 digits', () => {
    it('should say so and not allow saving', async () => {
      renderModal();

      await userEvent.type(
        screen.getByRole('textbox', { name: 'Rodné číslo' }),
        '80010112'
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Příjmení' }),
        'Svoboda'
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Jméno' }),
        'Petr'
      );

      expect(
        screen.getByText('Zadejte rodné číslo o 10 číslicích')
      ).toBeVisible();
      expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
    });
  });

  describe('when the user fills in the form and saves', () => {
    it('should submit the birth number without the slash and the trimmed names', async () => {
      const onSubmit = vi.fn();
      renderModal({ onSubmit });

      await userEvent.type(
        screen.getByRole('textbox', { name: 'Rodné číslo' }),
        '800101/1234'
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Příjmení' }),
        ' Svoboda '
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Jméno' }),
        'Petr '
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(onSubmit).toHaveBeenCalledWith({
        rodneCislo: '8001011234',
        lastName: 'Svoboda',
        firstName: 'Petr',
      });
    });
  });

  it('should close when the user cancels', async () => {
    const onClose = vi.fn();
    renderModal({ onClose });

    await userEvent.click(screen.getByRole('button', { name: 'Zrušit' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('should show progress while the patient is being saved', () => {
    renderModal({ isSaving: true });

    expect(screen.getByText('Ukládání…')).toBeVisible();
  });

  it('should explain why saving failed', () => {
    renderModal({ errorMessages: ['RodneCislo must be 10 digits'] });

    expect(screen.getByText('Uložení se nezdařilo')).toBeVisible();
    expect(screen.getByText('RodneCislo must be 10 digits')).toBeVisible();
  });
});

function renderModal(overrides: ModalOverrides = {}): void {
  renderWithProviders(
    <PacientCreateModal
      isSaving={false}
      errorMessages={undefined}
      onSubmit={vi.fn()}
      onClose={vi.fn()}
      {...overrides}
    />
  );
}
