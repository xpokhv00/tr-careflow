import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { screen } from '../../../../test/ui5/screen';
import { PacientCreateModal } from './PacientCreateModal';

type ModalOverrides = Partial<React.ComponentProps<typeof PacientCreateModal>>;

describe('PacientCreateModal', () => {
  it('should not allow saving until the birth number and both names are filled in', async () => {
    renderModal();

    expect(
      await screen.findByRole('dialog', { name: 'Nový pacient' })
    ).toBeVisible();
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
      const rodneCislo = await screen.findByRole('textbox', {
        name: 'Rodné číslo',
      });

      await userEvent.type(rodneCislo, '80010112');
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Příjmení' }),
        'Svoboda'
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Jméno' }),
        'Petr'
      );

      expect(rodneCislo).toBeInvalid();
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
        await screen.findByRole('textbox', { name: 'Rodné číslo' }),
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

    await userEvent.click(
      await screen.findByRole('button', { name: 'Zrušit' })
    );

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('should show progress and not allow saving again while the patient is being saved', async () => {
    renderModal({ isSaving: true });

    expect(
      await screen.findByRole('button', { name: 'Ukládání…' })
    ).toBeDisabled();
  });

  it('should explain why saving failed', async () => {
    renderModal({ errorMessages: ['RodneCislo must be 10 digits'] });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Uložení se nezdařilo RodneCislo must be 10 digits'
    );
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
