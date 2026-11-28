import { describe, expect, it } from 'vitest';
import type { PacientEditLockFailure } from '../../../../api/pacientEditLock';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { screen } from '../../../../test/ui5/screen';
import { PacientEditLockNotification } from './PacientEditLockNotification';

describe('PacientEditLockNotification', () => {
  it.each<[PacientEditLockFailure, string]>([
    [
      { reason: 'heldByOther', holder: 'Novák Jan' },
      'Pacienta právě upravuje Novák Jan.',
    ],
    [{ reason: 'expired' }, 'Platnost zámku vypršela. Otevřete úpravy znovu.'],
    [{ reason: 'busy' }, 'Nejprve dokončete probíhající úpravy pacienta.'],
    [
      { reason: 'unavailable' },
      'Zámek pacienta se nepodařilo získat. Zkuste to znovu.',
    ],
  ])('should announce the failure %j as "%s"', async (failure, message) => {
    renderWithProviders(<PacientEditLockNotification failure={failure} />);

    expect(await screen.findByRole('alert')).toHaveTextContent(message);
  });
});
