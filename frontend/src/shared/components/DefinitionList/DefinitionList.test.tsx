import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { DefinitionList } from './DefinitionList';

describe('DefinitionList', () => {
  it('should show every label next to its value', () => {
    renderWithProviders(
      <DefinitionList
        ariaLabel="Základní informace"
        definitions={[
          { label: 'Pacient', value: 'Svoboda Petr' },
          { label: 'OVS', value: '09.03.2026' },
        ]}
      />
    );

    const rows = within(
      screen.getByRole('table', { name: 'Základní informace' })
    ).getAllByRole('row');
    expect(rows.map((row) => row.textContent)).toEqual([
      'PacientSvoboda Petr',
      'OVS09.03.2026',
    ]);
  });
});
