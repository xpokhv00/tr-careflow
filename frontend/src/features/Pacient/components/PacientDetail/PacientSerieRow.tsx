import {
  Link,
  TableCell,
  TableExpandedRow,
  TableExpandRow,
} from '@carbon/react';
import { Link as RouterLink } from 'react-router';
import type { Kurz } from '../../../../api/kurz';
import type { SerieListItem } from '../../../../api/serie';
import { usePacientTranslation } from '../../../../i18n/hooks';
import { getSerieDetailPath } from '../../../../routes';
import { formatDate } from '../../../../shared/utils/date';
import { WorkflowTag } from '../../../Serie/components/SerieList/SerieStatusCells';
import { SerieKurzy } from './SerieKurzy';

type PacientSerieRowProps = {
  serie: SerieListItem;
  columnCount: number;
  isExpanded: boolean;
  kurzy: Array<Kurz> | undefined;
  hasKurzyError: boolean;
  onToggleKurzy: (serie: SerieListItem) => void;
};

export const PacientSerieRow: React.FC<PacientSerieRowProps> = ({
  serie,
  columnCount,
  isExpanded,
  kurzy,
  hasKurzyError,
  onToggleKurzy,
}) => {
  const { t } = usePacientTranslation();
  const { name } = serie;
  const expandLabel = isExpanded
    ? t('HideKurzyNamed', { name })
    : t('ShowKurzyNamed', { name });

  return (
    <>
      <TableExpandRow
        aria-label={expandLabel}
        expandIconDescription={expandLabel}
        isExpanded={isExpanded}
        onExpand={() => onToggleKurzy(serie)}
      >
        <TableCell>
          <Link
            as={RouterLink}
            to={getSerieDetailPath(serie.serieID)}
            aria-label={t('OpenSerieDetail', { name })}
          >
            {name}
          </Link>
        </TableCell>
        <TableCell>{formatDate(serie.ctSimDatum) ?? t('NoValue')}</TableCell>
        <TableCell>{formatDate(serie.zahajeniDatum) ?? t('NoValue')}</TableCell>
        <TableCell>
          <WorkflowTag workflow={serie.workflow} />
        </TableCell>
      </TableExpandRow>
      {isExpanded && (
        <TableExpandedRow colSpan={columnCount}>
          <SerieKurzy serieName={name} kurzy={kurzy} hasError={hasKurzyError} />
        </TableExpandedRow>
      )}
    </>
  );
};
