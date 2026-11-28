import addIcon from '@ui5/webcomponents-icons/dist/add.js';
import { Button } from '@ui5/webcomponents-react/Button';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Label } from '@ui5/webcomponents-react/Label';
import { ObjectPage } from '@ui5/webcomponents-react/ObjectPage';
import { ObjectPageSection } from '@ui5/webcomponents-react/ObjectPageSection';
import { ObjectPageTitle } from '@ui5/webcomponents-react/ObjectPageTitle';
import { Title } from '@ui5/webcomponents-react/Title';
import type { Kurz } from '../../../../api/kurz';
import type { PacientDetail as PacientDetailData } from '../../../../api/pacient';
import type { PacientEditLockFailure } from '../../../../api/pacientEditLock';
import type { SerieListItem } from '../../../../api/serie';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { SPACE } from '../../../../shared/utils/space';
import { SerieDetailFrame } from '../../../Serie/components/SerieDetail/SerieDetailFrame';
import { PacientEditLockNotification } from '../PacientEditLockNotification/PacientEditLockNotification';
import { PacientBreadcrumbs } from './PacientBreadcrumbs';
import { PacientSerieTable } from './PacientSerieTable';
import { SerieKurzy } from './SerieKurzy';

const SERIE_SECTION_ID = 'pacient-serie';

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
  const expandedSerie = pacient.serie.find(
    (serie) => serie.serieID === expandedSerieId
  );

  return (
    <SerieDetailFrame onClose={onClose}>
      <ObjectPage
        titleArea={
          <ObjectPageTitle
            breadcrumbs={<PacientBreadcrumbs pacientName={pacient.fullName} />}
            header={
              <Title level="H2" size="H4">
                {pacient.fullName}
              </Title>
            }
            subHeader={
              <Label>
                {t('RodneCisloValue', { rodneCislo: pacient.rodneCislo })}
              </Label>
            }
            actionsBar={
              <Button
                design="Emphasized"
                icon={addIcon}
                disabled={isCreateSerieDisabled}
                onClick={onCreateSerie}
              >
                {t('NewSerie')}
              </Button>
            }
          />
        }
      >
        <ObjectPageSection
          id={SERIE_SECTION_ID}
          titleText={t('SerieListTitle')}
        >
          <FlexBox direction="Column" gap={SPACE.small}>
            {lockFailure && (
              <PacientEditLockNotification failure={lockFailure} />
            )}
            <PacientSerieTable
              series={pacient.serie}
              expandedSerieId={expandedSerieId}
              onToggleKurzy={onToggleKurzy}
            />
            {expandedSerie && (
              <SerieKurzy
                serieName={expandedSerie.name}
                kurzy={expandedKurzy}
                hasError={hasKurzyError}
              />
            )}
          </FlexBox>
        </ObjectPageSection>
      </ObjectPage>
    </SerieDetailFrame>
  );
};
