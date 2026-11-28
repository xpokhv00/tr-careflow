import { TableCell, TableRow, Tag } from '@carbon/react';
import type { PlanStatRow } from '../../../../api/statistics';
import styles from './PlanStatistics.module.scss';

type PlanStatisticsRowProps = {
  name: string;
  row: PlanStatRow;
  techniky: Array<string>;
  isTotal: boolean;
};

type EmphasisProps = React.PropsWithChildren<{
  isStrong: boolean;
}>;

export const PlanStatisticsRow: React.FC<PlanStatisticsRowProps> = ({
  name,
  row,
  techniky,
  isTotal,
}) => (
  <TableRow>
    <TableCell className={styles.name}>
      <Emphasis isStrong={isTotal}>{name}</Emphasis>
    </TableCell>
    {techniky.map((technika) => (
      <TableCell key={technika}>
        <Emphasis isStrong={isTotal}>
          {row.technikyCounts[technika] ?? 0}
        </Emphasis>
      </TableCell>
    ))}
    <TableCell>
      {row.nevyplneno > 0 ? (
        <Tag type="red" size="sm">
          {row.nevyplneno}
        </Tag>
      ) : (
        row.nevyplneno
      )}
    </TableCell>
    <TableCell>
      <strong>{row.celkem}</strong>
    </TableCell>
  </TableRow>
);

const Emphasis: React.FC<EmphasisProps> = ({ isStrong, children }) =>
  isStrong ? <strong>{children}</strong> : children;
