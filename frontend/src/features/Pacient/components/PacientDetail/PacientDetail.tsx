import { Heading, Section, Stack } from '@carbon/react';
import type { Kurz } from '../../../../api/kurz';
import type { PacientDetail as PacientDetailData } from '../../../../api/pacient';
import type { PacientEditLockFailure } from '../../../../api/pacientEditLock';
import type { SerieListItem } from '../../../../api/serie';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { PacientEditLockNotification } from '../PacientEditLockNotification/PacientEditLockNotification';
import styles from './PacientDetail.module.scss';
import { PacientDetailHeader } from './PacientDetailHeader';
import { PacientSerieTable } from './PacientSerieTable';

const DETAIL_HEADING_LEVEL = 3;

type PacientDetailProps = {
  pacient: PacientDetailData;
  expandedSerieId: number | undefined;
  expandedKurzy: Array<Kurz> | undefined;
  hasKurzyError: boolean;
  lockFailure: PacientEditLockFailure | undefined;
  isCreateSerieDisabled: boolean;
  onClose: () => void;
  onCreateSerie: () => void;
  onToggleKurzy: (serie: SerieListItem) => void;
};

export const PacientDetail: React.FC<PacientDetailProps> = ({
  pacient,
  expandedSerieId,
  expandedKurzy,
  hasKurzyError,
  lockFailure,
  isCreateSerieDisabled,
  onClose,
  onCreateSerie,
  onToggleKurzy,
}) => {
  const { t } = usePacientTranslation();

  return (
    <Section
      as="article"
      level={DETAIL_HEADING_LEVEL}
      className={styles.detail}
    >
      <Stack gap={8}>
        <Stack gap={5}>
          <PacientDetailHeader
            pacient={pacient}
            isCreateSerieDisabled={isCreateSerieDisabled}
            onClose={onClose}
            onCreateSerie={onCreateSerie}
          />
          {lockFailure && <PacientEditLockNotification failure={lockFailure} />}
        </Stack>
        <Section as="section">
          <Stack gap={5}>
            <Heading>{t('SerieListTitle')}</Heading>
            <PacientSerieTable
              series={pacient.serie}
              expandedSerieId={expandedSerieId}
              expandedKurzy={expandedKurzy}
              hasKurzyError={hasKurzyError}
              onToggleKurzy={onToggleKurzy}
            />
          </Stack>
        </Section>
      </Stack>
    </Section>
  );
};
