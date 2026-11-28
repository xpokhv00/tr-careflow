import { screen } from '@testing-library/react';
import { Route, Routes } from 'react-router';
import { describe, expect, it } from 'vitest';
import { mockAuthSession } from '../../../test/mocks/session';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { RequireAuth } from './RequireAuth';

describe('RequireAuth', () => {
  it('should show its content to a signed-in user', () => {
    renderWithProviders(<ProtectedRoutes />, {
      route: '/serie',
      session: mockAuthSession(),
    });

    expect(screen.getByText('Chráněný obsah')).toBeVisible();
  });

  it('should send a visitor without a session to the login page', () => {
    renderWithProviders(<ProtectedRoutes />, { route: '/serie' });

    expect(screen.getByText('Přihlašovací stránka')).toBeVisible();
    expect(screen.queryByText('Chráněný obsah')).not.toBeInTheDocument();
  });
});

const ProtectedRoutes: React.FC = () => (
  <Routes>
    <Route path="/login" element={<p>Přihlašovací stránka</p>} />
    <Route
      path="/serie"
      element={
        <RequireAuth>
          <p>Chráněný obsah</p>
        </RequireAuth>
      }
    />
  </Routes>
);
