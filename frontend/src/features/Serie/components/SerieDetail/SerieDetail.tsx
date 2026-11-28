import { Heading, Section, Stack } from '@carbon/react';
import type { PacientEditLockFailure } from '../../../../api/pacientEditLock';
import type { SerieDetail as SerieDetailData } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { PacientEditLockNotification } from '../../../Pacient/components/PacientEditLockNotification/PacientEditLockNotification';
import { SerieAudit } from './SerieAudit';
import styles from './SerieDetail.module.scss';
import { SerieDetailHeader } from './SerieDetailHeader';
import { SerieOverview } from './SerieOverview';

const DETAIL_HEADING_LEVEL = 3;

type SerieDetailProps = {
  serie: SerieDetailData;
  workflow: React.ReactNode;
  kurzy: React.ReactNode;
  lockFailure: PacientEditLockFailure | undefined;
  hasRefreshError: boolean;
  isEditDisabled: boolean;
  onClose: () => void;
  onEdit: () => void;
  onToggleStatus: () => void;
};

type DetailSectionProps = React.PropsWithChildren<{
  title: string;
}>;

export const SerieDetail: React.FC<SerieDetailProps> = ({
  serie,
  workflow,
  kurzy,
  lockFailure,
  hasRefreshError,
  isEditDisabled,
  onClose,
  onEdit,
  onToggleStatus,
}) => {
  const { t } = useSerieTranslation();

  return (
    <Section
      as="article"
      level={DETAIL_HEADING_LEVEL}
      className={styles.detail}
    >
      <Stack gap={8}>
        <Stack gap={5}>
          <SerieDetailHeader
            serie={serie}
            isEditDisabled={isEditDisabled}
            onClose={onClose}
            onEdit={onEdit}
            onToggleStatus={onToggleStatus}
          />
          {lockFailure && <PacientEditLockNotification failure={lockFailure} />}
          {hasRefreshError && <ErrorNotification title={t('LoadingFailed')} />}
        </Stack>
        <DetailSection title={t('SectionWorkflow')}>{workflow}</DetailSection>
        <DetailSection title={t('SectionBasicInfo')}>
          <SerieOverview serie={serie} />
        </DetailSection>
        <DetailSection title={t('SectionNote')}>
          <p className={styles.note}>{serie.note ?? t('NoValue')}</p>
        </DetailSection>
        <DetailSection title={t('SectionKurzy')}>{kurzy}</DetailSection>
        <DetailSection title={t('SectionAudit')}>
          <SerieAudit serie={serie} />
        </DetailSection>
      </Stack>
    </Section>
  );
};

const DetailSection: React.FC<DetailSectionProps> = ({ title, children }) => (
  <Section as="section">
    <Stack gap={5}>
      <Heading>{title}</Heading>
      {children}
    </Stack>
  </Section>
);
