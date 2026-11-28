import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { screen, within } from '../../../test/ui5/screen';
import { FormDialog } from './FormDialog';

type DialogOverrides = Partial<React.ComponentProps<typeof FormDialog>>;

describe('FormDialog', () => {
  it('should show the title, what the dialog is about and its content', async () => {
    renderDialog({ title: 'Nový kurz', subtitle: 'C1' });

    const dialog = await screen.findByRole('dialog', { name: 'Nový kurz' });

    expect(
      within(dialog).getByRole('heading', { name: 'Nový kurz' })
    ).toBeVisible();
    expect(within(dialog).getByText('C1')).toBeVisible();
    expect(within(dialog).getByText('Obsah formuláře')).toBeVisible();
  });

  describe('when the user submits', () => {
    it('should report it and leave closing to the caller', async () => {
      const onSubmit = vi.fn();
      const onClose = vi.fn();
      renderDialog({ submitText: 'Archivovat', onSubmit, onClose });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Archivovat' })
      );

      expect(onSubmit).toHaveBeenCalledOnce();
      expect(onClose).not.toHaveBeenCalled();
    });

    it('should not allow it while submitting is disabled', async () => {
      renderDialog({ isSubmitDisabled: true });

      expect(
        await screen.findByRole('button', { name: 'Uložit' })
      ).toBeDisabled();
    });
  });

  describe('when the user cancels', () => {
    it('should ask to close', async () => {
      const onClose = vi.fn();
      renderDialog({ onClose });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Zrušit' })
      );

      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  describe('when the user presses Escape', () => {
    it('should ask to close', async () => {
      const onClose = vi.fn();
      renderDialog({ onClose });
      await screen.findByRole('dialog', { name: 'Upravit sérii' });

      await userEvent.keyboard('{Escape}');

      expect(onClose).toHaveBeenCalledOnce();
    });
  });

  describe('while the form is being submitted', () => {
    it('should show the progress and allow neither submitting again nor cancelling', async () => {
      renderDialog({ isSubmitting: true });

      expect(
        await screen.findByRole('button', { name: 'Ukládání…' })
      ).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Zrušit' })).toBeDisabled();
    });

    it('should stay open when the user presses Escape', async () => {
      const onClose = vi.fn();
      renderDialog({ isSubmitting: true, onClose });
      await screen.findByRole('dialog', { name: 'Upravit sérii' });

      await userEvent.keyboard('{Escape}');

      expect(onClose).not.toHaveBeenCalled();
      expect(
        screen.getByRole('dialog', { name: 'Upravit sérii' })
      ).toBeVisible();
    });
  });
});

function renderDialog(overrides: DialogOverrides = {}): void {
  renderWithProviders(
    <FormDialog
      title="Upravit sérii"
      submitText="Uložit"
      isSubmitting={false}
      onSubmit={vi.fn()}
      onClose={vi.fn()}
      {...overrides}
    >
      <p>Obsah formuláře</p>
    </FormDialog>
  );
}
