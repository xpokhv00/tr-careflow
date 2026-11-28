import { screen } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { PacientEditLockFailure } from '../../../../api/pacientEditLock';
import { renderWithProviders } from '../../../../test/renderWithProviders';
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
  ])('should announce the failure %j as "%s"', (failure, message) => {
    renderWithProviders(<PacientEditLockNotification failure={failure} />);

    expect(screen.getByRole('alert')).toHaveTextContent(message);
  });
});
