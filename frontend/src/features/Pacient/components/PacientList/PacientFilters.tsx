import { Button } from '@ui5/webcomponents-react/Button';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { Input } from '@ui5/webcomponents-react/Input';
import { Label } from '@ui5/webcomponents-react/Label';
import type { Uzivatel } from '../../../../api/codebooks';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { CodebookSelect } from '../../../../shared/components/CodebookSelect/CodebookSelect';
import { DateRangeField } from '../../../../shared/components/DateRangeField/DateRangeField';
import { SPACE } from '../../../../shared/utils/space';
import { SerieStavSelect } from '../../../Serie/components/SerieList/SerieStavSelect';
import type { PacientFilterValues } from '../../utils/pacientFilters';
import styles from './PacientList.module.css';

const SEARCH_ID = 'pacient-filter-search';

type PacientFiltersProps = {
  values: PacientFilterValues;
  fyzici: Array<Uzivatel>;
  lekari: Array<Uzivatel>;
  onChange: (values: PacientFilterValues) => void;
  onClear: () => void;
};

type UzivatelOption = {
  value: number;
  label: string;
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
    <FlexBox alignItems="End" wrap="Wrap" gap={SPACE.tiny}>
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
      <DateRangeField
        id="pacient-filter-ct-sim"
        labelText={t('FilterSimulace')}
        value={values.ctSim}
        onChange={(ctSim) => onChange({ ...values, ctSim })}
      />
      <DateRangeField
        id="pacient-filter-zahajeni"
        labelText={t('FilterZahajeni')}
        value={values.zahajeni}
        onChange={(zahajeni) => onChange({ ...values, zahajeni })}
      />
      <DateRangeField
        id="pacient-filter-zakresleni"
        labelText={t('FilterZakresleni')}
        value={values.zakresleni}
        onChange={(zakresleni) => onChange({ ...values, zakresleni })}
      />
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
      <Button design="Transparent" onClick={onClear}>
        {t('ClearFilters')}
      </Button>
    </FlexBox>
  );
};

function toOption({ uzivatelID, fullName }: Uzivatel): UzivatelOption {
  return { value: uzivatelID, label: fullName };
}
