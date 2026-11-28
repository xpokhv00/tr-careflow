import { Button } from '@ui5/webcomponents-react/Button';
import { Card } from '@ui5/webcomponents-react/Card';
import { CardHeader } from '@ui5/webcomponents-react/CardHeader';
import { Text } from '@ui5/webcomponents-react/Text';
import { useMemo, useState } from 'react';
import type { StatItem } from '../../../../api/statistics';
import { useStatisticsTranslation } from '../../../../i18n/hooks';
import {
  getStatTotal,
  getVisibleStatItems,
  hasMoreStatItems,
  toStatRows,
} from '../../utils/statItems';
import styles from './StatBlock.module.css';
import { StatChart } from './StatChart';
import { StatTable } from './StatTable';

type StatBlockProps = {
  title: string;
  items: Array<StatItem>;
};

export const StatBlock: React.FC<StatBlockProps> = ({ title, items }) => {
  const { t } = useStatisticsTranslation();
  const [isExpanded, setIsExpanded] = useState(false);
  // The table and the chart need the same `rows` array on every render.
  const rows = useMemo(
    () => toStatRows(getVisibleStatItems(items, isExpanded)),
    [items, isExpanded]
  );

  return (
    <Card
      className={styles.block}
      accessibleName={title}
      header={
        <CardHeader
          titleText={title}
          subtitleText={t('StatTotal', { total: getStatTotal(items) })}
        />
      }
    >
      <div className={styles.content}>
        {rows.length === 0 ? (
          <Text>{t('StatNoData')}</Text>
        ) : (
          <div className={styles.figures}>
            <StatChart title={title} rows={rows} />
            <StatTable title={title} rows={rows} />
          </div>
        )}
        {hasMoreStatItems(items) && (
          <Button
            className={styles.toggle}
            design="Transparent"
            onClick={() => setIsExpanded((expanded) => !expanded)}
          >
            {isExpanded
              ? t('StatShowLess')
              : t('StatShowAll', { count: items.length })}
          </Button>
        )}
      </div>
    </Card>
  );
};
