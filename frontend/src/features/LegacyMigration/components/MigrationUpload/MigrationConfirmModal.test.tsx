import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { getText } from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import { mockRunWithIssues } from '../../test/mocks/migrationRuns';
import { MigrationConfirmModal } from './MigrationConfirmModal';

type ModalOverrides = Partial<
  React.ComponentProps<typeof MigrationConfirmModal>
>;

describe('MigrationConfirmModal', () => {
  it('should name the files and what the check expects to change', async () => {
    renderModal();

    const dialog = await screen.findByRole('dialog', { name: 'Převést data' });

    expect(getText(dialog)).toContain(
      'Data ze souborů 01-codebooks.sql, 02-patients.sql se uloží do RT-CareFlow. Tento krok nelze vrátit zpět.'
    );
    expect(
      within(dialog).getByText(
        'Podle kontroly: nových záznamů 5, aktualizovaných 23, přeskočených 6.'
      )
    ).toBeVisible();
  });

  it('should confirm when the user presses the primary button', async () => {
    const onConfirm = vi.fn();
    renderModal({ onConfirm });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Převést data' })
    );

    expect(onConfirm).toHaveBeenCalledOnce();
  });

  it('should cancel when the user presses the secondary button', async () => {
    const onCancel = vi.fn();
    renderModal({ onCancel });

    await userEvent.click(
      await screen.findByRole('button', { name: 'Zrušit' })
    );

    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('should cancel when the user presses Escape', async () => {
    const onCancel = vi.fn();
    renderModal({ onCancel });
    await screen.findByRole('dialog', { name: 'Převést data' });

    await userEvent.keyboard('{Escape}');

    expect(onCancel).toHaveBeenCalledOnce();
  });

  it('should show the progress and accept no second confirmation while the data is being migrated', async () => {
    renderModal({ isMigrating: true });

    expect(
      await screen.findByRole('button', { name: 'Převádím data…' })
    ).toBeDisabled();
    expect(screen.getByRole('button', { name: 'Zrušit' })).toBeEnabled();
  });

  it('should show why the migration failed', async () => {
    renderModal({ errorMessages: ['Migrace právě probíhá'] });

    expect(await screen.findByText('Převod se nezdařil')).toBeVisible();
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
