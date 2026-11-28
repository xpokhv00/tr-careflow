import { Tile } from '@carbon/react';
import type { LuDashboardKpis } from '../../../../api/luDashboard';
import { useLuDashboardTranslation } from '../../../../i18n/hooks';
import styles from './KpiTiles.module.scss';

type KpiTilesProps = {
  kpis: LuDashboardKpis;
};

type KpiTileProps = {
  label: string;
  value: number;
};

export const KpiTiles: React.FC<KpiTilesProps> = ({ kpis }) => {
  const { t } = useLuDashboardTranslation();

  return (
    <dl className={styles.tiles}>
      <KpiTile
        label={t('KpiTreatmentPatients')}
        value={kpis.treatmentPatients}
      />
      <KpiTile label={t('KpiNewSetups')} value={kpis.newSetups} />
      <KpiTile
        label={t('KpiPediatricPatients')}
        value={kpis.pediatricPatients}
      />
      <KpiTile
        label={t('KpiStereotacticPatients')}
        value={kpis.stereotacticPatients}
      />
      <KpiTile
        label={t('KpiInterruptedPatients')}
        value={kpis.interruptedPatients}
      />
    </dl>
  );
};

const KpiTile: React.FC<KpiTileProps> = ({ label, value }) => (
  <Tile className={styles.tile}>
    <dt className={styles.label}>{label}</dt>
    <dd className={styles.value}>{value}</dd>
  </Tile>
);
