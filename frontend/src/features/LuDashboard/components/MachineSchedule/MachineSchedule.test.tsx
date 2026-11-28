import { describe, expect, it } from 'vitest';
import type { LuDashboardMachine } from '../../../../api/luDashboard';
import {
  mockLuDashboardDay,
  mockLuDashboardMachine,
} from '../../../../test/mocks/luDashboard';
import { renderWithProviders } from '../../../../test/renderWithProviders';
import {
  getCellTexts,
  getTableRows,
  getText,
} from '../../../../test/ui5/interactions';
import { screen, within } from '../../../../test/ui5/screen';
import { MachineSchedule } from './MachineSchedule';

describe('MachineSchedule', () => {
  it('should explain what the numbers of the table mean', async () => {
    renderSchedule([mockLuDashboardMachine()]);

    const panel = await screen.findByRole('region', {
      name: 'Karta Provoz ozařovacích přístrojů',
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

  it('should have a column for the machine and for each of the five days', async () => {
    renderSchedule([mockLuDashboardMachine()]);

    expect(
      within(await findTable())
        .getAllByRole('columnheader')
        .map(getText)
    ).toEqual([
      'Přístroj',
      'neděle 08.11.2026',
      'pondělí 09.11.2026',
      'úterý 10.11.2026',
      'středa 11.11.2026',
      'čtvrtek 12.11.2026',
    ]);
  });

  it('should name the column of the selected day as the selected one, and no other', async () => {
    renderSchedule([mockLuDashboardMachine()]);
    const table = await findTable();

    expect(
      within(table).getByRole('columnheader', {
        name: 'úterý 10.11.2026 (vybraný den)',
      })
    ).toBeVisible();
    expect(
      within(table).getByRole('columnheader', { name: 'středa 11.11.2026' })
    ).toBeVisible();
  });

  it('should show the patients and the scheduled times of a machine on every day', async () => {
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

    expect(await getRows()).toEqual([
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

  it('should show a zero and no times for a day without treatments', async () => {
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

    expect(await getRows()).toEqual([
      ['LU1', '0 –', '0 –', '0 –', '0 –', '0 –'],
    ]);
  });

  it('should show no value for a day the machine has no record of', async () => {
    renderSchedule([
      mockLuDashboardMachine({
        days: [mockLuDashboardDay({ date: '2026-11-10', patientCount: 30 })],
      }),
    ]);

    expect(await getRows()).toEqual([
      ['LU1', '–', '–', '30 07:00–16:10', '–', '–'],
    ]);
  });

  it('should list the machines in the order of the dashboard', async () => {
    renderSchedule([
      mockLuDashboardMachine({ machineId: 'LU1' }),
      mockLuDashboardMachine({ machineId: 'LU2' }),
      mockLuDashboardMachine({ machineId: 'Halcyon' }),
    ]);

    expect((await getRows()).map(([machineId]) => machineId)).toEqual([
      'LU1',
      'LU2',
      'Halcyon',
    ]);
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

function findTable(): Promise<HTMLElement> {
  return screen.findByRole('grid', { name: 'Provoz ozařovacích přístrojů' });
}

async function getRows(): Promise<Array<Array<string>>> {
  return getTableRows(await findTable()).map(getCellTexts);
}
