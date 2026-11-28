import type { LuDashboardMachine } from '../../../api/luDashboard';

type MachineProgress = Pick<
  LuDashboardMachine,
  'completedPatients' | 'remainingPatients'
>;

export function getSelectedDayPatients({
  completedPatients,
  remainingPatients,
}: MachineProgress): number {
  return completedPatients + remainingPatients;
}

export function hasSelectedDayPatients(
  machines: Array<MachineProgress>
): boolean {
  return machines.some((machine) => getSelectedDayPatients(machine) > 0);
}

export function hasScheduledPatients(
  machines: Array<Pick<LuDashboardMachine, 'days'>>
): boolean {
  return machines.some(({ days }) =>
    days.some(({ patientCount }) => patientCount > 0)
  );
}
