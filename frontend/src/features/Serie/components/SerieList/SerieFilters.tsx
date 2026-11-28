import { Button } from '@ui5/webcomponents-react/Button';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Input } from '@ui5/webcomponents-react/Input';
import { Label } from '@ui5/webcomponents-react/Label';
import type { Uzivatel } from '../../../../api/codebooks';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { CodebookSelect } from '../../../../shared/components/CodebookSelect/CodebookSelect';
import { DateRangeField } from '../../../../shared/components/DateRangeField/DateRangeField';
import { SPACE } from '../../../../shared/utils/space';
import type { SerieFilterValues } from '../../utils/serieFilters';
import styles from './SerieList.module.css';
import { SerieQuickFilters } from './SerieQuickFilters';
import { SerieStavSelect } from './SerieStavSelect';

const SEARCH_ID = 'serie-filter-search';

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
    <>
      <FlexBox
        className={styles.filters}
        alignItems="End"
        wrap="Wrap"
        gap={SPACE.tiny}
      >
        <FlexBox direction="Column">
          <Label for={SEARCH_ID}>{t('SearchLabel')}</Label>
          <Input
            id={SEARCH_ID}
            className={styles.search}
            type="Search"
            placeholder={t('SearchPlaceholder')}
            value={values.search}
            onInput={(event) =>
              onChange({ ...values, search: event.target.value })
            }
          />
        </FlexBox>
        <SerieStavSelect
          value={values.stav}
          onChange={(stav) => onChange({ ...values, stav })}
        />
        <DateRangeField
          id="serie-filter-zahajeni"
          labelText={t('FilterZahajeni')}
          value={values.zahajeni}
          onChange={(zahajeni) => onChange({ ...values, zahajeni })}
        />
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
        <Button design="Transparent" onClick={onClear}>
          {t('ClearFilters')}
        </Button>
      </FlexBox>
      <SerieQuickFilters values={values} onChange={onChange} />
    </>
  );
};
