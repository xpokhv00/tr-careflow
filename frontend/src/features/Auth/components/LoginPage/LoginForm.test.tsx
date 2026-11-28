import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockAuthUser } from '../../../../test/mocks/session';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import {
  getOptionNames,
  selectOption,
} from '../../../../test/ui5/interactions';
import { screen } from '../../../../test/ui5/screen';
import { LoginForm } from './LoginForm';

describe('LoginForm', () => {
  const users = [
    mockAuthUser({ uzivatelID: 1, fullName: 'Novák Jan', role: 'Fyzik' }),
    mockAuthUser({ uzivatelID: 2, fullName: 'Dvořák Karel', role: 'Lekar' }),
  ];

  it('should offer every user together with their role', async () => {
    renderWithProviders(
      <LoginForm
        users={users}
        hasUsersError={false}
        hasLoginError={false}
        isSubmitting={false}
        onSubmit={vi.fn()}
      />
    );

    expect(
      await screen.findByRole('heading', { name: 'RT-CareFlow' })
    ).toBeVisible();
    expect(screen.getByText('Přihlášení (vývojové prostředí)')).toBeVisible();
    expect(
      await getOptionNames(screen.getByRole('combobox', { name: 'Uživatel' }))
    ).toEqual(['Novák Jan (fyzik)', 'Dvořák Karel (lékař)']);
  });

  it('should preselect the first user', async () => {
    renderWithProviders(
      <LoginForm
        users={users}
        hasUsersError={false}
        hasLoginError={false}
        isSubmitting={false}
        onSubmit={vi.fn()}
      />
    );

    expect(
      await screen.findByRole('combobox', { name: 'Uživatel' })
    ).toHaveTextContent('Novák Jan (fyzik)');
  });

  describe('when the user submits without choosing anybody', () => {
    it('should log in as the first user', async () => {
      const onSubmit = vi.fn();
      renderWithProviders(
        <LoginForm
          users={users}
          hasUsersError={false}
          hasLoginError={false}
          isSubmitting={false}
          onSubmit={onSubmit}
        />
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Přihlásit se' })
      );

      expect(onSubmit).toHaveBeenCalledWith(1);
    });
  });

  describe('when the user chooses somebody and submits', () => {
    it('should log in as the chosen user', async () => {
      const onSubmit = vi.fn();
      renderWithProviders(
        <LoginForm
          users={users}
          hasUsersError={false}
          hasLoginError={false}
          isSubmitting={false}
          onSubmit={onSubmit}
        />
      );

      await selectOption(
        await screen.findByRole('combobox', { name: 'Uživatel' }),
        'Dvořák Karel (lékař)'
      );
      await userEvent.click(
        screen.getByRole('button', { name: 'Přihlásit se' })
      );

      expect(onSubmit).toHaveBeenCalledWith(2);
    });
  });

  describe('when the users could not be loaded', () => {
    it('should explain the problem and not allow logging in', async () => {
      renderWithProviders(
        <LoginForm
          users={[]}
          hasUsersError
          hasLoginError={false}
          isSubmitting={false}
          onSubmit={vi.fn()}
        />
      );

      expect(
        screen.getByText('Nepodařilo se načíst seznam uživatelů')
      ).toBeVisible();
      expect(
        await screen.findByRole('combobox', { name: 'Uživatel' })
      ).toHaveAttribute('aria-disabled', 'true');
      expect(
        screen.getByRole('button', { name: 'Přihlásit se' })
      ).toBeDisabled();
    });
  });

  describe('when logging in failed', () => {
    it('should explain the problem', () => {
      renderWithProviders(
        <LoginForm
          users={users}
          hasUsersError={false}
          hasLoginError
          isSubmitting={false}
          onSubmit={vi.fn()}
        />
      );

      expect(screen.getByText('Přihlášení se nezdařilo')).toBeVisible();
    });
  });

  describe('while logging in', () => {
    it('should show progress on the submit button and block it', async () => {
      renderWithProviders(
        <LoginForm
          users={users}
          hasUsersError={false}
          hasLoginError={false}
          isSubmitting
          onSubmit={vi.fn()}
        />
      );

      expect(
        await screen.findByRole('button', { name: 'Přihlašování…' })
      ).toBeDisabled();
      expect(
        screen.queryByRole('button', { name: 'Přihlásit se' })
      ).not.toBeInTheDocument();
    });
  });
});
