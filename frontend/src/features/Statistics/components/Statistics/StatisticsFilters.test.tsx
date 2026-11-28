import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { screen } from '../../../../test/ui5/screen';
import { DEFAULT_STATISTICS_FILTERS } from '../../utils/statisticsFilters';
import type { StatisticsFilterValues } from '../../utils/statisticsFilters';
import { StatisticsFilters } from './StatisticsFilters';

describe('StatisticsFilters', () => {
  it('should show the current range and the selected switches', async () => {
    renderFilters({
      zahajeni: { from: '2026-03-02', to: '2026-03-09' },
      view: 'plany',
      typ: 'Lekari',
    });

    expect(await screen.findByLabelText('Zahájení (od – do)')).toHaveValue(
      '02.03.2026 – 09.03.2026'
    );
    expect(
      screen.getByRole('option', { name: 'Plány – statistika' })
    ).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('option', { name: 'Lékaři' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
    expect(screen.getByRole('option', { name: 'Fyzici' })).toHaveAttribute(
      'aria-selected',
      'false'
    );
  });

  it('should name the two switches', async () => {
    renderFilters(DEFAULT_STATISTICS_FILTERS);

    expect(
      await screen.findByRole('listbox', { name: 'Zobrazená statistika' })
    ).toBeVisible();
    expect(
      screen.getByRole('listbox', { name: 'Čí plány se počítají' })
    ).toBeVisible();
  });

  it('should not offer physicists and doctors outside the plan statistics', async () => {
    renderFilters({ ...DEFAULT_STATISTICS_FILTERS, view: 'workload' });

    expect(
      await screen.findByRole('option', { name: 'Vytížení pracoviště' })
    ).toHaveAttribute('aria-selected', 'true');
    expect(
      screen.queryByRole('option', { name: 'Fyzici' })
    ).not.toBeInTheDocument();
  });

  it.each([
    ['Vytížení pracoviště', { view: 'workload' }],
    ['Lékaři', { typ: 'Lekari' }],
  ])(
    'should report the filters with "%s" switched on',
    async (name, change) => {
      const onChange = vi.fn();
      renderFilters(DEFAULT_STATISTICS_FILTERS, onChange);

      await userEvent.click(await screen.findByRole('option', { name }));

      expect(onChange).toHaveBeenCalledWith({
        ...DEFAULT_STATISTICS_FILTERS,
        ...change,
      });
    }
  );

  describe('when the user types both dates', () => {
    it('should report the range as ISO dates', async () => {
      const onChange = vi.fn();
      renderFilters(DEFAULT_STATISTICS_FILTERS, onChange);

      await userEvent.type(
        await screen.findByLabelText('Zahájení (od – do)'),
        '02.03.2026 – 09.03.2026'
      );
      await userEvent.tab();

      expect(onChange).toHaveBeenLastCalledWith({
        ...DEFAULT_STATISTICS_FILTERS,
        zahajeni: { from: '2026-03-02', to: '2026-03-09' },
      });
    });
  });

  describe('when a range is set', () => {
    it('should clear it and keep the selected switches', async () => {
      const onChange = vi.fn();
      renderFilters(
        {
          zahajeni: { from: '2026-03-02', to: '2026-03-09' },
          view: 'plany',
          typ: 'Lekari',
        },
        onChange
      );

      await userEvent.click(
        await screen.findByRole('button', { name: 'Zrušit filtr' })
      );

      expect(onChange).toHaveBeenCalledWith({
        zahajeni: { from: undefined, to: undefined },
        view: 'plany',
        typ: 'Lekari',
      });
    });
  });

  describe('when no range is set', () => {
    it('should not offer to clear it', async () => {
      renderFilters(DEFAULT_STATISTICS_FILTERS);
      await screen.findByLabelText('Zahájení (od – do)');

      expect(
        screen.queryByRole('button', { name: 'Zrušit filtr' })
      ).not.toBeInTheDocument();
    });
  });
});

function renderFilters(
  values: StatisticsFilterValues,
  onChange: (values: StatisticsFilterValues) => void = vi.fn()
): void {
  renderWithProviders(
    <StatisticsFilters values={values} onChange={onChange} />
  );
}
