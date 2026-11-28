import {
  Table,
  TableBody,
  TableCell,
  TableContainer,
  TableHead,
  TableHeader,
  TableRow,
} from '@carbon/react';
import type { PlanStatistics } from '../../../../api/statistics';
import { useStatisticsTranslation } from '../../../../i18n/hooks';
import { PlanStatisticsRow } from './PlanStatisticsRow';

const FIXED_COLUMN_COUNT = 3;

type PlanStatisticsTableProps = {
  title: string;
  statistics: PlanStatistics;
};

export const PlanStatisticsTable: React.FC<PlanStatisticsTableProps> = ({
  title,
  statistics: { techniky, rows, total },
}) => {
  const { t } = useStatisticsTranslation();

  return (
    <TableContainer title={title} description={t('PlanDescription')}>
      <Table size="md" aria-label={title}>
        <TableHead>
          <TableRow>
            <TableHeader>{t('PlanColumnJmeno')}</TableHeader>
            {techniky.map((technika) => (
              <TableHeader key={technika}>{technika}</TableHeader>
            ))}
            <TableHeader>{t('PlanColumnNevyplneno')}</TableHeader>
            <TableHeader>{t('Total')}</TableHeader>
          </TableRow>
        </TableHead>
        <TableBody>
          {rows.length === 0 && (
            <TableRow>
              <TableCell colSpan={techniky.length + FIXED_COLUMN_COUNT}>
                {t('PlanNoData')}
              </TableCell>
            </TableRow>
          )}
          {rows.map((row, index) => (
            <PlanStatisticsRow
              key={`${index}-${row.jmeno}`}
              name={row.jmeno}
              row={row}
              techniky={techniky}
              isTotal={false}
            />
          ))}
          {total && rows.length > 1 && (
            <PlanStatisticsRow
              name={t('PlanTotalRow')}
              row={total}
              techniky={techniky}
              isTotal
            />
          )}
        </TableBody>
      </Table>
    </TableContainer>
  );
};
