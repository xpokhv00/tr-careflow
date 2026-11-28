import { TableCell, TableRow } from '@carbon/react';
import type { ImportZaznam } from '../../../../api/import';
import { useImportTranslation } from '../../../../i18n/hooks';
import {
  formatDate,
  formatServerDateTime,
} from '../../../../shared/utils/date';
import { formatPacientName } from '../../utils/formatPacientName';
import { ImportPreviewTag } from './ImportPreviewTag';
import styles from './PendingImports.module.scss';

type PendingImportsRowProps = {
  zaznam: ImportZaznam;
  isSelected: boolean;
  selectCell: React.ReactNode;
};

export const PendingImportsRow: React.FC<PendingImportsRowProps> = ({
  zaznam,
  isSelected,
  selectCell,
}) => {
  const { t } = useImportTranslation();

  return (
    <TableRow isSelected={isSelected}>
      {selectCell}
      <TableCell>{zaznam.rodneCislo}</TableCell>
      <TableCell className={styles.nowrap}>
        {formatPacientName(zaznam)}
      </TableCell>
      <TableCell>{zaznam.courseId}</TableCell>
      <TableCell>{formatDate(zaznam.ctSimDatum) ?? t('NoValue')}</TableCell>
      <TableCell>
        <ImportPreviewTag zaznam={zaznam} />
      </TableCell>
      <TableCell>{zaznam.zdroj}</TableCell>
      <TableCell className={styles.nowrap}>{zaznam.davkaID}</TableCell>
      <TableCell className={styles.nowrap}>
        {formatServerDateTime(zaznam.prijatoDatumCas) ?? t('NoValue')}
      </TableCell>
    </TableRow>
  );
};
