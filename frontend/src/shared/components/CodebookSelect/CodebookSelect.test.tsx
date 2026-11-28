import { screen } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { CodebookSelect } from './CodebookSelect';

describe('CodebookSelect', () => {
  const options = [
    { value: 3, label: 'Prostata' },
    { value: 7, label: 'Prsa' },
  ];

  it('should offer the empty choice followed by every option', () => {
    renderWithProviders(
      <CodebookSelect
        id="lokalita"
        labelText="Lokalita"
        emptyText="— žádná —"
        options={options}
        value={undefined}
        onChange={vi.fn()}
      />
    );

    expect(
      screen.getAllByRole('option').map((option) => option.textContent)
    ).toEqual(['— žádná —', 'Prostata', 'Prsa']);
  });

  it('should show the option of the current value as selected', () => {
    renderWithProviders(
      <CodebookSelect
        id="lokalita"
        labelText="Lokalita"
        emptyText="— žádná —"
        options={options}
        value={7}
        onChange={vi.fn()}
      />
    );

    expect(screen.getByRole('combobox', { name: 'Lokalita' })).toHaveValue('7');
  });

  describe('when the user picks an option', () => {
    it('should report the id of the option as a number', async () => {
      const onChange = vi.fn();
      renderWithProviders(
        <CodebookSelect
          id="lokalita"
          labelText="Lokalita"
          emptyText="— žádná —"
          options={options}
          value={undefined}
          onChange={onChange}
        />
      );

      await userEvent.selectOptions(
        screen.getByRole('combobox', { name: 'Lokalita' }),
        'Prsa'
      );

      expect(onChange).toHaveBeenCalledWith(7);
    });
  });

  describe('when the user picks the empty choice', () => {
    it('should report undefined', async () => {
      const onChange = vi.fn();
      renderWithProviders(
        <CodebookSelect
          id="lokalita"
          labelText="Lokalita"
          emptyText="— žádná —"
          options={options}
          value={3}
          onChange={onChange}
        />
      );

      await userEvent.selectOptions(
        screen.getByRole('combobox', { name: 'Lokalita' }),
        '— žádná —'
      );

      expect(onChange).toHaveBeenCalledWith(undefined);
    });
  });

  it('should show the value without offering a change when it is read-only', () => {
    renderWithProviders(
      <CodebookSelect
        id="lokalita"
        labelText="Lokalita"
        emptyText="— žádná —"
        options={options}
        value={7}
        readOnly
        onChange={vi.fn()}
      />
    );

    expect(screen.getByRole('combobox', { name: 'Lokalita' })).toHaveValue('7');
    expect(screen.getByRole('combobox', { name: 'Lokalita' })).toHaveAttribute(
      'aria-readonly',
      'true'
    );
  });
});
