import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { clearInput } from '../../../../test/ui5/interactions';
import { screen } from '../../../../test/ui5/screen';
import { KurzCreateModal } from './KurzCreateModal';

type ModalOverrides = Partial<React.ComponentProps<typeof KurzCreateModal>>;

describe('KurzCreateModal', () => {
  it('should name the series and offer the suggested name of the course', async () => {
    renderModal({ serieName: 'C1', suggestedName: 'C1.3' });

    expect(
      await screen.findByRole('heading', { name: 'Nový kurz' })
    ).toBeVisible();
    expect(screen.getByText('C1')).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Název kurzu' })).toHaveValue(
      'C1.3'
    );
    expect(screen.getByRole('button', { name: 'Uložit' })).toBeEnabled();
  });

  describe('when the name could not be suggested', () => {
    it('should say so and wait for a name typed by the user', async () => {
      renderModal({ suggestedName: undefined });

      expect(
        await screen.findByText(
          'Návrh názvu se nepodařilo načíst. Název můžete zadat ručně.'
        )
      ).toBeVisible();
      expect(screen.getByRole('textbox', { name: 'Název kurzu' })).toHaveValue(
        ''
      );
      expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Název kurzu' }),
        'C1.1'
      );

      expect(screen.getByRole('button', { name: 'Uložit' })).toBeEnabled();
    });
  });

  describe('when the user saves', () => {
    it('should submit the suggested name', async () => {
      const onSubmit = vi.fn();
      renderModal({ suggestedName: 'C1.3', onSubmit });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Uložit' })
      );

      expect(onSubmit).toHaveBeenCalledWith('C1.3');
    });

    it('should submit the trimmed name typed by the user', async () => {
      const onSubmit = vi.fn();
      renderModal({ suggestedName: 'C1.3', onSubmit });

      await clearInput(
        await screen.findByRole('textbox', { name: 'Název kurzu' })
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Název kurzu' }),
        ' C1 boost '
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(onSubmit).toHaveBeenCalledWith('C1 boost');
    });
  });

  it('should not allow saving a course without a name', async () => {
    renderModal({ suggestedName: 'C1.3' });

    await clearInput(
      await screen.findByRole('textbox', { name: 'Název kurzu' })
    );

    expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
  });

  it('should close when the user cancels', async () => {
    const onClose = vi.fn();
    renderModal({ onClose });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Zrušit' })
    );

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('should show progress while the course is being saved', async () => {
    renderModal({ isSaving: true });

    expect(
      await screen.findByRole('button', { name: 'Ukládání…' })
    ).toBeDisabled();
  });

  it('should explain why saving failed', async () => {
    renderModal({ errorMessages: ['Kurz C1.3 už v sérii existuje'] });

    expect(await screen.findByText('Kurz se nepodařilo uložit')).toBeVisible();
    expect(screen.getByText('Kurz C1.3 už v sérii existuje')).toBeVisible();
  });
});

function renderModal(overrides: ModalOverrides = {}): void {
  renderWithProviders(
    <KurzCreateModal
      serieName="C1"
      suggestedName="C1.1"
      isSaving={false}
      errorMessages={undefined}
      onSubmit={vi.fn()}
      onClose={vi.fn()}
      {...overrides}
    />
  );
}
