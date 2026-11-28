import {
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@carbon/react';
import type { StatItem } from '../../../../api/statistics';
import { useStatisticsTranslation } from '../../../../i18n/hooks';

type StatTableProps = {
  title: string;
  items: Array<StatItem>;
};

export const StatTable: React.FC<StatTableProps> = ({ title, items }) => {
  const { t } = useStatisticsTranslation();

  return (
    <Table size="sm" aria-label={title}>
      <TableHead>
        <TableRow>
          <TableHeader>{t('StatColumnName')}</TableHeader>
          <TableHeader>{t('StatColumnCount')}</TableHeader>
        </TableRow>
      </TableHead>
      <TableBody>
        {items.map(({ label, count }, index) => (
          <TableRow key={`${index}-${label}`}>
            <TableCell>{label}</TableCell>
            <TableCell>{count}</TableCell>
          </TableRow>
        ))}
      </TableBody>
    </Table>
  );
};
