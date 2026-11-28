import userEvent from '@testing-library/user-event';
import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { clearInput } from '../../../test/ui5/interactions';
import { screen } from '../../../test/ui5/screen';
import { DateRangeField } from './DateRangeField';
import type { DateRange } from './DateRangeField';

describe('DateRangeField', () => {
  it('should show both ends of the range in the Czech date format', async () => {
    renderWithProviders(
      <DateRangeField
        id="zahajeni"
        labelText="Zahájení (od – do)"
        value={{ from: '2026-03-02', to: '2026-03-09' }}
        onChange={vi.fn()}
      />
    );

    expect(await screen.findByLabelText('Zahájení (od – do)')).toHaveValue(
      '02.03.2026 – 09.03.2026'
    );
  });

  it('should be empty and hint the order of the dates when no range is set', async () => {
    renderWithProviders(
      <DateRangeField
        id="zahajeni"
        labelText="Zahájení (od – do)"
        value={{ from: undefined, to: undefined }}
        onChange={vi.fn()}
      />
    );

    expect(await screen.findByLabelText('Zahájení (od – do)')).toHaveValue('');
    expect(screen.getByPlaceholderText('od – do')).toBeVisible();
  });

  describe('when the user types both dates', () => {
    it('should report the range as ISO dates', async () => {
      const onChange = vi.fn();
      renderWithProviders(
        <DateRangeField
          id="zahajeni"
          labelText="Zahájení (od – do)"
          value={{ from: undefined, to: undefined }}
          onChange={onChange}
        />
      );

      await userEvent.type(
        await screen.findByLabelText('Zahájení (od – do)'),
        '02.03.2026 – 09.03.2026'
      );
      await userEvent.tab();

      expect(onChange).toHaveBeenLastCalledWith({
        from: '2026-03-02',
        to: '2026-03-09',
      });
    });
  });

  describe('when the user types only the first date', () => {
    it('should not report the incomplete range', async () => {
      const onChange = vi.fn();
      renderWithProviders(
        <DateRangeField
          id="zahajeni"
          labelText="Zahájení (od – do)"
          value={{ from: undefined, to: undefined }}
          onChange={onChange}
        />
      );

      await userEvent.type(
        await screen.findByLabelText('Zahájení (od – do)'),
        '02.03.2026'
      );
      await userEvent.tab();

      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('when the user types something that is not a range of dates', () => {
    it('should not report it', async () => {
      const onChange = vi.fn();
      renderWithProviders(
        <DateRangeField
          id="zahajeni"
          labelText="Zahájení (od – do)"
          value={{ from: undefined, to: undefined }}
          onChange={onChange}
        />
      );

      await userEvent.type(
        await screen.findByLabelText('Zahájení (od – do)'),
        'neplatné datum'
      );
      await userEvent.tab();

      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('when the user clears the range', () => {
    it('should report an empty range', async () => {
      const onChange = vi.fn();
      renderWithProviders(
        <DateRangeField
          id="zahajeni"
          labelText="Zahájení (od – do)"
          value={{ from: '2026-03-02', to: '2026-03-09' }}
          onChange={onChange}
        />
      );

      await clearInput(await screen.findByLabelText('Zahájení (od – do)'));
      await userEvent.tab();

      expect(onChange).toHaveBeenLastCalledWith({
        from: undefined,
        to: undefined,
      });
    });
  });

  describe('when the chosen range comes back as the value', () => {
    it('should keep showing both dates as day, month and year', async () => {
      renderWithProviders(<ControlledDateRangeField />);

      await userEvent.type(
        await screen.findByLabelText('Zahájení (od – do)'),
        '03.11.2026 – 20.11.2026'
      );
      await userEvent.tab();

      expect(screen.getByLabelText('Zahájení (od – do)')).toHaveValue(
        '03.11.2026 – 20.11.2026'
      );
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
      labelText="Zahájení (od – do)"
      value={value}
      onChange={setValue}
    />
  );
};
