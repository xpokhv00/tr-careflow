import { Button, Heading, Section, Stack } from '@carbon/react';
import { useState } from 'react';
import type { StatItem } from '../../../../api/statistics';
import { useStatisticsTranslation } from '../../../../i18n/hooks';
import {
  getStatTotal,
  getVisibleStatItems,
  hasMoreStatItems,
} from '../../utils/statItems';
import { StatChart } from './StatChart';
import { StatTable } from './StatTable';
import styles from './WorkloadStatistics.module.scss';

type StatBlockProps = {
  title: string;
  items: Array<StatItem>;
};

export const StatBlock: React.FC<StatBlockProps> = ({ title, items }) => {
  const { t } = useStatisticsTranslation();
  const [isExpanded, setIsExpanded] = useState(false);
  const visibleItems = getVisibleStatItems(items, isExpanded);

  return (
    <Section as="section" aria-label={title} className={styles.block}>
      <Stack gap={5}>
        <div>
          <Heading className={styles.title}>{title}</Heading>
          <p className={styles.total}>
            {t('StatTotal', { total: getStatTotal(items) })}
          </p>
        </div>
        {items.length === 0 ? (
          <p>{t('StatNoData')}</p>
        ) : (
          <>
            <StatChart title={title} items={visibleItems} />
            <StatTable title={title} items={visibleItems} />
          </>
        )}
        {hasMoreStatItems(items) && (
          <div>
            <Button
              kind="ghost"
              size="sm"
              onClick={() => setIsExpanded((expanded) => !expanded)}
            >
              {isExpanded
                ? t('StatShowLess')
                : t('StatShowAll', { count: items.length })}
            </Button>
          </div>
        )}
      </Stack>
    </Section>
  );
};
