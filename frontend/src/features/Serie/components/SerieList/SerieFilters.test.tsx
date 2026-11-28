import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockUzivatel } from '../../../../test/mocks/codebooks';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { DEFAULT_SERIE_FILTERS } from '../../utils/serieFilters';
import { SerieFilters } from './SerieFilters';

describe('SerieFilters', () => {
  const fyzici = [
    mockUzivatel({ uzivatelID: 3, fullName: 'Novák Jan' }),
    mockUzivatel({ uzivatelID: 4, fullName: 'Malá Jana' }),
  ];

  it('should show the current value of every filter', () => {
    renderWithProviders(
      <SerieFilters
        values={{
          ...DEFAULT_SERIE_FILTERS,
          stav: 'archived',
          stazeniUzivatelId: 3,
          planovaniUzivatelId: 4,
          zahajeni: { from: '2026-03-02', to: '2026-03-09' },
          urgentOvs: true,
        }}
        fyzici={fyzici}
        onChange={vi.fn()}
        onClear={vi.fn()}
      />
    );

    expect(screen.getByRole('combobox', { name: 'Stav' })).toHaveValue(
      'archived'
    );
    expect(screen.getByLabelText('Zahájení od')).toHaveValue('02.03.2026');
    expect(screen.getByLabelText('Zahájení do')).toHaveValue('09.03.2026');
    expect(screen.getByRole('combobox', { name: 'Fyzik stažení' })).toHaveValue(
      '3'
    );
    expect(
      screen.getByRole('combobox', { name: 'Fyzik plánování' })
    ).toHaveValue('4');
    expect(
      screen.getByRole('button', { name: 'Méně než 3 dny' })
    ).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'K plánování' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
  });

  it.each([
    ['Stav', 'Archivované', { stav: 'archived' }],
    ['Stav', 'Vše', { stav: 'all' }],
    ['Fyzik stažení', 'Malá Jana', { stazeniUzivatelId: 4 }],
    ['Fyzik plánování', 'Novák Jan', { planovaniUzivatelId: 3 }],
  ])(
    'should report the filters with "%s" changed to "%s"',
    async (filterName, optionName, change) => {
      const onChange = vi.fn();
      renderWithProviders(
        <SerieFilters
          values={DEFAULT_SERIE_FILTERS}
          fyzici={fyzici}
          onChange={onChange}
          onClear={vi.fn()}
        />
      );

      await userEvent.selectOptions(
        screen.getByRole('combobox', { name: filterName }),
        optionName
      );

      expect(onChange).toHaveBeenCalledWith({
        ...DEFAULT_SERIE_FILTERS,
        ...change,
      });
    }
  );

  it.each([
    ['Méně než 3 dny', { urgentOvs: true }],
    ['K plánování', { kPlanovani: true }],
  ])(
    'should report the filters with the quick filter "%s" turned on',
    async (quickFilter, change) => {
      const onChange = vi.fn();
      renderWithProviders(
        <SerieFilters
          values={DEFAULT_SERIE_FILTERS}
          fyzici={fyzici}
          onChange={onChange}
          onClear={vi.fn()}
        />
      );

      await userEvent.click(screen.getByRole('button', { name: quickFilter }));

      expect(onChange).toHaveBeenCalledWith({
        ...DEFAULT_SERIE_FILTERS,
        ...change,
      });
    }
  );

  describe('when the user clears the filters', () => {
    it('should ask for the filters to be reset', async () => {
      const onClear = vi.fn();
      renderWithProviders(
        <SerieFilters
          values={{ ...DEFAULT_SERIE_FILTERS, stav: 'all' }}
          fyzici={fyzici}
          onChange={vi.fn()}
          onClear={onClear}
        />
      );

      await userEvent.click(
        screen.getByRole('button', { name: 'Zrušit filtry' })
      );

      expect(onClear).toHaveBeenCalledOnce();
    });
  });
});
