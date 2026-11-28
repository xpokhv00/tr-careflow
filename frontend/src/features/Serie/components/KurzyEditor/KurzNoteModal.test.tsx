import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockKurz } from '../../../../test/mocks/kurz';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { clearInput } from '../../../../test/ui5/interactions';
import { screen } from '../../../../test/ui5/screen';
import { KurzNoteModal } from './KurzNoteModal';

describe('KurzNoteModal', () => {
  it('should show the course name and its current note', async () => {
    renderWithProviders(
      <KurzNoteModal
        kurz={mockKurz({ name: 'C1.1', note: 'Boost' })}
        isSaving={false}
        hasError={false}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(
      await screen.findByRole('heading', { name: 'Poznámka ke kurzu' })
    ).toBeVisible();
    expect(screen.getByText('C1.1')).toBeVisible();
    expect(screen.getByRole('textbox', { name: 'Poznámka' })).toHaveValue(
      'Boost'
    );
  });

  it('should not allow saving an unchanged note', async () => {
    renderWithProviders(
      <KurzNoteModal
        kurz={mockKurz({ note: 'Boost' })}
        isSaving={false}
        hasError={false}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(
      await screen.findByRole('button', { name: 'Uložit' })
    ).toBeDisabled();
  });

  describe('when the user changes the note and saves', () => {
    it('should submit the new note', async () => {
      const onSave = vi.fn();
      renderWithProviders(
        <KurzNoteModal
          kurz={mockKurz({ note: 'Boost' })}
          isSaving={false}
          hasError={false}
          onSave={onSave}
          onClose={vi.fn()}
        />
      );

      await userEvent.type(
        await screen.findByRole('textbox', { name: 'Poznámka' }),
        ' 2x'
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(onSave).toHaveBeenCalledWith('Boost 2x');
    });
  });

  describe('when the user removes the note and saves', () => {
    it('should submit an empty note', async () => {
      const onSave = vi.fn();
      renderWithProviders(
        <KurzNoteModal
          kurz={mockKurz({ note: 'Boost' })}
          isSaving={false}
          hasError={false}
          onSave={onSave}
          onClose={vi.fn()}
        />
      );

      await clearInput(
        await screen.findByRole('textbox', { name: 'Poznámka' })
      );
      await userEvent.click(screen.getByRole('button', { name: 'Uložit' }));

      expect(onSave).toHaveBeenCalledWith('');
    });
  });

  it('should close when the user cancels', async () => {
    const onClose = vi.fn();
    renderWithProviders(
      <KurzNoteModal
        kurz={mockKurz()}
        isSaving={false}
        hasError={false}
        onSave={vi.fn()}
        onClose={onClose}
      />
    );

    await userEvent.click(
      await screen.findByRole('button', { name: 'Zrušit' })
    );

    expect(onClose).toHaveBeenCalledOnce();
  });

  it('should lock the note and show progress while it is being saved', async () => {
    renderWithProviders(
      <KurzNoteModal
        kurz={mockKurz({ note: 'Boost' })}
        isSaving
        hasError={false}
        onSave={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(
      await screen.findByRole('textbox', { name: 'Poznámka' })
    ).toHaveAttribute('readonly');
    expect(screen.getByRole('button', { name: 'Ukládání…' })).toBeDisabled();
  });

  it('should explain that the note could not be saved', async () => {
    renderWithProviders(
      <KurzNoteModal
        kurz={mockKurz()}
        isSaving={false}
        hasError
        onSave={vi.fn()}
        onClose={vi.fn()}
      />
    );

    expect(
      await screen.findByText('Poznámku se nepodařilo uložit')
    ).toBeVisible();
  });
});
