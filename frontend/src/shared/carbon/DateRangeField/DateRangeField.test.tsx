import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { DateRangeField } from './DateRangeField';
import type { DateRange } from './DateRangeField';

describe('DateRangeField', () => {
  it('should show both ends of the range in the Czech date format', () => {
    renderWithProviders(
      <DateRangeField
        id="zahajeni"
        fromLabelText="Zahájení od"
        toLabelText="Zahájení do"
        value={{ from: '2026-03-02', to: '2026-03-09' }}
        onChange={vi.fn()}
      />
    );

    expect(screen.getByLabelText('Zahájení od')).toHaveValue('02.03.2026');
    expect(screen.getByLabelText('Zahájení do')).toHaveValue('09.03.2026');
  });

  it('should be empty when no range is set', () => {
    renderWithProviders(
      <DateRangeField
        id="zahajeni"
        fromLabelText="Zahájení od"
        toLabelText="Zahájení do"
        value={{ from: undefined, to: undefined }}
        onChange={vi.fn()}
      />
    );

    expect(screen.getByLabelText('Zahájení od')).toHaveValue('');
    expect(screen.getByLabelText('Zahájení do')).toHaveValue('');
  });

  describe('when the user types both dates', () => {
    it('should report the range as ISO dates', async () => {
      const onChange = vi.fn();
      renderWithProviders(
        <DateRangeField
          id="zahajeni"
          fromLabelText="Zahájení od"
          toLabelText="Zahájení do"
          value={{ from: undefined, to: undefined }}
          onChange={onChange}
        />
      );

      await userEvent.type(screen.getByLabelText('Zahájení od'), '02.03.2026');
      await userEvent.type(screen.getByLabelText('Zahájení do'), '09.03.2026');
      await userEvent.tab();

      expect(onChange).toHaveBeenLastCalledWith({
        from: '2026-03-02',
        to: '2026-03-09',
      });
    });
  });

  describe('when the chosen range comes back as the value', () => {
    it('should keep showing both dates as day, month and year', async () => {
      renderWithProviders(<ControlledDateRangeField />);

      await userEvent.type(screen.getByLabelText('Zahájení od'), '03.11.2026');
      await userEvent.type(screen.getByLabelText('Zahájení do'), '20.11.2026');
      await userEvent.tab();

      expect(screen.getByLabelText('Zahájení od')).toHaveValue('03.11.2026');
      expect(screen.getByLabelText('Zahájení do')).toHaveValue('20.11.2026');
    });

    it('should keep showing the first date while the second one is missing', async () => {
      renderWithProviders(<ControlledDateRangeField />);

      await userEvent.type(screen.getByLabelText('Zahájení od'), '03.11.2026');
      await userEvent.tab();

      expect(screen.getByLabelText('Zahájení od')).toHaveValue('03.11.2026');
      expect(screen.getByLabelText('Zahájení do')).toHaveValue('');
    });
  });
});

const ControlledDateRangeField: React.FC = () => {
  const [value, setValue] = useState<DateRange>({
    from: undefined,
    to: undefined,
  });

  return (
    <DateRangeField
      id="zahajeni"
      fromLabelText="Zahájení od"
      toLabelText="Zahájení do"
      value={value}
      onChange={setValue}
    />
  );
};
