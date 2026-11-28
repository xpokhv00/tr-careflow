import { Link, TableCell, TableRow } from '@carbon/react';
import { Link as RouterLink } from 'react-router';
import type { ImportZaznam } from '../../../../api/import';
import { useImportTranslation } from '../../../../i18n/hooks';
import { getSerieDetailPath } from '../../../../routes';
import {
  formatDate,
  formatServerDateTime,
} from '../../../../shared/utils/date';
import { formatPacientName } from '../../utils/formatPacientName';
import { ImportStavTag } from '../ImportStavTag/ImportStavTag';
import styles from './ImportHistory.module.scss';

type ImportHistoryRowProps = {
  zaznam: ImportZaznam;
  onOpenSerie: (serieId: number) => void;
};

export const ImportHistoryRow: React.FC<ImportHistoryRowProps> = ({
  zaznam,
  onOpenSerie,
}) => {
  const { t } = useImportTranslation();
  const { serieID: serieId, courseId } = zaznam;

  return (
    <TableRow
      className={serieId === undefined ? undefined : styles.clickableRow}
      onClick={serieId === undefined ? undefined : () => onOpenSerie(serieId)}
    >
      <TableCell>
        <ImportStavTag stav={zaznam.stav} />
      </TableCell>
      <TableCell>{zaznam.rodneCislo}</TableCell>
      <TableCell className={styles.nowrap}>
        {formatPacientName(zaznam)}
      </TableCell>
      <TableCell>
        {serieId === undefined ? (
          courseId
        ) : (
          <Link
            as={RouterLink}
            to={getSerieDetailPath(serieId)}
            aria-label={t('OpenSerieOfKurz', { kurz: courseId })}
            onClick={(event: React.MouseEvent) => event.stopPropagation()}
          >
            {courseId}
          </Link>
        )}
      </TableCell>
      <TableCell>{formatDate(zaznam.ctSimDatum) ?? t('NoValue')}</TableCell>
      <TableCell className={styles.result}>
        {zaznam.vysledek ?? t('NoValue')}
      </TableCell>
      <TableCell>{zaznam.zdroj}</TableCell>
      <TableCell className={styles.nowrap}>{zaznam.davkaID}</TableCell>
      <TableCell className={styles.nowrap}>
        {formatServerDateTime(zaznam.prijatoDatumCas) ?? t('NoValue')}
      </TableCell>
      <TableCell className={styles.nowrap}>
        {formatServerDateTime(zaznam.zpracovanoDatumCas) ?? t('NoValue')}
      </TableCell>
      <TableCell>{zaznam.zpracovalKym ?? t('NoValue')}</TableCell>
    </TableRow>
  );
};
