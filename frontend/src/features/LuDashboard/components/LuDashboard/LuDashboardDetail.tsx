import { MessageStrip } from '@ui5/webcomponents-react/MessageStrip';
import type { LuDashboard } from '../../../../api/luDashboard';
import { useLuDashboardTranslation } from '../../../../i18n/hooks';
import { formatDate } from '../../../../shared/utils/date';
import { hasScheduledPatients } from '../../utils/machineLoad';
import { KpiTiles } from '../KpiTiles/KpiTiles';
import { MachineSchedule } from '../MachineSchedule/MachineSchedule';
import { TreatmentProgress } from '../TreatmentProgress/TreatmentProgress';
import styles from './LuDashboardDetail.module.css';

type LuDashboardDetailProps = {
  dashboard: LuDashboard;
};

export const LuDashboardDetail: React.FC<LuDashboardDetailProps> = ({
  dashboard: { date, dates, kpis, machines },
}) => {
  const { t } = useLuDashboardTranslation();

  return (
    <>
      <KpiTiles kpis={kpis} />
      {hasScheduledPatients(machines) ? (
        <div className={styles.panels}>
          <TreatmentProgress date={date} machines={machines} />
          <MachineSchedule
            selectedDate={date}
            dates={dates}
            machines={machines}
          />
        </div>
      ) : (
        <MessageStrip design="Information" hideCloseButton>
          {t('NoTreatmentsInDays', {
            from: formatDate(dates[0]),
            to: formatDate(dates.at(-1)),
          })}
        </MessageStrip>
      )}
    </>
  );
};
