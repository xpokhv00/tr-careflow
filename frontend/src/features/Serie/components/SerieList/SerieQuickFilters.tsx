import { Button } from '@ui5/webcomponents-react/Button';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Label } from '@ui5/webcomponents-react/Label';
import { ToggleButton } from '@ui5/webcomponents-react/ToggleButton';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { SPACE } from '../../../../shared/utils/space';
import type { SerieFilterValues } from '../../utils/serieFilters';
import styles from './SerieList.module.css';

type SerieQuickFiltersProps = {
  values: SerieFilterValues;
  onChange: (values: SerieFilterValues) => void;
};

export const SerieQuickFilters: React.FC<SerieQuickFiltersProps> = ({
  values,
  onChange,
}) => {
  const { t } = useSerieTranslation();
  const { urgentOvs, kPlanovani } = values;

  return (
    <FlexBox
      className={styles.filters}
      alignItems="Center"
      wrap="Wrap"
      gap={SPACE.tiny}
      role="group"
      aria-label={t('QuickFilters')}
    >
      <Label showColon>{t('QuickFilters')}</Label>
      <ToggleButton
        design={urgentOvs ? 'Attention' : 'Default'}
        pressed={urgentOvs}
        onClick={() => onChange({ ...values, urgentOvs: !urgentOvs })}
      >
        {t('QuickFilterUrgentOvs')}
      </ToggleButton>
      <ToggleButton
        design={kPlanovani ? 'Emphasized' : 'Default'}
        pressed={kPlanovani}
        onClick={() => onChange({ ...values, kPlanovani: !kPlanovani })}
      >
        {t('QuickFilterKPlanovani')}
      </ToggleButton>
      {(urgentOvs || kPlanovani) && (
        <Button
          design="Transparent"
          onClick={() =>
            onChange({ ...values, urgentOvs: false, kPlanovani: false })
          }
        >
          {t('ClearQuickFilters')}
        </Button>
      )}
    </FlexBox>
  );
};
