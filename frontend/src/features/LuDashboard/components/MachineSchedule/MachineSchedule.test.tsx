import { screen, within } from '@testing-library/react';
import { describe, expect, it } from 'vitest';
import type { LuDashboardMachine } from '../../../../api/luDashboard';
import {
  mockLuDashboardDay,
  mockLuDashboardMachine,
} from '../../../../test/mocks/luDashboard';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import { MachineSchedule } from './MachineSchedule';

describe('MachineSchedule', () => {
  it('should explain what the numbers of the table mean', () => {
    renderSchedule([mockLuDashboardMachine()]);

    const panel = screen.getByRole('region', {
      name: 'Provoz ozařovacích přístrojů',
    });
    expect(
      within(panel).getByRole('heading', {
        name: 'Provoz ozařovacích přístrojů',
      })
    ).toBeVisible();
    expect(
      within(panel).getByText(
        'Počet pacientů a plánované časy prvního a posledního ozařování'
      )
    ).toBeVisible();
  });

  it('should have a column for the machine and for each of the five days', () => {
    renderSchedule([mockLuDashboardMachine()]);

    expect(
      screen.getAllByRole('columnheader').map((header) => header.textContent)
    ).toEqual([
      'Přístroj',
      'neděle 08.11.2026',
      'pondělí 09.11.2026',
      'úterý 10.11.2026',
      'středa 11.11.2026',
      'čtvrtek 12.11.2026',
    ]);
  });

  it('should mark the column of the selected day only', () => {
    renderSchedule([mockLuDashboardMachine()]);

    expect(
      screen.getByRole('columnheader', { name: 'úterý 10.11.2026' })
    ).toHaveAttribute('aria-current', 'date');
    expect(
      screen.getByRole('columnheader', { name: 'středa 11.11.2026' })
    ).not.toHaveAttribute('aria-current');
  });

  it('should show the patients and the scheduled times of a machine on every day', () => {
    renderSchedule([
      mockLuDashboardMachine({
        machineId: 'LU1',
        days: [
          mockLuDashboardDay({ date: '2026-11-08', patientCount: 3 }),
          mockLuDashboardDay({
            date: '2026-11-09',
            patientCount: 28,
            firstScheduledTime: '07:00',
            lastScheduledTime: '15:30',
          }),
          mockLuDashboardDay({
            date: '2026-11-10',
            patientCount: 30,
            firstScheduledTime: '06:45',
            lastScheduledTime: '19:45',
          }),
          mockLuDashboardDay({
            date: '2026-11-11',
            patientCount: 1,
            firstScheduledTime: '08:15',
            lastScheduledTime: '08:15',
          }),
          mockLuDashboardDay({ date: '2026-11-12', patientCount: 29 }),
        ],
      }),
    ]);

    expect(getTableRows()).toEqual([
      [
        'LU1',
        '3 07:00–16:10',
        '28 07:00–15:30',
        '30 06:45–19:45',
        '1 08:15–08:15',
        '29 07:00–16:10',
      ],
    ]);
  });

  it('should show a zero and no times for a day without treatments', () => {
    renderSchedule([
      mockLuDashboardMachine({
        days: [
          { date: '2026-11-08', patientCount: 0 },
          { date: '2026-11-09', patientCount: 0 },
          { date: '2026-11-10', patientCount: 0 },
          { date: '2026-11-11', patientCount: 0 },
          { date: '2026-11-12', patientCount: 0 },
        ],
      }),
    ]);

    expect(getTableRows()).toEqual([
      ['LU1', '0 –', '0 –', '0 –', '0 –', '0 –'],
    ]);
  });

  it('should list the machines in the order of the dashboard', () => {
    renderSchedule([
      mockLuDashboardMachine({ machineId: 'LU1' }),
      mockLuDashboardMachine({ machineId: 'LU2' }),
      mockLuDashboardMachine({ machineId: 'Halcyon' }),
    ]);

    expect(
      screen.getAllByRole('rowheader').map((header) => header.textContent)
    ).toEqual(['LU1', 'LU2', 'Halcyon']);
  });
});

function renderSchedule(machines: Array<LuDashboardMachine>): void {
  renderWithProviders(
    <MachineSchedule
      selectedDate="2026-11-10"
      dates={[
        '2026-11-08',
        '2026-11-09',
        '2026-11-10',
        '2026-11-11',
        '2026-11-12',
      ]}
      machines={machines}
    />
  );
}

function getTableRows(): Array<Array<string | null>> {
  return within(
    screen.getByRole('table', { name: 'Provoz ozařovacích přístrojů' })
  )
    .getAllByRole('row')
    .slice(1)
    .map((row) =>
      [
        ...within(row).getAllByRole('rowheader'),
        ...within(row).getAllByRole('cell'),
      ].map((cell) => cell.textContent)
    );
}
