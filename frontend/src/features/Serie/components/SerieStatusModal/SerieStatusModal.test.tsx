import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockSerieListItem } from '../../../../test/mocks/serie';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { SerieStatusModal } from './SerieStatusModal';

describe('SerieStatusModal', () => {
  const serie = mockSerieListItem({
    name: 'C1',
    pacientFullName: 'Svoboda Petr',
  });

  it('should ask to confirm archiving of an active series', () => {
    renderWithProviders(
      <SerieStatusModal
        serie={serie}
        isPending={false}
        hasError={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(
      screen.getByRole('heading', { name: 'Archivovat sérii' })
    ).toBeVisible();
    expect(screen.getByRole('dialog')).toHaveTextContent(
      'Archivovat sérii C1 (Svoboda Petr)?'
    );
    expect(screen.getByRole('button', { name: 'Archivovat' })).toBeVisible();
  });

  it('should ask to confirm restoring of an archived series', () => {
    renderWithProviders(
      <SerieStatusModal
        serie={{ ...serie, archivovano: true }}
        isPending={false}
        hasError={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(
      screen.getByRole('heading', { name: 'Obnovit sérii' })
    ).toBeVisible();
    expect(screen.getByRole('dialog')).toHaveTextContent(
      'Obnovit sérii C1 (Svoboda Petr)?'
    );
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

    await userEvent.click(screen.getByRole('button', { name: 'Archivovat' }));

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

    await userEvent.click(screen.getByRole('button', { name: 'Zrušit' }));

    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('should show progress while the change is being saved', () => {
    renderWithProviders(
      <SerieStatusModal
        serie={serie}
        isPending
        hasError={false}
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(screen.getByText('Ukládání…')).toBeVisible();
  });

  it('should explain that the change failed', () => {
    renderWithProviders(
      <SerieStatusModal
        serie={serie}
        isPending={false}
        hasError
        onConfirm={vi.fn()}
        onCancel={vi.fn()}
      />
    );

    expect(screen.getByText('Změna stavu se nezdařila')).toBeVisible();
  });
});
