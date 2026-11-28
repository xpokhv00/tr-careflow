import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { DateControls } from './DateControls';

describe('DateControls', () => {
  it('should show the selected day between the steps to the neighbouring days', () => {
    renderDateControls('2026-11-10');

    const controls = screen.getByRole('group', { name: 'Výběr data' });
    expect(within(controls).getByLabelText('Datum přehledu')).toHaveValue(
      '10.11.2026'
    );
    expect(
      within(controls).getByRole('button', { name: 'Předchozí den' })
    ).toBeEnabled();
    expect(
      within(controls).getByRole('button', { name: 'Následující den' })
    ).toBeEnabled();
  });

  it.each([
    ['Předchozí den', '2026-11-09'],
    ['Následující den', '2026-11-11'],
  ])('should report %s as %s', async (name, expected) => {
    const onChange = vi.fn();
    renderDateControls('2026-11-10', onChange);

    await userEvent.click(screen.getByRole('button', { name }));

    expect(onChange).toHaveBeenCalledExactlyOnceWith(expected);
  });

  it.each([
    ['0001-01-04', 'Předchozí den'],
    ['9999-12-28', 'Následující den'],
  ])(
    'should not offer a day the API rejects: on %s "%s" is disabled',
    (date, name) => {
      renderDateControls(date);

      expect(screen.getByRole('button', { name })).toBeDisabled();
    }
  );

  describe('when the user types another day', () => {
    it('should report it as an ISO date', async () => {
      const onChange = vi.fn();
      renderDateControls('2026-11-10', onChange);

      await userEvent.clear(screen.getByLabelText('Datum přehledu'));
      await userEvent.type(
        screen.getByLabelText('Datum přehledu'),
        '13.11.2026'
      );
      await userEvent.tab();

      expect(onChange).toHaveBeenLastCalledWith('2026-11-13');
    });
  });

  describe('when the user clears the day and leaves the field', () => {
    it('should keep the selected day', async () => {
      const onChange = vi.fn();
      renderDateControls('2026-11-10', onChange);

      await userEvent.clear(screen.getByLabelText('Datum přehledu'));
      await userEvent.click(document.body);

      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('when the user types a day the API rejects', () => {
    it('should keep the selected day', async () => {
      const onChange = vi.fn();
      renderDateControls('2026-11-10', onChange);

      await userEvent.clear(screen.getByLabelText('Datum přehledu'));
      await userEvent.type(
        screen.getByLabelText('Datum přehledu'),
        '31.12.9999'
      );
      await userEvent.tab();

      expect(onChange).not.toHaveBeenCalled();
    });
  });
});

function renderDateControls(
  date: string,
  onChange: (date: string) => void = vi.fn()
): void {
  renderWithProviders(<DateControls date={date} onChange={onChange} />);
}
