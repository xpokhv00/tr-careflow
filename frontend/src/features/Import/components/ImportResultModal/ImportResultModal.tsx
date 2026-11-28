import {
  Link,
  Modal,
  Table,
  TableBody,
  TableCell,
  TableHead,
  TableHeader,
  TableRow,
} from '@carbon/react';
import { Link as RouterLink } from 'react-router';
import type {
  ImportZaznam,
  ImportZpracovaniVysledek,
} from '../../../../api/import';
import { useImportTranslation } from '../../../../i18n/hooks';
import { getSerieDetailPath } from '../../../../routes';
import type { ImportActionResult } from '../../hooks/useImportAction';
import { formatPacientName } from '../../utils/formatPacientName';
import { ImportStavTag } from '../ImportStavTag/ImportStavTag';
import styles from './ImportResultModal.module.scss';

type ImportResultModalProps = {
  result: ImportActionResult;
  onClose: () => void;
};

type ResultRowProps = {
  vysledek: ImportZpracovaniVysledek;
  zaznam: ImportZaznam | undefined;
};

export const ImportResultModal: React.FC<ImportResultModalProps> = ({
  result: { kind, zaznamy, vysledky },
  onClose,
}) => {
  const { t } = useImportTranslation();
  const heading =
    kind === 'zpracovat' ? t('ResultConfirmedTitle') : t('ResultRejectedTitle');

  return (
    <Modal
      open
      passiveModal
      size="md"
      hasScrollingContent
      aria-label={heading}
      modalHeading={heading}
      closeButtonLabel={t('Close')}
      onRequestClose={onClose}
    >
      <Table size="md" aria-label={heading}>
        <TableHead>
          <TableRow>
            <TableHeader>{t('ColumnZaznam')}</TableHeader>
            <TableHeader>{t('ColumnStav')}</TableHeader>
            <TableHeader>{t('ColumnVysledek')}</TableHeader>
            <TableHeader>{t('ColumnSerie')}</TableHeader>
          </TableRow>
        </TableHead>
        <TableBody>
          {vysledky.map((vysledek) => (
            <ResultRow
              key={vysledek.importZaznamID}
              vysledek={vysledek}
              zaznam={zaznamy.find(
                (zaznam) => zaznam.importZaznamID === vysledek.importZaznamID
              )}
            />
          ))}
        </TableBody>
      </Table>
    </Modal>
  );
};

const ResultRow: React.FC<ResultRowProps> = ({ vysledek, zaznam }) => {
  const { t } = useImportTranslation();
  const serieId = vysledek.stav === 'Zpracovano' ? vysledek.serieID : undefined;

  return (
    <TableRow>
      <TableCell>
        {zaznam
          ? t('ResultRecord', {
              pacient: formatPacientName(zaznam),
              kurz: zaznam.courseId,
            })
          : t('ResultUnknownRecord', { id: vysledek.importZaznamID })}
      </TableCell>
      <TableCell>
        <ImportStavTag stav={vysledek.stav} />
      </TableCell>
      <TableCell>{vysledek.vysledek ?? t('NoValue')}</TableCell>
      <TableCell className={styles.action}>
        {serieId === undefined ? (
          t('NoValue')
        ) : (
          <Link as={RouterLink} to={getSerieDetailPath(serieId)}>
            {t('OpenSerie')}
          </Link>
        )}
      </TableCell>
    </TableRow>
  );
};
