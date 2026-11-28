import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockAuthUser } from '../../../../test/mocks/session';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { LoginForm } from './LoginForm';

describe('LoginForm', () => {
  const users = [
    mockAuthUser({ uzivatelID: 1, fullName: 'Novák Jan', role: 'Fyzik' }),
    mockAuthUser({ uzivatelID: 2, fullName: 'Dvořák Karel', role: 'Lekar' }),
  ];

  it('should offer every user together with their role', () => {
    renderWithProviders(
      <LoginForm
        users={users}
        hasUsersError={false}
        hasLoginError={false}
        isSubmitting={false}
        onSubmit={vi.fn()}
      />
    );

    expect(screen.getByRole('heading', { name: 'RT-CareFlow' })).toBeVisible();
    expect(screen.getByText('Přihlášení (vývojové prostředí)')).toBeVisible();
    expect(
      screen.getAllByRole('option').map((option) => option.textContent)
    ).toEqual(['Novák Jan (fyzik)', 'Dvořák Karel (lékař)']);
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
        screen.getByRole('button', { name: 'Přihlásit se' })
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

      await userEvent.selectOptions(
        screen.getByRole('combobox', { name: 'Uživatel' }),
        'Dvořák Karel (lékař)'
      );
      await userEvent.click(
        screen.getByRole('button', { name: 'Přihlásit se' })
      );

      expect(onSubmit).toHaveBeenCalledWith(2);
    });
  });

  describe('when the users could not be loaded', () => {
    it('should explain the problem and not allow logging in', () => {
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
      expect(screen.getByRole('combobox', { name: 'Uživatel' })).toBeDisabled();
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
    it('should show progress instead of the submit button', () => {
      renderWithProviders(
        <LoginForm
          users={users}
          hasUsersError={false}
          hasLoginError={false}
          isSubmitting
          onSubmit={vi.fn()}
        />
      );

      expect(screen.getByText('Přihlašování…')).toBeVisible();
      expect(
        screen.queryByRole('button', { name: 'Přihlásit se' })
      ).not.toBeInTheDocument();
    });
  });
});
