import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@carbon/react';
import type { LuDashboardMachine } from '../../../../api/luDashboard';
import { useLuDashboardTranslation } from '../../../../i18n/hooks';
import { DashboardPanel } from '../DashboardPanel/DashboardPanel';
import { ScheduleDateHeader } from './ScheduleDateHeader';
import { ScheduleDay } from './ScheduleDay';

type MachineScheduleProps = {
  selectedDate: string;
  dates: Array<string>;
  machines: Array<Pick<LuDashboardMachine, 'machineId' | 'days'>>;
};

export const MachineSchedule: React.FC<MachineScheduleProps> = ({
  selectedDate,
  dates,
  machines,
}) => {
  const { t } = useLuDashboardTranslation();
  const title = t('ScheduleTitle');

  return (
    <DashboardPanel title={title} description={t('ScheduleDescription')}>
      <Table size="md" aria-label={title}>
        <TableHead>
          <TableRow>
            <TableHeader>{t('ScheduleColumnMachine')}</TableHeader>
            {dates.map((date) => (
              <TableHeader
                key={date}
                aria-current={date === selectedDate ? 'date' : undefined}
              >
                <ScheduleDateHeader
                  date={date}
                  isSelected={date === selectedDate}
                />
              </TableHeader>
            ))}
          </TableRow>
        </TableHead>
        <TableBody>
          {machines.map(({ machineId, days }) => (
            <TableRow key={machineId}>
              <TableHeader scope="row">{machineId}</TableHeader>
              {days.map((day) => (
                <TableCell key={day.date}>
                  <ScheduleDay
                    day={day}
                    isSelected={day.date === selectedDate}
                  />
                </TableCell>
              ))}
            </TableRow>
          ))}
        </TableBody>
      </Table>
    </DashboardPanel>
  );
};
