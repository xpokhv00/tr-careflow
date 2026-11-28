import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { DateField } from './DateField';

describe('DateField', () => {
  it('should show the ISO value in the Czech date format', () => {
    renderWithProviders(
      <DateField
        id="ct-sim"
        labelText="CT Sim datum"
        value="2026-03-09"
        onChange={vi.fn()}
      />
    );

    expect(screen.getByLabelText('CT Sim datum')).toHaveValue('09.03.2026');
  });

  it('should be empty and hint the format when there is no value', () => {
    renderWithProviders(
      <DateField
        id="ct-sim"
        labelText="CT Sim datum"
        value={undefined}
        onChange={vi.fn()}
      />
    );

    expect(screen.getByLabelText('CT Sim datum')).toHaveValue('');
    expect(screen.getByPlaceholderText('dd.mm.rrrr')).toBeVisible();
  });

  describe('when the user types a date', () => {
    it('should report it as an ISO date', async () => {
      const onChange = vi.fn();
      renderWithProviders(
        <DateField
          id="ct-sim"
          labelText="CT Sim datum"
          value={undefined}
          onChange={onChange}
        />
      );

      await userEvent.type(screen.getByLabelText('CT Sim datum'), '09.03.2026');
      await userEvent.tab();

      expect(onChange).toHaveBeenLastCalledWith('2026-03-09');
    });
  });

  describe('when the user clears the date and leaves the field', () => {
    it('should report undefined', async () => {
      const onChange = vi.fn();
      renderWithProviders(
        <DateField
          id="ct-sim"
          labelText="CT Sim datum"
          value="2026-03-09"
          onChange={onChange}
        />
      );

      await userEvent.clear(screen.getByLabelText('CT Sim datum'));
      await userEvent.click(document.body);

      expect(onChange).toHaveBeenLastCalledWith(undefined);
    });
  });

  it('should not accept a date while it is disabled', () => {
    renderWithProviders(
      <DateField
        id="ct-sim"
        labelText="CT Sim datum"
        value="2026-03-09"
        disabled
        onChange={vi.fn()}
      />
    );

    expect(screen.getByLabelText('CT Sim datum')).toBeDisabled();
    expect(screen.getByLabelText('CT Sim datum')).toHaveValue('09.03.2026');
  });
});
