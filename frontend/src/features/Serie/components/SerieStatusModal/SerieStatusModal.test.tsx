import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockSerieListItem } from '../../../../test/mocks/serie';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { getText } from '../../../../test/ui5/interactions';
import { screen } from '../../../../test/ui5/screen';
import { SerieStatusModal } from './SerieStatusModal';

describe('SerieStatusModal', () => {
  const serie = mockSerieListItem({
    name: 'C1',
    pacientFullName: 'Svoboda Petr',
  });

  it('should ask to confirm archiving of an active series', async () => {
    renderWithProviders(
      <SerieStatusModal
        serie={serie}
        isPending={false}
        hasError={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    const dialog = await screen.findByRole('dialog', {
      name: 'Archivovat sérii',
    });

    expect(
      screen.getByRole('heading', { name: 'Archivovat sérii' })
    ).toBeVisible();
    expect(getText(dialog)).toContain('Archivovat sérii C1 (Svoboda Petr)?');
    expect(screen.getByRole('button', { name: 'Archivovat' })).toBeVisible();
  });

  it('should ask to confirm restoring of an archived series', async () => {
    renderWithProviders(
      <SerieStatusModal
        serie={{ ...serie, archivovano: true }}
        isPending={false}
        hasError={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    const dialog = await screen.findByRole('dialog', { name: 'Obnovit sérii' });

    expect(
      screen.getByRole('heading', { name: 'Obnovit sérii' })
    ).toBeVisible();
    expect(getText(dialog)).toContain('Obnovit sérii C1 (Svoboda Petr)?');
    expect(screen.getByRole('button', { name: 'Obnovit' })).toBeVisible();
  });

  it('should confirm when the user presses the primary button', async () => {
    const onConfirm = vi.fn();
    renderWithProviders(
      <SerieStatusModal
        serie={serie}
        isPending={false}
        hasError={false}
        onConfirm={onConfirm}
        onCancel={vi.fn()}
      />
    );

    await userEvent.click(
      await screen.findByRole('button', { name: 'Archivovat' })
    );

    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('should cancel when the user presses the secondary button', async () => {
    const onCancel = vi.fn();
    renderWithProviders(
      <SerieStatusModal
        serie={serie}
        isPending={false}
        hasError={false}
        onConfirm={vi.fn()}
        onCancel={onCancel}
      />
    );

    await userEvent.click(await screen.findByRole('button', { name: 'Zrušit' }));

    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('should show progress while the change is being saved', async () => {
    renderWithProviders(
      <SerieStatusModal
        serie={serie}
        isPending
        hasError={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(
      await screen.findByRole('button', { name: 'Ukládání…' })
    ).toBeDisabled();
  });

  it('should explain that the change failed', async () => {
    renderWithProviders(
      <SerieStatusModal
        serie={serie}
        isPending={false}
        hasError
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(await screen.findByText('Změna stavu se nezdařila')).toBeVisible();
  });
});
