import { Button, FormGroup, SelectableTag, Stack } from '@carbon/react';
import type { Uzivatel } from '../../../../api/codebooks';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { CodebookSelect } from '../../../../shared/components/CodebookSelect/CodebookSelect';
import { DateRangeField } from '../../../../shared/components/DateRangeField/DateRangeField';
import type { SerieFilterValues } from '../../utils/serieFilters';
import styles from './SerieList.module.scss';
import { SerieStavSelect } from './SerieStavSelect';

type SerieFiltersProps = {
  values: SerieFilterValues;
  fyzici: Array<Uzivatel>;
  onChange: (values: SerieFilterValues) => void;
  onClear: () => void;
};

export const SerieFilters: React.FC<SerieFiltersProps> = ({
  values,
  fyzici,
  onChange,
  onClear,
}) => {
  const { t } = useSerieTranslation();
  const fyzikOptions = fyzici.map(({ uzivatelID, fullName }) => ({
    value: uzivatelID,
    label: fullName,
  }));

  return (
    <Stack gap={5}>
      <div className={styles.filters}>
        <div className={styles.filter}>
          <SerieStavSelect
            value={values.stav}
            onChange={(stav) => onChange({ ...values, stav })}
          />
        </div>
        <div className={styles.rangeFilter}>
          <DateRangeField
            id="serie-filter-zahajeni"
            fromLabelText={t('FilterZahajeniFrom')}
            toLabelText={t('FilterZahajeniTo')}
            value={values.zahajeni}
            onChange={(zahajeni) => onChange({ ...values, zahajeni })}
          />
        </div>
        <div className={styles.filter}>
          <CodebookSelect
            id="serie-filter-stazeni"
            labelText={t('FilterStazeniFyzik')}
            emptyText={t('FilterAllUsers')}
            options={fyzikOptions}
            value={values.stazeniUzivatelId}
            onChange={(stazeniUzivatelId) =>
              onChange({ ...values, stazeniUzivatelId })
            }
          />
        </div>
        <div className={styles.filter}>
          <CodebookSelect
            id="serie-filter-planovani"
            labelText={t('FilterPlanovaniFyzik')}
            emptyText={t('FilterAllUsers')}
            options={fyzikOptions}
            value={values.planovaniUzivatelId}
            onChange={(planovaniUzivatelId) =>
              onChange({ ...values, planovaniUzivatelId })
            }
          />
        </div>
        <Button kind="ghost" onClick={onClear}>
          {t('ClearFilters')}
        </Button>
      </div>
      <FormGroup legendText={t('QuickFilters')}>
        <SelectableTag
          text={t('QuickFilterUrgentOvs')}
          selected={values.urgentOvs}
          onChange={(urgentOvs: boolean) => onChange({ ...values, urgentOvs })}
        />
        <SelectableTag
          text={t('QuickFilterKPlanovani')}
          selected={values.kPlanovani}
          onChange={(kPlanovani: boolean) =>
            onChange({ ...values, kPlanovani })
          }
        />
      </FormGroup>
    </Stack>
  );
};
