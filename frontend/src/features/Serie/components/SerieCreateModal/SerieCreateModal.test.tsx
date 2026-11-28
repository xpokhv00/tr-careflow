import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockPacient } from '../../../../test/mocks/pacient';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { SerieCreateModal } from './SerieCreateModal';

describe('SerieCreateModal', () => {
  const pacienti = [
    mockPacient({ pacientID: 3, fullName: 'Svoboda Petr' }),
    mockPacient({ pacientID: 4, fullName: 'Černá Eva' }),
  ];

  it('should not allow saving until a patient and a name are filled in', async () => {
    renderWithProviders(
      <SerieCreateModal
        pacienti={pacienti}
        isSaving={false}
        errorMessages={undefined}
        onSubmit={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByRole('heading', { name: 'Nová série' })).toBeVisible();
    expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();

    await userEvent.type(
      screen.getByRole('textbox', { name: 'Název série' }),
      'C1'
    );

    expect(screen.getByRole('button', { name: 'Uložit' })).toBeDisabled();
  });

  describe('when the user fills in the form and saves', () => {
    it('should submit the chosen patient, the trimmed name and the CT sim date', async () => {
      const onSubmit = vi.fn();
      renderWithProviders(
        <SerieCreateModal
          pacienti={pacienti}
          isSaving={false}
          errorMessages={undefined}
          onSubmit={onSubmit}
          onClose={vi.fn()}
        />
      );

      await userEvent.click(screen.getByRole('combobox', { name: 'Pacient' }));
      await userEvent.click(screen.getByRole('option', { name: 'Černá Eva' }));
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
      renderWithProviders(
        <SerieCreateModal
          pacienti={pacienti}
          isSaving={false}
          errorMessages={undefined}
          onSubmit={onSubmit}
          onClose={vi.fn()}
        />
      );

      await userEvent.click(screen.getByRole('combobox', { name: 'Pacient' }));
      await userEvent.click(
        screen.getByRole('option', { name: 'Svoboda Petr' })
      );
      await userEvent.type(
        screen.getByRole('textbox', { name: 'Název série' }),
        'C1'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(onSubmit).toHaveBeenCalledWith({
        pacientId: 3,
        name: 'C1',
        ctSimDatum: null,
      });
    });
  });

  describe('when the user types into the patient field', () => {
    it('should offer only the matching patients', async () => {
      renderWithProviders(
        <SerieCreateModal
          pacienti={pacienti}
          isSaving={false}
          errorMessages={undefined}
          onSubmit={vi.fn()}
          onClose={vi.fn()}
        />
      );

      await userEvent.type(
        screen.getByRole('combobox', { name: 'Pacient' }),
        'Čer'
      );

      expect(
        screen.getAllByRole('option').map((option) => option.textContent)
      ).toEqual(['Černá Eva']);
    });
  });

  it('should close when the user cancels', async () => {
    const onClose = vi.fn();
    renderWithProviders(
      <SerieCreateModal
        pacienti={pacienti}
        isSaving={false}
        errorMessages={undefined}
        onSubmit={vi.fn()}
        onClose={onClose}
      />
    );

    await userEvent.click(screen.getByRole('button', { name: 'Zrušit' }));

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('should show progress while the series is being saved', () => {
    renderWithProviders(
      <SerieCreateModal
        pacienti={pacienti}
        isSaving
        errorMessages={undefined}
        onSubmit={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText('Ukládání…')).toBeVisible();
  });

  it('should explain why saving failed', () => {
    renderWithProviders(
      <SerieCreateModal
        pacienti={pacienti}
        isSaving={false}
        errorMessages={['Série C1 už u pacienta existuje']}
        onSubmit={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(screen.getByText('Uložení se nezdařilo')).toBeVisible();
    expect(screen.getByText('Série C1 už u pacienta existuje')).toBeVisible();
  });
});
