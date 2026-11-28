import { Archive, Renew } from '@carbon/icons-react';
import { IconButton, Link, TableCell, TableRow, Tag } from '@carbon/react';
import { Link as RouterLink } from 'react-router';
import type { SerieListItem } from '../../../../api/serie';
import { useSerieTranslation } from '../../../../i18n/hooks';
import { getSerieDetailPath } from '../../../../routes';
import { formatDate } from '../../../../shared/utils/date';
import styles from './SerieList.module.scss';
import {
  OvsStatus,
  PlanovaniStatus,
  WorkflowTag,
  ZakresleniStatus,
} from './SerieStatusCells';

type SerieTableRowProps = {
  serie: SerieListItem;
  isSelected: boolean;
  today: Date;
  onOpen: (serie: SerieListItem) => void;
  onToggleStatus: (serie: SerieListItem) => void;
};

export const SerieTableRow: React.FC<SerieTableRowProps> = ({
  serie,
  isSelected,
  today,
  onOpen,
  onToggleStatus,
}) => {
  const { t } = useSerieTranslation();
  const { workflow, name, pacientFullName: pacient } = serie;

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
      <TableCell>{pacient}</TableCell>
      <TableCell>
        <Link
          as={RouterLink}
          to={getSerieDetailPath(serie.serieID)}
          aria-label={t('OpenSerieDetail', { name })}
          onClick={(event: React.MouseEvent) => event.stopPropagation()}
        >
          {name}
        </Link>
      </TableCell>
      <TableCell>
        {workflow.step2Stazeni.uzivatel?.fullName ?? t('NoValue')}
      </TableCell>
      <TableCell>
        {workflow.step3Konturace.uzivatel?.fullName ?? t('NoValue')}
      </TableCell>
      <TableCell>{formatDate(serie.ctSimDatum) ?? t('NoValue')}</TableCell>
      <TableCell>{formatDate(serie.zahajeniDatum) ?? t('NoValue')}</TableCell>
      <TableCell>
        <OvsStatus serie={serie} today={today} />
      </TableCell>
      <TableCell>
        <ZakresleniStatus serie={serie} />
      </TableCell>
      <TableCell>
        <PlanovaniStatus serie={serie} />
      </TableCell>
      <TableCell>
        <WorkflowTag workflow={workflow} />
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
