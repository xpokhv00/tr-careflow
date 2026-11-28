import { Button } from '@carbon/react';
import type { Uzivatel } from '../../../../api/codebooks';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { CodebookSelect } from '../../../../shared/components/CodebookSelect/CodebookSelect';
import type { CodebookOption } from '../../../../shared/components/CodebookSelect/CodebookSelect';
import { DateRangeField } from '../../../../shared/components/DateRangeField/DateRangeField';
import { SerieStavSelect } from '../../../Serie/components/SerieList/SerieStavSelect';
import type { PacientFilterValues } from '../../utils/pacientFilters';
import styles from './PacientList.module.scss';

type PacientFiltersProps = {
  values: PacientFilterValues;
  fyzici: Array<Uzivatel>;
  lekari: Array<Uzivatel>;
  onChange: (values: PacientFilterValues) => void;
  onClear: () => void;
};

export const PacientFilters: React.FC<PacientFiltersProps> = ({
  values,
  fyzici,
  lekari,
  onChange,
  onClear,
}) => {
  const { t } = usePacientTranslation();
  const fyzikOptions = fyzici.map(toOption);

  return (
    <div className={styles.filters}>
      <div className={styles.filter}>
        <SerieStavSelect
          value={values.stav}
          onChange={(stav) => onChange({ ...values, stav })}
        />
      </div>
      <div className={styles.filter}>
        <CodebookSelect
          id="pacient-filter-stazeni"
          labelText={t('FilterStazeno')}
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
          id="pacient-filter-konturace"
          labelText={t('FilterPlanujiciLekar')}
          emptyText={t('FilterAllUsers')}
          options={lekari.map(toOption)}
          value={values.konturaceUzivatelId}
          onChange={(konturaceUzivatelId) =>
            onChange({ ...values, konturaceUzivatelId })
          }
        />
      </div>
      <div className={styles.filter}>
        <CodebookSelect
          id="pacient-filter-planovani"
          labelText={t('FilterPlanuje')}
          emptyText={t('FilterAllUsers')}
          options={fyzikOptions}
          value={values.planovaniUzivatelId}
          onChange={(planovaniUzivatelId) =>
            onChange({ ...values, planovaniUzivatelId })
          }
        />
      </div>
      <div className={styles.rangeFilter}>
        <DateRangeField
          id="pacient-filter-ct-sim"
          fromLabelText={t('FilterSimulaceFrom')}
          toLabelText={t('FilterSimulaceTo')}
          value={values.ctSim}
          onChange={(ctSim) => onChange({ ...values, ctSim })}
        />
      </div>
      <div className={styles.rangeFilter}>
        <DateRangeField
          id="pacient-filter-zahajeni"
          fromLabelText={t('FilterZahajeniFrom')}
          toLabelText={t('FilterZahajeniTo')}
          value={values.zahajeni}
          onChange={(zahajeni) => onChange({ ...values, zahajeni })}
        />
      </div>
      <div className={styles.rangeFilter}>
        <DateRangeField
          id="pacient-filter-zakresleni"
          fromLabelText={t('FilterZakresleniFrom')}
          toLabelText={t('FilterZakresleniTo')}
          value={values.zakresleni}
          onChange={(zakresleni) => onChange({ ...values, zakresleni })}
        />
      </div>
      <Button kind="ghost" onClick={onClear}>
        {t('ClearFilters')}
      </Button>
    </div>
  );
};

function toOption({ uzivatelID, fullName }: Uzivatel): CodebookOption {
  return { value: uzivatelID, label: fullName };
}
