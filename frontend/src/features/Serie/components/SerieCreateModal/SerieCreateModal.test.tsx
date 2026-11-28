import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockPacient } from '../../../../test/mocks/pacient';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { clearInput, getText } from '../../../../test/ui5/interactions';
import { screen } from '../../../../test/ui5/screen';
import { SerieCreateModal } from './SerieCreateModal';

const SVOBODA = mockPacient({ pacientID: 3, fullName: 'Svoboda Petr' });
const CERNA = mockPacient({ pacientID: 4, fullName: 'Černá Eva' });

type ModalProps = React.ComponentProps<typeof SerieCreateModal>;

describe('SerieCreateModal', () => {
  it('should ask for the patient first and keep the rest of the form closed', async () => {
    renderModal();

    expect(
      await screen.findByRole('heading', { name: 'Nová série' })
    ).toBeVisible();
    expect(screen.getByRole('combobox', { name: 'Pacient' })).toBeEnabled();
    expect(screen.getByRole('combobox', { name: 'Pacient' })).toHaveValue('');
    expect(screen.getByRole('textbox', { name: 'Název série' })).toBeDisabled();
    expect(screen.getByLabelText('CT Sim datum')).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
  });

  it('should show the chosen patient', async () => {
    renderModal({ selectedPacient: CERNA });

    expect(
      await screen.findByRole('combobox', { name: 'Pacient' })
    ).toHaveValue('Černá Eva');
  });

  describe('when the user chooses a patient', () => {
    it('should report the patient', async () => {
      const onPacientChange = vi.fn();
      renderModal({ onPacientChange });

      await userEvent.type(
        await screen.findByRole('combobox', { name: 'Pacient' }),
        'Čer'
      );
      await userEvent.click(screen.getByRole('option', { name: 'Černá Eva' }));

      expect(onPacientChange).toHaveBeenCalledWith(CERNA);
    });

    it('should offer only the patients matching what the user types, whatever its accents and case', async () => {
      renderModal();

      await userEvent.type(
        await screen.findByRole('combobox', { name: 'Pacient' }),
        'cer'
      );

      expect(screen.getAllByRole('option').map(getText)).toEqual(['Černá Eva']);
    });

    it('should not report a patient while the user is only typing', async () => {
      const onPacientChange = vi.fn();
      renderModal({ onPacientChange });

      await userEvent.type(
        await screen.findByRole('combobox', { name: 'Pacient' }),
        'Svob'
      );

      expect(onPacientChange).not.toHaveBeenCalled();
    });

    it('should report that no patient is chosen when the user empties the field', async () => {
      const onPacientChange = vi.fn();
      renderModal({ selectedPacient: CERNA, onPacientChange });

      await clearInput(
        await screen.findByRole('combobox', { name: 'Pacient' })
      );

      expect(onPacientChange).toHaveBeenCalledWith(undefined);
    });

    it('should keep the chosen patient when the user leaves a text that matches nobody', async () => {
      const onPacientChange = vi.fn();
      renderModal({ selectedPacient: CERNA, onPacientChange });

      await userEvent.type(
        await screen.findByRole('combobox', { name: 'Pacient' }),
        'xyz'
      );
      await userEvent.tab();

      expect(onPacientChange).not.toHaveBeenCalled();
      expect(screen.getByRole('combobox', { name: 'Pacient' })).toHaveValue(
        'Černá Eva'
      );
    });
  });

  describe('while the patient is being locked and the name suggested', () => {
    it('should say that the suggestion is loading and not allow changing the patient or saving', async () => {
      renderModal({ selectedPacient: CERNA, isPreparing: true });

      expect(
        await screen.findByPlaceholderText('Načítání návrhu…')
      ).toBeDisabled();
      expect(screen.getByRole('combobox', { name: 'Pacient' })).toBeDisabled();
      expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
    });
  });

  describe('when the patient is locked', () => {
    it('should offer the suggested name and allow saving', async () => {
      renderModal({
        selectedPacient: CERNA,
        isPacientLocked: true,
        suggestedName: 'C3',
      });

      expect(
        await screen.findByRole('textbox', { name: 'Název série' })
      ).toHaveValue('C3');
      expect(screen.getByLabelText('CT Sim datum')).toBeEnabled();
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

      await userEvent.click(
        await screen.findByRole('button', { name: 'Uložit' })
      );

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

      await clearInput(
        await screen.findByRole('textbox', { name: 'Název série' })
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Název série' }),
        ' C2 boost '
      );
      await userEvent.type(screen.getByLabelText('CT Sim datum'), '09.03.2026');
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

      await clearInput(
        await screen.findByRole('textbox', { name: 'Název série' })
      );

      expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
    });

    it('should say that the name could not be suggested and hint its format', async () => {
      renderModal({
        selectedPacient: CERNA,
        isPacientLocked: true,
        hasSuggestionError: true,
      });

      expect(
        await screen.findByText(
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
        await screen.findByText('Pacienta právě upravuje Novák Jan.')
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

    await userEvent.click(
      await screen.findByRole('button', { name: 'Zrušit' })
    );

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('should show progress while the series is being saved', async () => {
    renderModal({
      selectedPacient: CERNA,
      isPacientLocked: true,
      isSaving: true,
    });

    expect(
      await screen.findByRole('button', { name: 'Ukládání…' })
    ).toBeDisabled();
  });

  it('should explain why saving failed', async () => {
    renderModal({
      selectedPacient: CERNA,
      isPacientLocked: true,
      errorMessages: ['Série C1 už u pacienta existuje'],
    });

    expect(await screen.findByText('Uložení se nezdařilo')).toBeVisible();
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
