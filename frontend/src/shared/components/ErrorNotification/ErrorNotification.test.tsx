import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { ErrorNotification } from './ErrorNotification';

describe('ErrorNotification', () => {
  it('should announce the title as an alert', () => {
    renderWithProviders(<ErrorNotification title="Uložení se nezdařilo" />);

    expect(screen.getByRole('alert')).toHaveTextContent('Uložení se nezdařilo');
  });

  it('should list every message after the title', () => {
    renderWithProviders(
      <ErrorNotification
        title="Uložení se nezdařilo"
        messages={['Název je povinný', 'Pacient neexistuje']}
      />
    );

    expect(
      screen.getByText('Název je povinný Pacient neexistuje')
    ).toBeVisible();
  });
});
