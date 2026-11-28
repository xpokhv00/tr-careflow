import { Archive, Renew } from '@carbon/icons-react';
import { IconButton, Link, TableCell, TableRow, Tag } from '@carbon/react';
import { Link as RouterLink } from 'react-router';
import type { SerieListItem } from '../../../../api/serie';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { getPacientDetailPath } from '../../../../routes';
import { formatDate } from '../../../../shared/utils/date';
import {
  PlanovaniStatus,
  ZakresleniStatus,
} from '../../../Serie/components/SerieList/SerieStatusCells';
import { splitPacientName } from '../../utils/splitPacientName';
import styles from './PacientList.module.scss';

type PacientTableRowProps = {
  serie: SerieListItem;
  isSelected: boolean;
  onOpen: (serie: SerieListItem) => void;
  onToggleStatus: (serie: SerieListItem) => void;
};

export const PacientTableRow: React.FC<PacientTableRowProps> = ({
  serie,
  isSelected,
  onOpen,
  onToggleStatus,
}) => {
  const { t } = usePacientTranslation();
  const { workflow, name, pacientFullName: pacient } = serie;
  const { lastName, firstName } = splitPacientName(pacient);

  const handleToggleStatus = (event: React.MouseEvent): void => {
    event.stopPropagation();
    onToggleStatus(serie);
  };

  return (
    <TableRow
      className={styles.row}
      isSelected={isSelected}
      onClick={() => onOpen(serie)}
    >
      <TableCell>{serie.rodneCislo}</TableCell>
      <TableCell>
        <Link
          as={RouterLink}
          to={getPacientDetailPath(serie.pacientID)}
          aria-label={t('OpenPacientDetail', { name: pacient })}
          onClick={(event: React.MouseEvent) => event.stopPropagation()}
        >
          {lastName}
        </Link>
      </TableCell>
      <TableCell>{firstName}</TableCell>
      <TableCell>{name}</TableCell>
      <TableCell>
        {workflow.step2Stazeni.uzivatel?.fullName ?? t('NoValue')}
      </TableCell>
      <TableCell>
        {workflow.step3Konturace.uzivatel?.fullName ?? t('NoValue')}
      </TableCell>
      <TableCell>{formatDate(serie.ctSimDatum) ?? t('NoValue')}</TableCell>
      <TableCell>{formatDate(serie.zahajeniDatum) ?? t('NoValue')}</TableCell>
      <TableCell>
        <ZakresleniStatus serie={serie} />
      </TableCell>
      <TableCell>
        <PlanovaniStatus serie={serie} />
      </TableCell>
      <TableCell>
        {serie.archivovano ? (
          <Tag type="gray">{t('StatusArchived')}</Tag>
        ) : (
          <Tag type="green">{t('StatusActive')}</Tag>
        )}
      </TableCell>
      <TableCell>
        {serie.archivovano ? (
          <IconButton
            kind="ghost"
            size="sm"
            align="left"
            label={t('RestoreSerieNamed', { name, pacient })}
            onClick={handleToggleStatus}
          >
            <Renew />
          </IconButton>
        ) : (
          <IconButton
            kind="ghost"
            size="sm"
            align="left"
            label={t('ArchiveSerieNamed', { name, pacient })}
            onClick={handleToggleStatus}
          >
            <Archive />
          </IconButton>
        )}
      </TableCell>
    </TableRow>
  );
};
