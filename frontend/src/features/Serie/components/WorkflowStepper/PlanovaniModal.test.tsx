import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { PlanovaniModal } from './PlanovaniModal';

type ModalOverrides = Partial<React.ComponentProps<typeof PlanovaniModal>>;

describe('PlanovaniModal', () => {
  it('should name the series and ask for the date and the time of the planning', () => {
    renderModal({ serieName: 'C1', heading: 'Naplánovat' });

    expect(screen.getByRole('heading', { name: 'Naplánovat' })).toBeVisible();
    expect(screen.getByText('C1')).toBeVisible();
    expect(screen.getByLabelText('Datum plánování')).toHaveValue('');
    expect(screen.getByLabelText('Čas plánování')).toHaveValue('');
  });

  it('should prefill the planning that is already recorded', () => {
    renderModal({ plannedAt: '2026-03-10T07:00:00' });

    expect(screen.getByLabelText('Datum plánování')).toHaveValue('10.03.2026');
    expect(screen.getByLabelText('Čas plánování')).toHaveValue('07:00');
  });

  it('should not allow saving until both the date and the time are filled in', async () => {
    renderModal();

    expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
    await userEvent.type(
      screen.getByLabelText('Datum plánování'),
      '10.03.2026'
    );
    await userEvent.tab();

    expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
    await userEvent.type(screen.getByLabelText('Čas plánování'), '07:00');

    expect(screen.getByRole('button', { name: 'Uložit' })).toBeEnabled();
  });

  describe('when the time is not in the hh:mm format', () => {
    it('should explain the format and not allow saving', async () => {
      renderModal({ plannedAt: '2026-03-10T07:00:00' });

      await userEvent.clear(screen.getByLabelText('Čas plánování'));
      await userEvent.type(screen.getByLabelText('Čas plánování'), '7:5');

      expect(screen.getByText('Zadejte čas ve formátu hh:mm')).toBeVisible();
      expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
    });
  });

  describe('when the user saves', () => {
    it('should submit the planning as a local date and time', async () => {
      const onSubmit = vi.fn();
      renderModal({ onSubmit });

      await userEvent.type(
        screen.getByLabelText('Datum plánování'),
        '10.03.2026'
      );
      await userEvent.type(screen.getByLabelText('Čas plánování'), '07:30');
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(onSubmit).toHaveBeenCalledWith('2026-03-10T07:30:00');
    });
  });

  it('should close when the user cancels', async () => {
    const onClose = vi.fn();
    renderModal({ onClose });

    await userEvent.click(screen.getByRole('button', { name: 'Zrušit' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('should show progress while the planning is being saved', () => {
    renderModal({ isSaving: true });

    expect(screen.getByText('Ukládání…')).toBeVisible();
  });

  it('should explain why saving failed', () => {
    renderModal({
      errorMessages: ['Stažení a plánování může měnit pouze fyzik.'],
    });

    expect(screen.getByText('Plánování se nepodařilo uložit')).toBeVisible();
    expect(
      screen.getByText('Stažení a plánování může měnit pouze fyzik.')
    ).toBeVisible();
  });
});

function renderModal(overrides: ModalOverrides = {}): void {
  renderWithProviders(
    <PlanovaniModal
      serieName="C1"
      heading="Naplánovat"
      plannedAt={undefined}
      isSaving={false}
      errorMessages={undefined}
      onSubmit={vi.fn()}
      onClose={vi.fn()}
      {...overrides}
    />
  );
}
