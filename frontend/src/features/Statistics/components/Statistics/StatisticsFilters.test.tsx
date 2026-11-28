import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { DEFAULT_STATISTICS_FILTERS } from '../../utils/statisticsFilters';
import type { StatisticsFilterValues } from '../../utils/statisticsFilters';
import { StatisticsFilters } from './StatisticsFilters';

describe('StatisticsFilters', () => {
  it('should show the current range and the selected switches', () => {
    renderFilters({
      zahajeni: { from: '2026-03-02', to: '2026-03-09' },
      view: 'plany',
      typ: 'Lekari',
    });

    expect(screen.getByLabelText('Zahájení od')).toHaveValue('02.03.2026');
    expect(screen.getByLabelText('Zahájení do')).toHaveValue('09.03.2026');
    expect(
      screen.getByRole('tab', { name: 'Plány – statistika' })
    ).toHaveAttribute('aria-selected', 'true');
    expect(screen.getByRole('tab', { name: 'Lékaři' })).toHaveAttribute(
      'aria-selected',
      'true'
    );
  });

  it('should not offer physicists and doctors outside the plan statistics', () => {
    renderFilters({ ...DEFAULT_STATISTICS_FILTERS, view: 'workload' });

    expect(
      screen.getByRole('tab', { name: 'Vytížení pracoviště' })
    ).toHaveAttribute('aria-selected', 'true');
    expect(
      screen.queryByRole('tab', { name: 'Fyzici' })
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

      await userEvent.click(screen.getByRole('tab', { name }));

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

      await userEvent.type(screen.getByLabelText('Zahájení od'), '02.03.2026');
      await userEvent.type(screen.getByLabelText('Zahájení do'), '09.03.2026');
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
        screen.getByRole('button', { name: 'Zrušit filtr' })
      );

      expect(onChange).toHaveBeenCalledWith({
        zahajeni: { from: undefined, to: undefined },
        view: 'plany',
        typ: 'Lekari',
      });
    });
  });

  describe('when no range is set', () => {
    it('should not offer to clear it', () => {
      renderFilters(DEFAULT_STATISTICS_FILTERS);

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
