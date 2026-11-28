import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { mockRunWithIssues } from '../../test/mocks/migrationRuns';
import { MigrationConfirmModal } from './MigrationConfirmModal';

type ModalOverrides = Partial<
  React.ComponentProps<typeof MigrationConfirmModal>
>;

describe('MigrationConfirmModal', () => {
  it('should name the files and what the check expects to change', () => {
    renderModal();

    expect(screen.getByRole('heading', { name: 'Převést data' })).toBeVisible();
    expect(screen.getByRole('dialog')).toHaveTextContent(
      'Data ze souborů 01-codebooks.sql, 02-patients.sql se uloží do RT-CareFlow. Tento krok nelze vrátit zpět.'
    );
    expect(screen.getByRole('dialog')).toHaveTextContent(
      'Podle kontroly: nových záznamů 5, aktualizovaných 23, přeskočených 6.'
    );
  });

  it('should confirm when the user presses the primary button', async () => {
    const onConfirm = vi.fn();
    renderModal({ onConfirm });

    await userEvent.click(screen.getByRole('button', { name: 'Převést data' }));

    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('should cancel when the user presses the secondary button', async () => {
    const onCancel = vi.fn();
    renderModal({ onCancel });

    await userEvent.click(screen.getByRole('button', { name: 'Zrušit' }));

    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('should show the progress while the data is being migrated', () => {
    renderModal({ isMigrating: true });

    expect(screen.getByText('Převádím data…')).toBeVisible();
  });

  it('should show why the migration failed', () => {
    renderModal({ errorMessages: ['Migrace právě probíhá'] });

    expect(screen.getByText('Převod se nezdařil')).toBeVisible();
    expect(screen.getByText('Migrace právě probíhá')).toBeVisible();
  });
});

function renderModal(overrides: ModalOverrides = {}): void {
  renderWithProviders(
    <MigrationConfirmModal
      checkedRun={mockRunWithIssues({
        dryRun: true,
        sourceFiles: ['01-codebooks.sql', '02-patients.sql'],
      })}
      isMigrating={false}
      errorMessages={undefined}
      onConfirm={vi.fn()}
      onCancel={vi.fn()}
      {...overrides}
    />
  );
}
