import { Button } from '@ui5/webcomponents-react/Button';
import { FlexBox } from '@ui5/webcomponents-react/FlexBox';
import { SegmentedButton } from '@ui5/webcomponents-react/SegmentedButton';
import type { SegmentedButtonPropTypes } from '@ui5/webcomponents-react/SegmentedButton';
import { SegmentedButtonItem } from '@ui5/webcomponents-react/SegmentedButtonItem';
import { useStatisticsTranslation } from '../../../../i18n/hooks';
import { DateRangeField } from '../../../../shared/components/DateRangeField/DateRangeField';
import { SPACE } from '../../../../shared/utils/space';
import {
  DEFAULT_STATISTICS_FILTERS,
  hasZahajeniFilter,
  parsePlanStatisticsTyp,
  parseStatisticsView,
} from '../../utils/statisticsFilters';
import type { StatisticsFilterValues } from '../../utils/statisticsFilters';

type StatisticsFiltersProps = {
  values: StatisticsFilterValues;
  onChange: (values: StatisticsFilterValues) => void;
};

type SelectionChangeEvent = Parameters<
  NonNullable<SegmentedButtonPropTypes['onSelectionChange']>
>[0];

export const StatisticsFilters: React.FC<StatisticsFiltersProps> = ({
  values,
  onChange,
}) => {
  const { t } = useStatisticsTranslation();

  return (
    <FlexBox direction="Column" gap={SPACE.small}>
      <FlexBox alignItems="End" wrap="Wrap" gap={SPACE.small}>
        <DateRangeField
          id="statistics-filter-zahajeni"
          labelText={t('FilterZahajeni')}
          value={values.zahajeni}
          onChange={(zahajeni) => onChange({ ...values, zahajeni })}
        />
        {hasZahajeniFilter(values.zahajeni) && (
          <Button
            design="Transparent"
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
      </FlexBox>
      <FlexBox alignItems="Center" wrap="Wrap" gap={SPACE.small}>
        <SegmentedButton
          accessibleName={t('ViewSwitcher')}
          onSelectionChange={(event) =>
            onChange({
              ...values,
              view: parseStatisticsView(getSelectedValue(event)) ?? values.view,
            })
          }
        >
          <SegmentedButtonItem
            data-value="plany"
            selected={values.view === 'plany'}
          >
            {t('ViewPlany')}
          </SegmentedButtonItem>
          <SegmentedButtonItem
            data-value="workload"
            selected={values.view === 'workload'}
          >
            {t('ViewWorkload')}
          </SegmentedButtonItem>
        </SegmentedButton>
        {values.view === 'plany' && (
          <SegmentedButton
            accessibleName={t('TypSwitcher')}
            onSelectionChange={(event) =>
              onChange({
                ...values,
                typ:
                  parsePlanStatisticsTyp(getSelectedValue(event)) ?? values.typ,
              })
            }
          >
            <SegmentedButtonItem
              data-value="Fyzici"
              selected={values.typ === 'Fyzici'}
            >
              {t('TypFyzici')}
            </SegmentedButtonItem>
            <SegmentedButtonItem
              data-value="Lekari"
              selected={values.typ === 'Lekari'}
            >
              {t('TypLekari')}
            </SegmentedButtonItem>
          </SegmentedButton>
        )}
      </FlexBox>
    </FlexBox>
  );
};

function getSelectedValue({
  detail,
}: SelectionChangeEvent): string | undefined {
  return detail.selectedItems[0]?.dataset.value;
}
