import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import {
  getOptionNames,
  selectOption,
} from '../../../../test/ui5/interactions';
import { screen } from '../../../../test/ui5/screen';
import { PACIENT_LIST_USERS } from '../../test/mocks/pacientPage';
import { DEFAULT_PACIENT_FILTERS } from '../../utils/pacientFilters';
import type { PacientFilterValues } from '../../utils/pacientFilters';
import { PacientFilters } from './PacientFilters';

type FiltersOverrides = Partial<React.ComponentProps<typeof PacientFilters>>;

describe('PacientFilters', () => {
  it('should show the current value of every filter', async () => {
    renderFilters({
      values: {
        ...DEFAULT_PACIENT_FILTERS,
        search: 'Svob',
        stav: 'archived',
        stazeniUzivatelId: 3,
        konturaceUzivatelId: 7,
        planovaniUzivatelId: 4,
        ctSim: { from: '2026-03-01', to: '2026-03-05' },
        zahajeni: { from: '2026-03-10', to: '2026-03-20' },
        zakresleni: { from: '2026-03-06', to: '2026-03-09' },
      },
    });

    expect(
      await screen.findByRole('searchbox', { name: 'Hledat' })
    ).toHaveValue('Svob');
    expect(screen.getByRole('combobox', { name: 'Stav' })).toHaveTextContent(
      'Archivované'
    );
    expect(screen.getByRole('combobox', { name: 'Staženo' })).toHaveTextContent(
      'Novák Jan'
    );
    expect(
      screen.getByRole('combobox', { name: 'Plánující lékař' })
    ).toHaveTextContent('Dvořák Karel');
    expect(screen.getByRole('combobox', { name: 'Plánuje' })).toHaveTextContent(
      'Malá Jana'
    );
    expect(screen.getByLabelText('Simulace (od – do)')).toHaveValue(
      '01.03.2026 – 05.03.2026'
    );
    expect(screen.getByLabelText('Zahájení (od – do)')).toHaveValue(
      '10.03.2026 – 20.03.2026'
    );
    expect(screen.getByLabelText('Zakreslení (od – do)')).toHaveValue(
      '06.03.2026 – 09.03.2026'
    );
  });

  it('should show every series and every worker by default', async () => {
    renderFilters();

    expect(
      await screen.findByRole('combobox', { name: 'Stav' })
    ).toHaveTextContent('Vše');
    expect(screen.getByRole('combobox', { name: 'Staženo' })).toHaveTextContent(
      '— všichni —'
    );
    expect(
      screen.getByRole('combobox', { name: 'Plánující lékař' })
    ).toHaveTextContent('— všichni —');
    expect(screen.getByRole('combobox', { name: 'Plánuje' })).toHaveTextContent(
      '— všichni —'
    );
    expect(screen.getByPlaceholderText('RČ, příjmení, jméno…')).toHaveValue('');
  });

  it('should offer physicists for downloading and planning and doctors for contouring', async () => {
    renderFilters();

    expect(
      await getOptionNames(
        await screen.findByRole('combobox', { name: 'Staženo' })
      )
    ).toEqual(['— všichni —', 'Novák Jan', 'Malá Jana']);
    expect(
      await getOptionNames(screen.getByRole('combobox', { name: 'Plánuje' }))
    ).toEqual(['— všichni —', 'Novák Jan', 'Malá Jana']);
    expect(
      await getOptionNames(
        screen.getByRole('combobox', { name: 'Plánující lékař' })
      )
    ).toEqual(['— všichni —', 'Dvořák Karel']);
  });

  it.each<[string, string, Partial<PacientFilterValues>]>([
    ['Stav', 'Aktivní', { stav: 'active' }],
    ['Stav', 'Archivované', { stav: 'archived' }],
    ['Staženo', 'Malá Jana', { stazeniUzivatelId: 4 }],
    ['Plánující lékař', 'Dvořák Karel', { konturaceUzivatelId: 7 }],
    ['Plánuje', 'Novák Jan', { planovaniUzivatelId: 3 }],
  ])(
    'should report the filters with "%s" changed to "%s"',
    async (filterName, optionName, change) => {
      const onChange = vi.fn();
      renderFilters({ onChange });

      await selectOption(
        await screen.findByRole('combobox', { name: filterName }),
        optionName
      );

      expect(onChange).toHaveBeenCalledWith({
        ...DEFAULT_PACIENT_FILTERS,
        ...change,
      });
    }
  );

  it.each<[string, Partial<PacientFilterValues>]>([
    ['Simulace (od – do)', { ctSim: { from: '2026-03-02', to: '2026-03-09' } }],
    [
      'Zahájení (od – do)',
      { zahajeni: { from: '2026-03-02', to: '2026-03-09' } },
    ],
    [
      'Zakreslení (od – do)',
      { zakresleni: { from: '2026-03-02', to: '2026-03-09' } },
    ],
  ])('should report the range typed into "%s"', async (label, change) => {
    const onChange = vi.fn();
    renderFilters({ onChange });

    await userEvent.type(
      await screen.findByLabelText(label),
      '02.03.2026 – 09.03.2026'
    );
    await userEvent.tab();

    expect(onChange).toHaveBeenLastCalledWith({
      ...DEFAULT_PACIENT_FILTERS,
      ...change,
    });
  });

  describe('when the user types into the search', () => {
    it('should report the filters with the typed text', async () => {
      const onChange = vi.fn();
      renderFilters({ onChange });

      await userEvent.type(
        await screen.findByRole('searchbox', { name: 'Hledat' }),
        'S'
      );

      expect(onChange).toHaveBeenCalledWith({
        ...DEFAULT_PACIENT_FILTERS,
        search: 'S',
      });
    });
  });

  describe('when the user clears the filters', () => {
    it('should ask for the filters to be reset', async () => {
      const onClear = vi.fn();
      renderFilters({
        values: { ...DEFAULT_PACIENT_FILTERS, stav: 'active' },
        onClear,
      });

      await userEvent.click(
        await screen.findByRole('button', { name: 'Zrušit filtry' })
      );

      expect(onClear).toHaveBeenCalledOnce();
    });
  });
});

function renderFilters(overrides: FiltersOverrides = {}): void {
  renderWithProviders(
    <PacientFilters
      values={DEFAULT_PACIENT_FILTERS}
      fyzici={PACIENT_LIST_USERS.fyzici}
      lekari={PACIENT_LIST_USERS.lekari}
      onChange={vi.fn()}
      onClear={vi.fn()}
      {...overrides}
    />
  );
}
