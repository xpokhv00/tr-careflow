import { screen, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import { describe, expect, it, vi } from 'vitest';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { PACIENT_LIST_USERS } from '../../test/mocks/pacientPage';
import { DEFAULT_PACIENT_FILTERS } from '../../utils/pacientFilters';
import type { PacientFilterValues } from '../../utils/pacientFilters';
import { PacientFilters } from './PacientFilters';

type FiltersOverrides = Partial<React.ComponentProps<typeof PacientFilters>>;

describe('PacientFilters', () => {
  it('should show the current value of every filter', () => {
    renderFilters({
      values: {
        ...DEFAULT_PACIENT_FILTERS,
        stav: 'archived',
        stazeniUzivatelId: 3,
        konturaceUzivatelId: 7,
        planovaniUzivatelId: 4,
        ctSim: { from: '2026-03-01', to: '2026-03-05' },
        zahajeni: { from: '2026-03-10', to: '2026-03-20' },
        zakresleni: { from: '2026-03-06', to: '2026-03-09' },
      },
    });

    expect(screen.getByRole('combobox', { name: 'Stav' })).toHaveValue(
      'archived'
    );
    expect(screen.getByRole('combobox', { name: 'Staženo' })).toHaveValue('3');
    expect(
      screen.getByRole('combobox', { name: 'Plánující lékař' })
    ).toHaveValue('7');
    expect(screen.getByRole('combobox', { name: 'Plánuje' })).toHaveValue('4');
    expect(screen.getByLabelText('Simulace od')).toHaveValue('01.03.2026');
    expect(screen.getByLabelText('Simulace do')).toHaveValue('05.03.2026');
    expect(screen.getByLabelText('Zahájení od')).toHaveValue('10.03.2026');
    expect(screen.getByLabelText('Zahájení do')).toHaveValue('20.03.2026');
    expect(screen.getByLabelText('Zakreslení od')).toHaveValue('06.03.2026');
    expect(screen.getByLabelText('Zakreslení do')).toHaveValue('09.03.2026');
  });

  it('should show every series and every worker by default', () => {
    renderFilters();

    expect(screen.getByRole('combobox', { name: 'Stav' })).toHaveValue('all');
    expect(screen.getByRole('combobox', { name: 'Staženo' })).toHaveValue('');
    expect(
      screen.getByRole('combobox', { name: 'Plánující lékař' })
    ).toHaveValue('');
    expect(screen.getByRole('combobox', { name: 'Plánuje' })).toHaveValue('');
  });

  it('should offer physicists for downloading and planning and doctors for contouring', () => {
    renderFilters();

    expect(getOptions('Staženo')).toEqual([
      '— všichni —',
      'Novák Jan',
      'Malá Jana',
    ]);
    expect(getOptions('Plánuje')).toEqual([
      '— všichni —',
      'Novák Jan',
      'Malá Jana',
    ]);
    expect(getOptions('Plánující lékař')).toEqual([
      '— všichni —',
      'Dvořák Karel',
    ]);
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

      await userEvent.selectOptions(
        screen.getByRole('combobox', { name: filterName }),
        optionName
      );

      expect(onChange).toHaveBeenCalledWith({
        ...DEFAULT_PACIENT_FILTERS,
        ...change,
      });
    }
  );

  it.each<[string, string, Partial<PacientFilterValues>]>([
    [
      'Simulace od',
      'Simulace do',
      { ctSim: { from: '2026-03-02', to: '2026-03-09' } },
    ],
    [
      'Zahájení od',
      'Zahájení do',
      { zahajeni: { from: '2026-03-02', to: '2026-03-09' } },
    ],
    [
      'Zakreslení od',
      'Zakreslení do',
      { zakresleni: { from: '2026-03-02', to: '2026-03-09' } },
    ],
  ])(
    'should report the range typed into "%s" and "%s"',
    async (fromLabel, toLabel, change) => {
      const onChange = vi.fn();
      renderFilters({ onChange });

      await userEvent.type(screen.getByLabelText(fromLabel), '02.03.2026');
      await userEvent.type(screen.getByLabelText(toLabel), '09.03.2026');
      await userEvent.tab();

      expect(onChange).toHaveBeenLastCalledWith({
        ...DEFAULT_PACIENT_FILTERS,
        ...change,
      });
    }
  );

  describe('when the user clears the filters', () => {
    it('should ask for the filters to be reset', async () => {
      const onClear = vi.fn();
      renderFilters({
        values: { ...DEFAULT_PACIENT_FILTERS, stav: 'active' },
        onClear,
      });

      await userEvent.click(
        screen.getByRole('button', { name: 'Zrušit filtry' })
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

function getOptions(filterName: string): Array<string | null> {
  return within(screen.getByRole('combobox', { name: filterName }))
    .getAllByRole('option')
    .map((option) => option.textContent);
}
