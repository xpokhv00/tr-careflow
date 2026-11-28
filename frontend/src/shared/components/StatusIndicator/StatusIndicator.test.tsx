import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { screen } from '../../../test/ui5/screen';
import { StatusIndicator } from './StatusIndicator';

describe('StatusIndicator', () => {
  it.each([
    ['succeeded', 'Úspěch'],
    ['failed', 'Chyba'],
    ['caution-major', 'Upozornění'],
    ['informative', 'Informace'],
  ] as const)(
    'should show the label of a "%s" status with an icon that announces "%s"',
    async (kind, announcement) => {
      renderWithProviders(<StatusIndicator kind={kind} label="Záznam 4" />);

      expect(await screen.findByRole('group')).toHaveTextContent(
        `Status objektuZáznam 4${announcement}`
      );
      expect(document.querySelector('ui5-icon')).toBeInTheDocument();
    }
  );

  it('should keep the colour and the announcement of a status whose icon is hidden', async () => {
    renderWithProviders(
      <StatusIndicator kind="failed" label="Nezakresleno" hideIcon />
    );

    expect(await screen.findByRole('group')).toHaveTextContent(
      'Status objektuNezakreslenoChyba'
    );
    expect(document.querySelector('ui5-icon')).not.toBeInTheDocument();
  });

  it('should show a neutral status as a plain label without an icon', async () => {
    renderWithProviders(<StatusIndicator kind="neutral" label="Zamítnuto" />);

    expect(await screen.findByRole('group')).toHaveTextContent(
      /^Status objektuZamítnuto$/
    );
    expect(document.querySelector('ui5-icon')).not.toBeInTheDocument();
  });
});
