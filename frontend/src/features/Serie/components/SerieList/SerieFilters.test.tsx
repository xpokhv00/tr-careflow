import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { mockUzivatel } from '../../../../test/mocks/codebooks';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { selectOption } from '../../../../test/ui5/interactions';
import { screen } from '../../../../test/ui5/screen';
import { DEFAULT_SERIE_FILTERS } from '../../utils/serieFilters';
import type { SerieFilterValues } from '../../utils/serieFilters';
import { SerieFilters } from './SerieFilters';

type FiltersOverrides = Partial<React.ComponentProps<typeof SerieFilters>>;

describe('SerieFilters', () => {
  it('should show the current value of every filter', async () => {
    renderFilters({
      ...DEFAULT_SERIE_FILTERS,
      search: 'Svoboda',
      stav: 'archived',
      stazeniUzivatelId: 3,
      planovaniUzivatelId: 4,
      zahajeni: { from: '2026-03-02', to: '2026-03-09' },
      urgentOvs: true,
    });

    expect(
      await screen.findByRole('searchbox', { name: 'Hledat' })
    ).toHaveValue('Svoboda');
    expect(screen.getByRole('combobox', { name: 'Stav' })).toHaveTextContent(
      'Archivované'
    );
    expect(screen.getByLabelText('Zahájení (od – do)')).toHaveValue(
      '02.03.2026 – 09.03.2026'
    );
    expect(
      screen.getByRole('combobox', { name: 'Fyzik stažení' })
    ).toHaveTextContent('Novák Jan');
    expect(
      screen.getByRole('combobox', { name: 'Fyzik plánování' })
    ).toHaveTextContent('Malá Jana');
    expect(
      screen.getByRole('button', { name: 'Méně než 3 dny' })
    ).toHaveAttribute('aria-pressed', 'true');
    expect(screen.getByRole('button', { name: 'K plánování' })).toHaveAttribute(
      'aria-pressed',
      'false'
    );
  });

  it('should report what the user types into the search', async () => {
    const onChange = vi.fn();
    renderFilters(DEFAULT_SERIE_FILTERS, { onChange });

    await userEvent.type(
      await screen.findByRole('searchbox', { name: 'Hledat' }),
      'S'
    );

    expect(onChange).toHaveBeenCalledWith({
      ...DEFAULT_SERIE_FILTERS,
      search: 'S',
    });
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
      renderFilters(DEFAULT_SERIE_FILTERS, { onChange });

      await selectOption(
        await screen.findByRole('combobox', { name: filterName }),
        optionName
      );

      expect(onChange).toHaveBeenCalledWith({
        ...DEFAULT_SERIE_FILTERS,
        ...change,
      });
    }
  );

  it('should report the filters with the range of the treatment start the user types', async () => {
    const onChange = vi.fn();
    renderFilters(DEFAULT_SERIE_FILTERS, { onChange });

    await userEvent.type(
      await screen.findByLabelText('Zahájení (od – do)'),
      '02.03.2026 – 09.03.2026'
    );
    await userEvent.tab();

    expect(onChange).toHaveBeenLastCalledWith({
      ...DEFAULT_SERIE_FILTERS,
      zahajeni: { from: '2026-03-02', to: '2026-03-09' },
    });
  });

  describe('quick filters', () => {
    it.each([
      ['Méně než 3 dny', { urgentOvs: true }],
      ['K plánování', { kPlanovani: true }],
    ])(
      'should report the filters with the quick filter "%s" turned on',
      async (quickFilter, change) => {
        const onChange = vi.fn();
        renderFilters(DEFAULT_SERIE_FILTERS, { onChange });

        await userEvent.click(
          await screen.findByRole('button', { name: quickFilter })
        );

        expect(onChange).toHaveBeenCalledWith({
          ...DEFAULT_SERIE_FILTERS,
          ...change,
        });
      }
    );

    it('should report the filters with a quick filter that was on turned off', async () => {
      const onChange = vi.fn();
      renderFilters(
        { ...DEFAULT_SERIE_FILTERS, kPlanovani: true },
        { onChange }
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'K plánování' })
      );

      expect(onChange).toHaveBeenCalledWith(DEFAULT_SERIE_FILTERS);
    });

    it('should offer to turn the quick filters off only while one of them is on', async () => {
      renderFilters(DEFAULT_SERIE_FILTERS);
      await screen.findByRole('group', { name: 'Rychlé filtry' });

      expect(
        screen.queryByRole('button', { name: 'Zrušit' })
      ).not.toBeInTheDocument();
    });

    it('should report the filters with every quick filter turned off at once', async () => {
      const onChange = vi.fn();
      const values: SerieFilterValues = {
        ...DEFAULT_SERIE_FILTERS,
        stav: 'all',
        urgentOvs: true,
        kPlanovani: true,
      };
      renderFilters(values, { onChange });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Zrušit' })
      );

      expect(onChange).toHaveBeenCalledWith({
        ...DEFAULT_SERIE_FILTERS,
        stav: 'all',
      });
    });
  });

  describe('when the user clears the filters', () => {
    it('should ask for the filters to be reset', async () => {
      const onClear = vi.fn();
      renderFilters({ ...DEFAULT_SERIE_FILTERS, stav: 'all' }, { onClear });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Zrušit filtry' })
      );

      expect(onClear).toHaveBeenCalledOnce();
    });
  });
});

function renderFilters(
  values: SerieFilterValues,
  overrides: FiltersOverrides = {}
): void {
  renderWithProviders(
    <SerieFilters
      values={values}
      fyzici={[
        mockUzivatel({ uzivatelID: 3, fullName: 'Novák Jan' }),
        mockUzivatel({ uzivatelID: 4, fullName: 'Malá Jana' }),
      ]}
      onChange={vi.fn()}
      onClear={vi.fn()}
      {...overrides}
    />
  );
}
