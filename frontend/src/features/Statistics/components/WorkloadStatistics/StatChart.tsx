import '@carbon/charts-react/styles.css';
import { ScaleTypes, SimpleBarChart } from '@carbon/charts-react';
import { useMemo } from 'react';
import type { StatItem } from '../../../../api/statistics';
import { useStatisticsTranslation } from '../../../../i18n/hooks';
import { getChartBlockSize, toChartData } from '../../utils/statItems';

type StatChartProps = {
  title: string;
  items: Array<StatItem>;
};

export const StatChart: React.FC<StatChartProps> = ({ title, items }) => {
  const { t, i18n } = useStatisticsTranslation();
  const nameLabel = t('StatColumnName');
  const countLabel = t('StatColumnCount');
  const groupLabel = t('StatChartGroup');
  const language = i18n.language;
  // The chart redraws with an animation whenever the identity of `data` or
  // `options` changes, so both stay stable until the items really change.
  const data = useMemo(() => toChartData(items, title), [items, title]);
  const options = useMemo(
    () => ({
      axes: {
        left: {
          mapsTo: 'key',
          scaleType: ScaleTypes.LABELS,
          title: nameLabel,
        },
        bottom: { mapsTo: 'value', title: countLabel },
      },
      height: `${getChartBlockSize(items.length)}px`,
      legend: { enabled: false },
      toolbar: { enabled: false },
      locale: { code: language, translations: { group: groupLabel } },
    }),
    [items.length, nameLabel, countLabel, groupLabel, language]
  );

  return (
    <div aria-hidden>
      <SimpleBarChart data={data} options={options} />
    </div>
  );
};
