import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { screen } from '../../../test/ui5/screen';
import { ErrorNotification } from './ErrorNotification';

describe('ErrorNotification', () => {
  it('should announce the title as an alert', () => {
    renderWithProviders(<ErrorNotification title="Uložení se nezdařilo" />);

    expect(screen.getByRole('alert')).toHaveTextContent('Uložení se nezdařilo');
  });

  it('should show the title in a strip for error messages', async () => {
    renderWithProviders(<ErrorNotification title="Uložení se nezdařilo" />);

    expect(
      await screen.findByRole('note', {
        name: 'Pruh chybových zpráv Uložení se nezdařilo',
      })
    ).toBeVisible();
  });

  it('should list every message after the title', () => {
    renderWithProviders(
      <ErrorNotification
        title="Uložení se nezdařilo"
        messages={['Název je povinný', 'Pacient neexistuje']}
      />
    );

    expect(screen.getByRole('alert')).toHaveTextContent(
      'Uložení se nezdařilo Název je povinný Pacient neexistuje'
    );
    expect(
      screen.getByText('Název je povinný Pacient neexistuje')
    ).toBeVisible();
  });
});
