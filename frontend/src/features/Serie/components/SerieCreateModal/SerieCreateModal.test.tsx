import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockPacient } from '../../../../test/mocks/pacient';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { SerieCreateModal } from './SerieCreateModal';

const SVOBODA = mockPacient({ pacientID: 3, fullName: 'Svoboda Petr' });
const CERNA = mockPacient({ pacientID: 4, fullName: 'Černá Eva' });

type ModalProps = React.ComponentProps<typeof SerieCreateModal>;

describe('SerieCreateModal', () => {
  it('should ask for the patient first and keep the rest of the form closed', () => {
    renderModal();

    expect(screen.getByRole('heading', { name: 'Nová série' })).toBeVisible();
    expect(screen.getByRole('combobox', { name: 'Pacient' })).toBeEnabled();
    expect(screen.getByRole('textbox', { name: 'Název série' })).toBeDisabled();
    expect(
      screen.getByRole('textbox', { name: 'CT Sim datum' })
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
  });

  describe('when the user chooses a patient', () => {
    it('should report the patient', async () => {
      const onPacientChange = vi.fn();
      renderModal({ onPacientChange });

      await userEvent.click(screen.getByRole('combobox', { name: 'Pacient' }));
      await userEvent.click(screen.getByRole('option', { name: 'Černá Eva' }));

      expect(onPacientChange).toHaveBeenCalledWith(CERNA);
    });

    it('should offer only the patients matching what the user types', async () => {
      renderModal();

      await userEvent.type(
        screen.getByRole('combobox', { name: 'Pacient' }),
        'Čer'
      );

      expect(
        screen.getAllByRole('option').map((option) => option.textContent)
      ).toEqual(['Černá Eva']);
    });

    it('should report that no patient is chosen when the selection is cleared', async () => {
      const onPacientChange = vi.fn();
      renderModal({ selectedPacient: CERNA, onPacientChange });

      await userEvent.click(
        screen.getByRole('button', { name: 'Zrušit výběr' })
      );

      expect(onPacientChange).toHaveBeenCalledWith(undefined);
    });
  });

  describe('while the patient is being locked and the name suggested', () => {
    it('should say that the suggestion is loading and not allow changing the patient or saving', () => {
      renderModal({ selectedPacient: CERNA, isPreparing: true });

      expect(screen.getByPlaceholderText('Načítání návrhu…')).toBeDisabled();
      expect(screen.getByRole('combobox', { name: 'Pacient' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
    });
  });

  describe('when the patient is locked', () => {
    it('should offer the suggested name and allow saving', () => {
      renderModal({
        selectedPacient: CERNA,
        isPacientLocked: true,
        suggestedName: 'C3',
      });

      expect(screen.getByRole('textbox', { name: 'Název série' })).toHaveValue(
        'C3'
      );
      expect(
        screen.getByRole('textbox', { name: 'CT Sim datum' })
      ).toBeEnabled();
      expect(screen.getByRole('button', { name: 'Uložit' })).toBeEnabled();
    });

    it('should submit the suggested name for the chosen patient without a CT sim date', async () => {
      const onSubmit = vi.fn();
      renderModal({
        selectedPacient: SVOBODA,
        isPacientLocked: true,
        suggestedName: 'C3',
        onSubmit,
      });

      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(onSubmit).toHaveBeenCalledWith({
        pacientId: 3,
        name: 'C3',
        ctSimDatum: null,
      });
    });

    it('should submit the trimmed name typed by the user and the CT sim date', async () => {
      const onSubmit = vi.fn();
      renderModal({
        selectedPacient: CERNA,
        isPacientLocked: true,
        suggestedName: 'C3',
        onSubmit,
      });

      await userEvent.clear(
        screen.getByRole('textbox', { name: 'Název série' })
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Název série' }),
        ' C2 boost '
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'CT Sim datum' }),
        '09.03.2026'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(onSubmit).toHaveBeenCalledWith({
        pacientId: 4,
        name: 'C2 boost',
        ctSimDatum: '2026-03-09',
      });
    });

    it('should not allow saving when the user empties the name', async () => {
      renderModal({
        selectedPacient: CERNA,
        isPacientLocked: true,
        suggestedName: 'C3',
      });

      await userEvent.clear(
        screen.getByRole('textbox', { name: 'Název série' })
      );

      expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
    });

    it('should say that the name could not be suggested and hint its format', () => {
      renderModal({
        selectedPacient: CERNA,
        isPacientLocked: true,
        hasSuggestionError: true,
      });

      expect(
        screen.getByText(
          'Návrh názvu se nepodařilo načíst. Název můžete zadat ručně.'
        )
      ).toBeVisible();
      expect(screen.getByPlaceholderText('např. C1')).toHaveValue('');
      expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
    });
  });

  describe('when the patient could not be locked', () => {
    it('should say who is editing the patient, keep the form closed and offer to try again', async () => {
      const onRetryLock = vi.fn();
      renderModal({
        selectedPacient: CERNA,
        lockFailure: { reason: 'heldByOther', holder: 'Novák Jan' },
        onRetryLock,
      });

      expect(
        screen.getByText('Pacienta právě upravuje Novák Jan.')
      ).toBeVisible();
      expect(
        screen.getByRole('textbox', { name: 'Název série' })
      ).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
      await userEvent.click(
        screen.getByRole('button', { name: 'Zkusit znovu' })
      );

      expect(onRetryLock).toHaveBeenCalledOnce();
    });
  });

  it('should close when the user cancels', async () => {
    const onClose = vi.fn();
    renderModal({ onClose });

    await userEvent.click(screen.getByRole('button', { name: 'Zrušit' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('should show progress while the series is being saved', () => {
    renderModal({
      selectedPacient: CERNA,
      isPacientLocked: true,
      isSaving: true,
    });

    expect(screen.getByText('Ukládání…')).toBeVisible();
  });

  it('should explain why saving failed', () => {
    renderModal({
      selectedPacient: CERNA,
      isPacientLocked: true,
      errorMessages: ['Série C1 už u pacienta existuje'],
    });

    expect(screen.getByText('Uložení se nezdařilo')).toBeVisible();
    expect(screen.getByText('Série C1 už u pacienta existuje')).toBeVisible();
  });
});

function renderModal(overrides: Partial<ModalProps> = {}): void {
  renderWithProviders(
    <SerieCreateModal
      pacienti={[SVOBODA, CERNA]}
      selectedPacient={undefined}
      suggestedName={undefined}
      lockFailure={undefined}
      hasSuggestionError={false}
      isPacientLocked={false}
      isPreparing={false}
      isSaving={false}
      errorMessages={undefined}
      onPacientChange={vi.fn()}
      onRetryLock={vi.fn()}
      onSubmit={vi.fn()}
      onClose={vi.fn()}
      {...overrides}
    />
  );
}
