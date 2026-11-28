import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { getText } from '../../../test/ui5/interactions';
import { screen, within } from '../../../test/ui5/screen';
import { DefinitionList } from './DefinitionList';

describe('DefinitionList', () => {
  it('should show every label next to its value', async () => {
    renderWithProviders(
      <DefinitionList
        ariaLabel="Základní informace"
        definitions={[
          { label: 'Pacient', value: 'Svoboda Petr' },
          { label: 'OVS', value: '09.03.2026' },
        ]}
      />
    );

    const list = await screen.findByRole('form', {
      name: 'Základní informace',
    });

    expect(within(list).getAllByRole('term').map(getText)).toEqual([
      'Pacient',
      'OVS',
    ]);
    expect(within(list).getAllByRole('definition').map(getText)).toEqual([
      'Svoboda Petr',
      '09.03.2026',
    ]);
  });

  it('should show a value that is not a text as it is', async () => {
    renderWithProviders(
      <DefinitionList
        ariaLabel="Základní informace"
        definitions={[{ label: 'Stav', value: <strong>Aktivní</strong> }]}
      />
    );

    expect(await screen.findByText('Aktivní')).toBeVisible();
  });
});
