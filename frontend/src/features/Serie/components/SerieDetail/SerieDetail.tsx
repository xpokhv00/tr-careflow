import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Label } from '@ui5/webcomponents-react/Label';
import { ObjectPage } from '@ui5/webcomponents-react/ObjectPage';
import { ObjectPageSection } from '@ui5/webcomponents-react/ObjectPageSection';
import { ObjectPageTitle } from '@ui5/webcomponents-react/ObjectPageTitle';
import { Text } from '@ui5/webcomponents-react/Text';
import { Title } from '@ui5/webcomponents-react/Title';
import type { PacientEditLockFailure } from '../../../../api/pacientEditLock';
import type { SerieDetail as SerieDetailData } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { ErrorNotification } from '../../../../shared/components/ErrorNotification/ErrorNotification';
import { SPACE } from '../../../../shared/utils/space';
import { PacientEditLockNotification } from '../../../Pacient/components/PacientEditLockNotification/PacientEditLockNotification';
import { SerieAudit } from './SerieAudit';
import styles from './SerieDetail.module.css';
import { SerieDetailActions } from './SerieDetailActions';
import { SerieDetailBreadcrumbs } from './SerieDetailBreadcrumbs';
import { SerieDetailFrame } from './SerieDetailFrame';
import { SerieOverview } from './SerieOverview';

const SECTION_ID = {
  workflow: 'serie-workflow',
  basicInfo: 'serie-basic-info',
  note: 'serie-note',
  kurzy: 'serie-kurzy',
  audit: 'serie-audit',
} as const;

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
    <SerieDetailFrame onClose={onClose}>
      <ObjectPage
        titleArea={
          <ObjectPageTitle
            breadcrumbs={<SerieDetailBreadcrumbs serieName={serie.name} />}
            header={
              <Title level="H2" size="H4">
                {serie.name}
              </Title>
            }
            subHeader={<Label>{serie.pacientFullName}</Label>}
            actionsBar={
              <SerieDetailActions
                serie={serie}
                isEditDisabled={isEditDisabled}
                onEdit={onEdit}
                onToggleStatus={onToggleStatus}
              />
            }
          />
        }
      >
        <ObjectPageSection
          id={SECTION_ID.workflow}
          titleText={t('SectionWorkflow')}
        >
          <FlexBox direction="Column" gap={SPACE.tiny}>
            {lockFailure && (
              <PacientEditLockNotification failure={lockFailure} />
            )}
            {hasRefreshError && (
              <ErrorNotification title={t('LoadingFailed')} />
            )}
            {workflow}
          </FlexBox>
        </ObjectPageSection>
        <ObjectPageSection
          id={SECTION_ID.basicInfo}
          titleText={t('SectionBasicInfo')}
        >
          <SerieOverview serie={serie} />
        </ObjectPageSection>
        <ObjectPageSection id={SECTION_ID.note} titleText={t('SectionNote')}>
          <Text className={styles.note}>{serie.note ?? t('NoValue')}</Text>
        </ObjectPageSection>
        <ObjectPageSection id={SECTION_ID.kurzy} titleText={t('SectionKurzy')}>
          {kurzy}
        </ObjectPageSection>
        <ObjectPageSection id={SECTION_ID.audit} titleText={t('SectionAudit')}>
          <SerieAudit serie={serie} />
        </ObjectPageSection>
      </ObjectPage>
    </SerieDetailFrame>
  );
};
