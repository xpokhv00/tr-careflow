import { Button, ContentSwitcher, Stack, Switch } from '@carbon/react';
import { useStatisticsTranslation } from '../../../../i18n/hooks';
import { DateRangeField } from '../../../../shared/components/DateRangeField/DateRangeField';
import {
  DEFAULT_STATISTICS_FILTERS,
  hasZahajeniFilter,
  PLAN_STATISTICS_TYPY,
  STATISTICS_VIEWS,
} from '../../utils/statisticsFilters';
import type { StatisticsFilterValues } from '../../utils/statisticsFilters';
import styles from './StatisticsFilters.module.scss';

type StatisticsFiltersProps = {
  values: StatisticsFilterValues;
  onChange: (values: StatisticsFilterValues) => void;
};

export const StatisticsFilters: React.FC<StatisticsFiltersProps> = ({
  values,
  onChange,
}) => {
  const { t } = useStatisticsTranslation();

  return (
    <Stack gap={5}>
      <div className={styles.row}>
        <DateRangeField
          id="statistics-filter-zahajeni"
          fromLabelText={t('FilterZahajeniFrom')}
          toLabelText={t('FilterZahajeniTo')}
          value={values.zahajeni}
          onChange={(zahajeni) => onChange({ ...values, zahajeni })}
        />
        {hasZahajeniFilter(values.zahajeni) && (
          <Button
            kind="ghost"
            onClick={() =>
              onChange({
                ...values,
                zahajeni: DEFAULT_STATISTICS_FILTERS.zahajeni,
              })
            }
          >
            {t('ClearFilter')}
          </Button>
        )}
      </div>
      <div className={styles.row}>
        <div className={styles.viewSwitcher}>
          <ContentSwitcher
            aria-label={t('ViewSwitcher')}
            selectedIndex={STATISTICS_VIEWS.indexOf(values.view)}
            onChange={({ index }) =>
              onChange({
                ...values,
                view: pickOption(STATISTICS_VIEWS, index, values.view),
              })
            }
          >
            <Switch name="plany" text={t('ViewPlany')} />
            <Switch name="workload" text={t('ViewWorkload')} />
          </ContentSwitcher>
        </div>
        {values.view === 'plany' && (
          <div className={styles.typSwitcher}>
            <ContentSwitcher
              aria-label={t('TypSwitcher')}
              selectedIndex={PLAN_STATISTICS_TYPY.indexOf(values.typ)}
              onChange={({ index }) =>
                onChange({
                  ...values,
                  typ: pickOption(PLAN_STATISTICS_TYPY, index, values.typ),
                })
              }
            >
              <Switch name="Fyzici" text={t('TypFyzici')} />
              <Switch name="Lekari" text={t('TypLekari')} />
            </ContentSwitcher>
          </div>
        )}
      </div>
    </Stack>
  );
};

function pickOption<Option>(
  options: ReadonlyArray<Option>,
  index: number | undefined,
  fallback: Option
): Option {
  if (index === undefined) {
    return fallback;
  }
  return options[index] ?? fallback;
}
