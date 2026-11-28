import { useState } from 'react';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../test/renderWithProviders';
import { getOptionNames, selectOption } from '../../../test/ui5/interactions';
import { screen } from '../../../test/ui5/screen';
import { waitForUi5 } from '../../../test/ui5/waitForUi5';
import { CodebookSelect } from './CodebookSelect';

describe('CodebookSelect', () => {
  const options = [
    { value: 3, label: 'Prostata' },
    { value: 7, label: 'Prsa' },
  ];

  it('should offer the empty choice followed by every option', async () => {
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
      await getOptionNames(
        await screen.findByRole('combobox', { name: 'Lokalita' })
      )
    ).toEqual(['— žádná —', 'Prostata', 'Prsa']);
  });

  it('should show the option of the current value as selected', async () => {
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

    expect(
      await screen.findByRole('combobox', { name: 'Lokalita' })
    ).toHaveTextContent('Prsa');
  });

  it('should show the empty choice when there is no value', async () => {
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
      await screen.findByRole('combobox', { name: 'Lokalita' })
    ).toHaveTextContent('— žádná —');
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

      await selectOption(
        await screen.findByRole('combobox', { name: 'Lokalita' }),
        'Prsa'
      );

      expect(onChange).toHaveBeenCalledWith(7);
    });
  });

  describe('when the parent accepts the picked option', () => {
    it('should show the picked option', async () => {
      renderWithProviders(<LokalitaSelect />);

      await selectOption(
        await screen.findByRole('combobox', { name: 'Lokalita' }),
        'Prsa'
      );

      expect(
        screen.getByRole('combobox', { name: 'Lokalita' })
      ).toHaveTextContent('Prsa');
    });
  });

  describe('when the parent keeps its value after the user picked an option', () => {
    it('should go back to the value of the parent', async () => {
      renderWithProviders(
        <CodebookSelect
          id="lokalita"
          labelText="Lokalita"
          emptyText="— žádná —"
          options={options}
          value={3}
          onChange={vi.fn()}
        />
      );

      await selectOption(
        await screen.findByRole('combobox', { name: 'Lokalita' }),
        'Prsa'
      );
      await waitForUi5();

      expect(
        screen.getByRole('combobox', { name: 'Lokalita' })
      ).toHaveTextContent('Prostata');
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

      await selectOption(
        await screen.findByRole('combobox', { name: 'Lokalita' }),
        '— žádná —'
      );

      expect(onChange).toHaveBeenCalledWith(undefined);
    });
  });

  it('should name the select by its label when the label is hidden', async () => {
    renderWithProviders(
      <CodebookSelect
        id="lokalita"
        labelText="Lokalita"
        emptyText="— žádná —"
        options={options}
        value={7}
        hideLabel
        onChange={vi.fn()}
      />
    );

    expect(
      await screen.findByRole('combobox', { name: 'Lokalita' })
    ).toHaveTextContent('Prsa');
    expect(screen.queryByText('Lokalita')).not.toBeInTheDocument();
  });

  it('should show the value without offering a change when it is read-only', async () => {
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

    const select = await screen.findByRole('combobox', { name: 'Lokalita' });

    expect(select).toHaveTextContent('Prsa');
    expect(select).toHaveAttribute('aria-readonly', 'true');
  });

  it('should not offer a change while it is disabled', async () => {
    renderWithProviders(
      <CodebookSelect
        id="lokalita"
        labelText="Lokalita"
        emptyText="— žádná —"
        options={options}
        value={7}
        disabled
        onChange={vi.fn()}
      />
    );

    expect(
      await screen.findByRole('combobox', { name: 'Lokalita' })
    ).toHaveAttribute('aria-disabled', 'true');
  });
});

const LokalitaSelect: React.FC = () => {
  const [value, setValue] = useState<number>();

  return (
    <CodebookSelect
      id="lokalita"
      labelText="Lokalita"
      emptyText="— žádná —"
      options={[
        { value: 3, label: 'Prostata' },
        { value: 7, label: 'Prsa' },
      ]}
      value={value}
      onChange={setValue}
    />
  );
};
