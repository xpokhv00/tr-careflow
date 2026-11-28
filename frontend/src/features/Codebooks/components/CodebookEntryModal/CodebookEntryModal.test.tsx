import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { clearInput } from '../../../../test/ui5/interactions';
import { screen } from '../../../../test/ui5/screen';
import { CodebookEntryModal } from './CodebookEntryModal';

type ModalOverrides = Partial<React.ComponentProps<typeof CodebookEntryModal>>;

describe('CodebookEntryModal', () => {
  describe('for a new entry', () => {
    it('should start empty and active and not allow saving without a name', async () => {
      renderModal({ heading: 'Nový urychlovač' });

      expect(
        await screen.findByRole('dialog', { name: 'Nový urychlovač' })
      ).toBeVisible();
      expect(screen.getByRole('textbox', { name: 'Název' })).toHaveValue('');
      expect(screen.getByRole('textbox', { name: 'Poznámka' })).toHaveValue('');
      expect(screen.getByRole('checkbox', { name: 'Aktivní' })).toBeChecked();
      expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();

      await userEvent.type(screen.getByRole('textbox', { name: 'Název' }), ' ');

      expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
    });

    it('should submit what the user filled in', async () => {
      const onSubmit = vi.fn();
      renderModal({ onSubmit });

      await userEvent.type(
        await screen.findByRole('textbox', { name: 'Název' }),
        'LU6'
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Poznámka' }),
        'Elekta Synergy'
      );
      await userEvent.click(screen.getByRole('checkbox', { name: 'Aktivní' }));
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(onSubmit).toHaveBeenCalledWith({
        name: 'LU6',
        note: 'Elekta Synergy',
        aktivni: false,
        planningDays: '',
        requiresVerification: false,
      });
    });
  });

  describe('for an edited entry', () => {
    it('should start with the values of the entry', async () => {
      renderModal({
        heading: 'Upravit urychlovač',
        entry: { id: 4, name: 'LU4', note: 'TrueBeam', aktivni: false },
      });

      expect(
        await screen.findByRole('dialog', { name: 'Upravit urychlovač' })
      ).toBeVisible();
      expect(screen.getByRole('textbox', { name: 'Název' })).toHaveValue('LU4');
      expect(screen.getByRole('textbox', { name: 'Poznámka' })).toHaveValue(
        'TrueBeam'
      );
      expect(
        screen.getByRole('checkbox', { name: 'Aktivní' })
      ).not.toBeChecked();
    });
  });

  describe('for an accelerator or a location', () => {
    it('should not offer the fields of a technique', async () => {
      renderModal({ hasTechnikaFields: false });
      await screen.findByRole('dialog', { name: 'Nový urychlovač' });

      expect(
        screen.queryByRole('spinbutton', { name: 'Počet dnů pro plánování' })
      ).not.toBeInTheDocument();
      expect(
        screen.queryByRole('checkbox', { name: 'Vyžaduje ověření' })
      ).not.toBeInTheDocument();
    });
  });

  describe('for a technique', () => {
    it('should start with its planning days and verification flag', async () => {
      renderModal({
        hasTechnikaFields: true,
        entry: {
          id: 2,
          name: 'VMAT',
          note: undefined,
          aktivni: true,
          planningDays: 5,
          requiresVerification: true,
        },
      });

      expect(
        await screen.findByRole('spinbutton', {
          name: 'Počet dnů pro plánování',
        })
      ).toHaveValue(5);
      expect(
        screen.getByRole('checkbox', { name: 'Vyžaduje ověření' })
      ).toBeChecked();
    });

    it('should submit the planning days and the verification flag', async () => {
      const onSubmit = vi.fn();
      renderModal({ hasTechnikaFields: true, onSubmit });

      await userEvent.type(
        await screen.findByRole('textbox', { name: 'Název' }),
        'SBRT'
      );
      await userEvent.type(
        screen.getByRole('spinbutton', { name: 'Počet dnů pro plánování' }),
        '7'
      );
      await userEvent.click(
        screen.getByRole('checkbox', { name: 'Vyžaduje ověření' })
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(onSubmit).toHaveBeenCalledWith({
        name: 'SBRT',
        note: '',
        aktivni: true,
        planningDays: '7',
        requiresVerification: true,
      });
    });

    it('should submit the planning days the user typed over the old ones', async () => {
      const onSubmit = vi.fn();
      renderModal({
        hasTechnikaFields: true,
        entry: {
          id: 2,
          name: 'VMAT',
          note: undefined,
          aktivni: true,
          planningDays: 5,
          requiresVerification: false,
        },
        onSubmit,
      });
      const planningDays = await screen.findByRole('spinbutton', {
        name: 'Počet dnů pro plánování',
      });

      await clearInput(planningDays);
      await userEvent.type(planningDays, '6');
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(onSubmit).toHaveBeenCalledWith(
        expect.objectContaining({ planningDays: '6' })
      );
    });

    it('should ask for a whole non-negative number and not allow saving other planning days', async () => {
      renderModal({
        hasTechnikaFields: true,
        entry: {
          id: 2,
          name: 'VMAT',
          note: undefined,
          aktivni: true,
          requiresVerification: false,
        },
      });

      await userEvent.type(
        await screen.findByRole('spinbutton', {
          name: 'Počet dnů pro plánování',
        }),
        '-3'
      );

      expect(screen.getByText('Zadejte celé nezáporné číslo')).toBeVisible();
      expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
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

  describe('while the entry is being saved', () => {
    it('should show the progress and allow neither saving again nor cancelling', async () => {
      renderModal({ isSaving: true });

      expect(
        await screen.findByRole('button', { name: 'Ukládání…' })
      ).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Zrušit' })).toBeDisabled();
    });
  });

  it('should explain why saving failed', async () => {
    renderModal({ errorMessages: ['Název už existuje'] });

    expect(await screen.findByRole('alert')).toHaveTextContent(
      'Uložení se nezdařilo Název už existuje'
    );
  });
});

function renderModal(overrides: ModalOverrides = {}): void {
  renderWithProviders(
    <CodebookEntryModal
      heading="Nový urychlovač"
      entry={undefined}
      hasTechnikaFields={false}
      isSaving={false}
      errorMessages={undefined}
      onSubmit={vi.fn()}
      onClose={vi.fn()}
      {...overrides}
    />
  );
}
