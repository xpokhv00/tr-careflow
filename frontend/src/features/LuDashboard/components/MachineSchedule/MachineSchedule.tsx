import { useMemo } from 'react';
import type { LuDashboardMachine } from '../../../../api/luDashboard';
import { useLuDashboardTranslation } from '../../../../i18n/hooks';
import { DataTable } from '../../../../shared/components/DataTable/DataTable';
import type { DataTableColumn } from '../../../../shared/components/DataTable/DataTable';
import { formatDate, formatWeekday } from '../../../../shared/utils/date';
import { DashboardPanel } from '../DashboardPanel/DashboardPanel';
import { ScheduleDateHeader } from './ScheduleDateHeader';
import { ScheduleDay } from './ScheduleDay';

const MACHINE_COLUMN_MIN_WIDTH_PX = 88;
const DAY_COLUMN_MIN_WIDTH_PX = 104;

type ScheduleMachine = Pick<LuDashboardMachine, 'machineId' | 'days'>;

type MachineScheduleProps = {
  selectedDate: string;
  dates: Array<string>;
  machines: Array<ScheduleMachine>;
};

export const MachineSchedule: React.FC<MachineScheduleProps> = ({
  selectedDate,
  dates,
  machines,
}) => {
  const { t, i18n } = useLuDashboardTranslation();
  const { language } = i18n;
  const title = t('ScheduleTitle');
  // DataTable needs the same `columns` array on every render.
  const columns = useMemo<Array<DataTableColumn<ScheduleMachine>>>(
    () => [
      {
        id: 'machine',
        header: t('ScheduleColumnMachine'),
        getValue: (machine) => machine.machineId,
        renderCell: (machine) => <strong>{machine.machineId}</strong>,
        minWidth: MACHINE_COLUMN_MIN_WIDTH_PX,
        isSortable: false,
      },
      ...dates.map((date): DataTableColumn<ScheduleMachine> => {
        const isSelected = date === selectedDate;
        const weekday = formatWeekday(date, language);
        const day = formatDate(date);
        const name = [weekday, day].join(' ');

        return {
          id: date,
          header: isSelected ? t('ScheduleSelectedDay', { day: name }) : name,
          getValue: (machine) => findDay(machine, date)?.patientCount,
          renderHeader: () => (
            <ScheduleDateHeader weekday={weekday} day={day} />
          ),
          renderCell: (machine) => <ScheduleDay day={findDay(machine, date)} />,
          minWidth: DAY_COLUMN_MIN_WIDTH_PX,
          align: 'center',
          isHighlighted: isSelected,
          isSortable: false,
        };
      }),
    ],
    [t, language, dates, selectedDate]
  );

  return (
    <DashboardPanel title={title} description={t('ScheduleDescription')}>
      <DataTable
        ariaLabel={title}
        columns={columns}
        rows={machines}
        getRowId={getMachineId}
        emptyText={t('NoRecords')}
        maxVisibleRows={machines.length}
      />
    </DashboardPanel>
  );
};

function getMachineId({ machineId }: ScheduleMachine): string {
  return machineId;
}

function findDay(
  { days }: ScheduleMachine,
  date: string
): ScheduleMachine['days'][number] | undefined {
  return days.find((day) => day.date === date);
}
