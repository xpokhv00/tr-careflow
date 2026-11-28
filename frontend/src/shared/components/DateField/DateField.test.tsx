import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { clearInput } from '../../../test/ui5/interactions';
import { screen } from '../../../test/ui5/screen';
import { DateField } from './DateField';

describe('DateField', () => {
  it('should show the ISO value in the Czech date format', async () => {
    renderWithProviders(
      <DateField
        id="ct-sim"
        labelText="CT Sim datum"
        value="2026-03-09"
        onChange={vi.fn()}
      />
    );

    expect(await screen.findByLabelText('CT Sim datum')).toHaveValue(
      '09.03.2026'
    );
  });

  it('should be empty and hint the format when there is no value', async () => {
    renderWithProviders(
      <DateField
        id="ct-sim"
        labelText="CT Sim datum"
        value={undefined}
        onChange={vi.fn()}
      />
    );

    expect(await screen.findByLabelText('CT Sim datum')).toHaveValue('');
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

      await userEvent.type(
        await screen.findByLabelText('CT Sim datum'),
        '09.03.2026'
      );
      await userEvent.tab();

      expect(onChange).toHaveBeenLastCalledWith('2026-03-09');
    });

    it('should not report text that is not a date', async () => {
      const onChange = vi.fn();
      renderWithProviders(
        <DateField
          id="ct-sim"
          labelText="CT Sim datum"
          value={undefined}
          onChange={onChange}
        />
      );

      await userEvent.type(
        await screen.findByLabelText('CT Sim datum'),
        'neplatné datum'
      );
      await userEvent.tab();

      expect(onChange).not.toHaveBeenCalled();
    });
  });

  describe('when the user picks a day in the calendar', () => {
    it('should report it as an ISO date', async () => {
      const onChange = vi.fn();
      renderWithProviders(
        <DateField
          id="ct-sim"
          labelText="CT Sim datum"
          value="2026-03-09"
          onChange={onChange}
        />
      );
      await screen.findByLabelText('CT Sim datum');

      await userEvent.click(screen.getByTitle('Otevřít výběr'));
      await userEvent.click(
        await screen.findByRole('gridcell', { name: /^17\. března 2026/ })
      );

      expect(onChange).toHaveBeenLastCalledWith('2026-03-17');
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

      await clearInput(await screen.findByLabelText('CT Sim datum'));
      await userEvent.tab();

      expect(onChange).toHaveBeenLastCalledWith(undefined);
    });
  });

  it('should not accept a date while it is disabled', async () => {
    renderWithProviders(
      <DateField
        id="ct-sim"
        labelText="CT Sim datum"
        value="2026-03-09"
        disabled
        onChange={vi.fn()}
      />
    );

    expect(await screen.findByLabelText('CT Sim datum')).toBeDisabled();
    expect(screen.getByLabelText('CT Sim datum')).toHaveValue('09.03.2026');
  });

  describe('when the label is hidden', () => {
    it('should keep the name of the field for assistive technologies only', async () => {
      renderWithProviders(
        <DateField
          id="dashboard-date"
          labelText="Datum přehledu"
          value="2026-03-09"
          hideLabel
          onChange={vi.fn()}
        />
      );

      expect(await screen.findByLabelText('Datum přehledu')).toHaveValue(
        '09.03.2026'
      );
      expect(screen.queryByText('Datum přehledu')).not.toBeInTheDocument();
    });
  });
});
